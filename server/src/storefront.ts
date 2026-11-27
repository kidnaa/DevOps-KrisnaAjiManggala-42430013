import { Router } from 'express';
import { z } from 'zod';
import { db } from './prisma/db.js';
import { requireAuth } from './middleware.js';

export const storefrontRouter = Router();

class OrderError extends Error {
  constructor(
    message: string,
    readonly statusCode = 400,
  ) {
    super(message);
  }
}

storefrontRouter.get('/store/products', async (_req, res) => {
  const [products, categories, stock] = await Promise.all([
    db.orm.public.Product.all(),
    db.orm.public.Category.all(),
    db.orm.public.StockMovement.select('productId', 'type', 'quantity').all().then((moves) => {
      const current = new Map<number, number>();
      for (const move of moves) {
        const delta = move.type === 'OUT' ? -move.quantity : move.quantity;
        current.set(move.productId, (current.get(move.productId) ?? 0) + delta);
      }
      return current;
    }),
  ]);
  const categoryNameById = new Map(categories.map((category) => [category.id, category.name]));
  res.json(
    products.map((product) => ({
      id: product.id,
      name: product.name,
      price: product.price,
      categoryName: categoryNameById.get(product.categoryId) ?? 'Lainnya',
      stock: stock.get(product.id) ?? 0,
    })),
  );
});

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(30),
  address: z.string().trim().min(5).max(500),
  note: z.string().trim().max(500).optional(),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(100),
      }),
    )
    .min(1)
    .max(50),
});

storefrontRouter.post('/store/orders', async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Data pesanan tidak valid' });
  }

  const { customerName, phone, address, note } = parsed.data;
  const quantityByProduct = new Map<number, number>();
  for (const item of parsed.data.items) {
    const quantity = (quantityByProduct.get(item.productId) ?? 0) + item.quantity;
    if (quantity > 100) {
      return res.status(400).json({ message: 'Jumlah barang maksimal 100 per produk' });
    }
    quantityByProduct.set(item.productId, quantity);
  }

  try {
    const order = await db.transaction(async (tx) => {
      const owner = await tx.orm.public.User.where({ role: 'OWNER' }).first();
      if (!owner) throw new OrderError('Toko belum siap menerima pesanan', 503);

      const lines: { productId: number; productName: string; quantity: number; price: number }[] = [];
      for (const [productId, quantity] of quantityByProduct) {
        const product = await tx.orm.public.Product.where({ id: productId }).first();
        if (!product) throw new OrderError('Salah satu barang sudah tidak tersedia');

        const movements = await tx.orm.public.StockMovement
          .select('type', 'quantity')
          .where({ productId })
          .all();
        const available = movements.reduce(
          (sum, movement) => sum + (movement.type === 'OUT' ? -movement.quantity : movement.quantity),
          0,
        );
        if (available < quantity) {
          throw new OrderError(`Stok ${product.name} tidak cukup (tersisa ${available})`);
        }
        lines.push({ productId, productName: product.name, quantity, price: product.price });
      }

      const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
      if (!Number.isSafeInteger(total) || total > 2_147_483_647) {
        throw new OrderError('Total pesanan melebihi batas yang didukung');
      }

      const created = await tx.orm.public.OnlineOrder.create({
        customerName,
        phone,
        address,
        ...(note ? { note } : {}),
        total,
      });

      for (const line of lines) {
        await tx.orm.public.OnlineOrderItem.create({
          orderId: created.id,
          productId: line.productId,
          productName: line.productName,
          quantity: line.quantity,
          price: line.price,
        });
        await tx.orm.public.StockMovement.create({
          type: 'OUT',
          quantity: line.quantity,
          note: `Pesanan online #${created.id}`,
          productId: line.productId,
          userId: owner.id,
        });
      }

      return { id: created.id, total: created.total, status: created.status };
    });

    res.status(201).json(order);
  } catch (error) {
    if (error instanceof OrderError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('Gagal menyimpan pesanan online', error);
    return res.status(500).json({ message: 'Gagal menyimpan pesanan' });
  }
});

storefrontRouter.get('/store/orders', requireAuth, async (_req, res) => {
  const [orders, orderItems] = await Promise.all([
    db.orm.public.OnlineOrder.all(),
    db.orm.public.OnlineOrderItem.all(),
  ]);
  const itemsByOrder = new Map<number, typeof orderItems>();
  for (const item of orderItems) {
    const items = itemsByOrder.get(item.orderId) ?? [];
    items.push(item);
    itemsByOrder.set(item.orderId, items);
  }
  res.json(
    orders
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((order) => ({ ...order, items: itemsByOrder.get(order.id) ?? [] })),
  );
});

const orderStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'COMPLETED', 'CANCELLED']),
});

storefrontRouter.patch('/store/orders/:id/status', requireAuth, async (req, res) => {
  const id = Number(req.params['id']);
  const parsed = orderStatusSchema.safeParse(req.body);
  if (!Number.isInteger(id) || id < 1 || !parsed.success) {
    return res.status(400).json({ message: 'Data status pesanan tidak valid' });
  }

  try {
    const status = parsed.data.status;
    const updated = await db.transaction(async (tx) => {
      const order = await tx.orm.public.OnlineOrder.where({ id }).first();
      if (!order) throw new OrderError('Pesanan tidak ditemukan', 404);

      const transitions: Record<string, string[]> = {
        PENDING: ['CONFIRMED', 'CANCELLED'],
        CONFIRMED: ['COMPLETED', 'CANCELLED'],
        COMPLETED: [],
        CANCELLED: [],
      };
      if (!transitions[order.status]?.includes(status)) {
        throw new OrderError('Status pesanan tidak dapat diubah dari kondisi saat ini', 409);
      }

      const changed = await tx.orm.public.OnlineOrder
        .where({ id, status: order.status })
        .update({ status });
      if (!changed) throw new OrderError('Pesanan sudah diperbarui, muat ulang halaman', 409);

      if (status === 'CANCELLED') {
        const [owner, items] = await Promise.all([
          tx.orm.public.User.where({ role: 'OWNER' }).first(),
          tx.orm.public.OnlineOrderItem.where({ orderId: id }).all(),
        ]);
        if (!owner) throw new OrderError('Akun pemilik tidak ditemukan', 503);
        for (const item of items) {
          await tx.orm.public.StockMovement.create({
            type: 'IN',
            quantity: item.quantity,
            note: `Pembatalan pesanan online #${id}`,
            productId: item.productId,
            userId: owner.id,
          });
        }
      }

      return changed;
    });

    res.json(updated);
  } catch (error) {
    if (error instanceof OrderError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('Gagal memperbarui pesanan online', error);
    return res.status(500).json({ message: 'Gagal memperbarui pesanan' });
  }
});
