import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Flower2,
  Flame,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  X,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api } from '@/lib/api'

type Product = { id: number; name: string; price: number; categoryName: string; stock: number }
type CartItem = Product & { quantity: number }
type OrderResult = { id: number; total: number; status: string }

type StoreContextValue = {
  products: Product[]
  visibleProducts: Product[]
  categories: string[]
  cart: CartItem[]
  cartCount: number
  loading: boolean
  error: string
  search: string
  category: string
  order: OrderResult | null
  setSearch: (value: string) => void
  setCategory: (value: string) => void
  setOrder: (value: OrderResult | null) => void
  addToCart: (product: Product) => void
}

const rupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)

function useStoreContext() {
  return useOutletContext<StoreContextValue>()
}

function ProductCard({
  product,
  index,
  quantityInCart,
  onAdd,
}: {
  product: Product
  index: number
  quantityInCart: number
  onAdd: () => void
}) {
  const palettes = [
    { background: 'bg-[#e9e3d2]', circle: 'bg-[#f6f0df] text-[#b96847]', border: 'border-[#e9e3d2]' },
    { background: 'bg-[#e5e9dd]', circle: 'bg-[#f5f2e7] text-[#617b58]', border: 'border-[#e5e9dd]' },
    { background: 'bg-[#eddfd4]', circle: 'bg-[#f7ede3] text-[#9b6648]', border: 'border-[#eddfd4]' },
  ]
  const palette = palettes[index % palettes.length]

  return (
    <article
      className="store-card-enter group overflow-hidden rounded-[22px] border border-[#e6e2d8] bg-[#fcfbf7] transition duration-300 hover:-translate-y-1 hover:border-[#c5cabb] hover:shadow-[0_18px_50px_-25px_rgba(31,53,39,0.25)]"
      style={{ animationDelay: `${Math.min(index, 6) * 70}ms` }}
    >
      <div className={`relative flex aspect-[1.13/1] items-center justify-center overflow-hidden ${palette.background}`}>
        <div className="absolute -right-8 -top-10 size-44 rounded-full border border-[#1e392b]/10 transition duration-500 group-hover:scale-110" />
        <div className="absolute -right-1 -top-3 size-32 rounded-full border border-[#1e392b]/10" />
        <div className="absolute bottom-[-34%] left-[16%] size-[68%] rounded-t-full bg-white/35" />
        <div className={`relative flex size-32 items-center justify-center rounded-full shadow-[0_16px_50px_-20px_rgba(44,55,36,0.35)] transition duration-500 group-hover:scale-105 sm:size-36 ${palette.circle}`}>
          <Flower2 className="size-[58px]" strokeWidth={1.1} aria-hidden="true" />
          <span className={`absolute -bottom-1 -right-1 flex size-10 items-center justify-center rounded-full border-[5px] ${palette.border} bg-[#1e392b] text-[#f1d89e]`}>
            <Flame className="size-4" strokeWidth={1.5} aria-hidden="true" />
          </span>
        </div>
        <span className="absolute left-4 top-4 rounded-full bg-white/70 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#65715f] backdrop-blur">
          {product.categoryName}
        </span>
        <span className={`absolute right-4 top-4 rounded-full px-2.5 py-1 text-[10px] font-medium ${
          product.stock > 0 ? 'bg-[#e8f0e2] text-[#476347]' : 'bg-white/80 text-[#98624b]'
        }`}>
          {product.stock > 0 ? 'Tersedia' : 'Habis'}
        </span>
        <span className="absolute bottom-4 left-4 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#465344]/70">
          Pilihan Toko Upacara
        </span>
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#999385]">Koleksi harian</p>
            <h3 className="mt-1 font-serif text-[22px] leading-tight text-[#263a2c]">{product.name}</h3>
          </div>
          <p className="shrink-0 pt-1 text-xs text-[#818276]">{product.stock > 0 ? `${product.stock} stok` : 'Stok habis'}</p>
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-[#e9e5db] pt-4">
          <p className="text-sm font-semibold text-[#1e392b]">{rupiah(product.price)}</p>
          <button
            type="button"
            onClick={onAdd}
            disabled={product.stock < 1 || quantityInCart >= product.stock}
            className="store-action inline-flex h-11 items-center gap-2 rounded-full bg-[#1e392b] px-5 text-sm font-medium text-white transition hover:bg-[#31553d] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            {quantityInCart ? `Tambah (${quantityInCart})` : 'Tambah'}
          </button>
        </div>
      </div>
    </article>
  )
}

export default function Storefront() {
  const { pathname } = useLocation()
  const [products, setProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Semua')
  const [customerName, setCustomerName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [error, setError] = useState('')
  const [order, setOrder] = useState<OrderResult | null>(null)

  useEffect(() => {
    api<Product[]>('/store/products')
      .then(setProducts)
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat barang'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const titles: Record<string, string> = {
      '/': 'Toko Upacara — Perlengkapan Upacara Pilihan',
      '/koleksi': 'Koleksi — Toko Upacara',
      '/tentang-kami': 'Tentang Kami — Toko Upacara',
    }
    document.title = titles[pathname] ?? 'Toko Upacara'
  }, [pathname])

  const categories = useMemo(
    () => ['Semua', ...new Set(products.map((product) => product.categoryName))],
    [products],
  )
  const visibleProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id-ID')
    return products.filter((product) => {
      const matchesCategory = category === 'Semua' || product.categoryName === category
      const matchesQuery = `${product.name} ${product.categoryName}`
        .toLocaleLowerCase('id-ID')
        .includes(query)
      return matchesCategory && matchesQuery
    })
  }, [category, products, search])

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  function addToCart(product: Product) {
    setError('')
    setCartOpen(true)
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id)
      if (existing) {
        return current.map((item) =>
          item.id === product.id
            ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) }
            : item,
        )
      }
      return [...current, { ...product, quantity: 1 }]
    })
  }

  function changeQuantity(productId: number, amount: number) {
    setCart((current) =>
      current
        .map((item) => {
          if (item.id !== productId) return item
          const product = products.find((candidate) => candidate.id === productId)
          return { ...item, quantity: Math.min(item.quantity + amount, product?.stock ?? item.quantity) }
        })
        .filter((item) => item.quantity > 0),
    )
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const created = await api<OrderResult>('/store/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          phone,
          address,
          ...(note.trim() ? { note: note.trim() } : {}),
          items: cart.map((item) => ({ productId: item.id, quantity: item.quantity })),
        }),
      })
      setOrder(created)
      setCart([])
      setCustomerName('')
      setPhone('')
      setAddress('')
      setNote('')
      setCartOpen(false)
      try {
        setProducts(await api<Product[]>('/store/products'))
      } catch {
        setError('Pesanan berhasil dikirim, tetapi stok terbaru gagal dimuat ulang.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pesanan gagal dikirim')
    } finally {
      setSubmitting(false)
    }
  }

  const storeContext: StoreContextValue = {
    products,
    visibleProducts,
    categories,
    cart,
    cartCount,
    loading,
    error,
    search,
    category,
    order,
    setSearch,
    setCategory,
    setOrder,
    addToCart,
  }

  return (
    <div className="min-h-screen bg-[#f7f5ef] text-[#24352b]">
      <div className="bg-[#1e392b] px-4 py-2 text-center text-[11px] font-medium tracking-wide text-[#f4ead4] sm:text-xs">
        Kebutuhan upacara pilihan · Pesan online, konfirmasi langsung dengan toko
      </div>

      <header className="sticky top-0 z-30 border-b border-[#e8e4d9] bg-[#fbfaf6]/95 backdrop-blur-xl">
        <div className="relative mx-auto flex h-[76px] max-w-7xl items-center justify-between px-4 sm:px-7 lg:px-10">
          <Link to="/" className="store-brand flex items-center gap-3" aria-label="Toko Upacara, beranda">
              <span className="flex size-10 items-center justify-center rounded-full bg-[#1e392b] text-[#e9c989]">
              <Flower2 className="size-[21px]" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <span>
              <span className="block font-semibold tracking-[-0.03em]">Toko Upacara</span>
              <span className="block text-[10px] uppercase tracking-[0.18em] text-[#8e8d7e]">Perlengkapan upacara</span>
            </span>
          </Link>

          <nav aria-label="Navigasi toko" className="hidden items-center gap-8 md:flex">
            <NavLink to="/" end className={({ isActive }) => `store-nav-link text-sm transition ${isActive ? 'font-medium text-[#1e392b]' : 'text-[#74786e] hover:text-[#1e392b]'}`}>
              Beranda
            </NavLink>
            <NavLink to="/koleksi" className={({ isActive }) => `store-nav-link text-sm transition ${isActive ? 'font-medium text-[#1e392b]' : 'text-[#74786e] hover:text-[#1e392b]'}`}>
              Koleksi
            </NavLink>
            <NavLink to="/tentang-kami" className={({ isActive }) => `store-nav-link text-sm transition ${isActive ? 'font-medium text-[#1e392b]' : 'text-[#74786e] hover:text-[#1e392b]'}`}>
              Tentang kami
            </NavLink>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/admin" className="hidden rounded-full px-3 py-2 text-xs font-medium text-[#667166] transition hover:bg-[#efeee7] sm:inline-flex">
              Admin
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="store-action relative inline-flex size-11 items-center justify-center rounded-full border border-[#dcded4] bg-white text-[#1e392b] transition hover:border-[#1e392b]"
              aria-label={`Buka keranjang, ${cartCount} barang`}
            >
              <ShoppingBag className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
              <span className="absolute -right-1 -top-1 flex min-w-[19px] items-center justify-center rounded-full bg-[#bd6744] px-1 py-0.5 text-[10px] font-semibold text-white">
                {cartCount}
              </span>
            </button>
            <button
              type="button"
              className="store-action flex size-11 items-center justify-center rounded-full border border-[#dcded4] text-[#1e392b] md:hidden"
              aria-label={mobileMenuOpen ? 'Tutup navigasi' : 'Buka navigasi'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              {mobileMenuOpen ? <X className="size-4" aria-hidden="true" /> : <Menu className="size-4" aria-hidden="true" />}
            </button>
          </div>
          {mobileMenuOpen && (
            <nav aria-label="Navigasi toko mobile" className="absolute inset-x-0 top-full grid gap-1 border-t border-[#e8e4d9] bg-[#fbfaf6] p-3 shadow-lg md:hidden">
              <NavLink to="/" end onClick={() => setMobileMenuOpen(false)} className="store-mobile-link rounded-lg px-3 py-3 text-sm text-[#4c5d4e] hover:bg-[#efeee7]">Beranda</NavLink>
              <NavLink to="/koleksi" onClick={() => setMobileMenuOpen(false)} className="store-mobile-link rounded-lg px-3 py-3 text-sm text-[#4c5d4e] hover:bg-[#efeee7]">Koleksi</NavLink>
              <NavLink to="/tentang-kami" onClick={() => setMobileMenuOpen(false)} className="store-mobile-link rounded-lg px-3 py-3 text-sm text-[#4c5d4e] hover:bg-[#efeee7]">Tentang kami</NavLink>
              <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1e392b] hover:bg-[#efeee7]">Masuk admin</Link>
            </nav>
          )}
        </div>
      </header>

      {order && (
        <section role="status" className="mx-auto mt-5 flex max-w-7xl items-start gap-3 rounded-2xl border border-[#cbd9c5] bg-[#eef4e9] p-4 text-[#25412f] sm:px-7 lg:px-10">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#4c7550]" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Pesanan #{order.id} sudah kami terima</p>
            <p className="mt-1 text-sm text-[#5b715b]">
              Total sementara {rupiah(order.total)}. Toko akan menghubungi Anda untuk konfirmasi.
            </p>
          </div>
          <button type="button" onClick={() => setOrder(null)} aria-label="Tutup notifikasi pesanan" className="rounded-full p-1 text-[#668068] hover:bg-white">
            <X className="size-4" aria-hidden="true" />
          </button>
        </section>
      )}
      {error && !cartOpen && products.length > 0 && (
        <p role="alert" className="mx-auto mt-5 max-w-7xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:mx-7 lg:mx-auto lg:px-10">{error}</p>
      )}

      <main>
        <div key={pathname} className="store-page-enter">
          <Outlet context={storeContext} />
        </div>
      </main>

      <footer className="bg-[#1e392b] text-[#f2eee3]">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-7 md:flex-row md:items-center md:justify-between lg:px-10">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-white/10 text-[#e9c989]">
              <Flower2 className="size-[18px]" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold">Toko Upacara</span>
              <span className="mt-0.5 block text-[10px] text-white/55">Kebutuhan upacara pilihan</span>
            </span>
          </Link>
          <p className="text-xs text-white/55">© {new Date().getFullYear()} Toko Upacara. Pesanan dikonfirmasi oleh toko.</p>
          <div className="flex gap-5 text-xs text-white/65">
            <Link to="/koleksi" className="transition hover:text-white">Koleksi</Link>
            <Link to="/tentang-kami" className="transition hover:text-white">Tentang kami</Link>
            <Link to="/admin" className="transition hover:text-white">Masuk admin</Link>
          </div>
        </div>
      </footer>

      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button type="button" aria-label="Tutup keranjang" onClick={() => setCartOpen(false)} className="absolute inset-0 bg-[#12251a]/45 backdrop-blur-[2px]" />
          <aside role="dialog" aria-modal="true" aria-labelledby="cart-title" className="relative flex h-full w-full max-w-[460px] flex-col bg-[#fbfaf6] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e7e2d7] px-5 py-5 sm:px-7">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a56846]">Pesanan Anda</p>
                <h2 id="cart-title" className="mt-1 font-serif text-2xl text-[#1e392b]">Keranjang <span className="text-base text-[#828276]">({cartCount})</span></h2>
              </div>
              <button type="button" aria-label="Tutup keranjang" onClick={() => setCartOpen(false)} className="flex size-10 items-center justify-center rounded-full border border-[#deded4] text-[#4e5d4f] transition hover:bg-white">
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
              {cart.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d9d7cb] bg-white/60 px-5 py-10 text-center">
                  <ShoppingBag className="mx-auto size-7 text-[#8d9a86]" strokeWidth={1.5} aria-hidden="true" />
                  <p className="mt-3 font-medium text-[#344636]">Keranjang masih kosong</p>
                  <p className="mt-1 text-xs text-[#858579]">Temukan barang pilihan di koleksi kami.</p>
                  <Link to="/koleksi" onClick={() => setCartOpen(false)} className="mt-4 inline-block text-xs font-semibold text-[#9a5c3f] underline underline-offset-4">
                    Lihat koleksi
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-[#e9e5db]">
                  {cart.map((item) => (
                    <li key={item.id} className="flex gap-4 py-4 first:pt-0">
                      <div className="flex size-[72px] shrink-0 items-center justify-center rounded-2xl bg-[#e9e3d2] text-[#98684a]">
                        <Flower2 className="size-8" strokeWidth={1.3} aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-serif text-lg text-[#293d2d]">{item.name}</p>
                        <p className="mt-0.5 text-xs text-[#7d7e72]">{rupiah(item.price)}</p>
                        <div className="mt-3 flex items-center gap-2">
                          <button type="button" aria-label={`Kurangi ${item.name}`} onClick={() => changeQuantity(item.id, -1)} className="store-action flex size-9 items-center justify-center rounded-full border border-[#dcddd3] hover:bg-white">
                            <Minus className="size-3" aria-hidden="true" />
                          </button>
                          <span className="min-w-5 text-center text-xs">{item.quantity}</span>
                          <button type="button" aria-label={`Tambah ${item.name}`} disabled={item.quantity >= item.stock} onClick={() => changeQuantity(item.id, 1)} className="store-action flex size-9 items-center justify-center rounded-full border border-[#dcddd3] hover:bg-white disabled:opacity-40">
                            <Plus className="size-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <button type="button" aria-label={`Hapus ${item.name}`} onClick={() => setCart((current) => current.filter((entry) => entry.id !== item.id))} className="store-action self-start rounded-full p-2.5 text-[#89897e] transition hover:bg-red-50 hover:text-red-700">
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex items-center gap-3 rounded-xl bg-[#efeee7] px-4 py-3 text-xs leading-5 text-[#687265]">
                <Truck className="size-4 shrink-0 text-[#6f8268]" aria-hidden="true" />
                Ongkir dan pembayaran akan dikonfirmasi oleh toko setelah pesanan diterima.
              </div>

              {cart.length > 0 && (
                <form onSubmit={submitOrder} className="space-y-3 border-t border-[#e7e2d7] pt-5">
                  <h3 className="font-serif text-xl text-[#1e392b]">Detail pengiriman</h3>
                  <div className="space-y-1.5">
                    <Label htmlFor="customer-name" className="text-xs text-[#596657]">Nama lengkap</Label>
                    <Input id="customer-name" autoComplete="name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} required minLength={2} maxLength={100} className="h-11 rounded-xl border-[#deded4] bg-white" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="customer-phone" className="text-xs text-[#596657]">Nomor WhatsApp / telepon</Label>
                    <Input id="customer-phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required minLength={8} maxLength={30} className="h-11 rounded-xl border-[#deded4] bg-white" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="customer-address" className="text-xs text-[#596657]">Alamat pengiriman</Label>
                    <textarea id="customer-address" autoComplete="street-address" value={address} onChange={(event) => setAddress(event.target.value)} required minLength={5} maxLength={500} rows={3} className="w-full resize-y rounded-xl border border-[#deded4] bg-white px-3 py-2.5 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-[#6d856b]" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="order-note" className="text-xs text-[#596657]">Catatan (opsional)</Label>
                    <Input id="order-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} placeholder="Patokan lokasi, waktu, dll." className="h-11 rounded-xl border-[#deded4] bg-white" />
                  </div>
                  {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-xs text-red-700">{error}</p>}
                  <div className="flex justify-between border-t border-dashed border-[#deded4] pt-4 text-sm">
                    <span className="text-[#74776d]">Subtotal</span>
                    <span className="font-semibold text-[#1e392b]">{rupiah(total)}</span>
                  </div>
                  <Button type="submit" disabled={submitting} className="h-12 w-full gap-2 rounded-full bg-[#1e392b] text-sm font-medium hover:bg-[#31553d]">
                    {submitting ? 'Mengirim pesanan...' : 'Kirim pesanan'}
                    {!submitting && <ArrowRight className="size-4" aria-hidden="true" />}
                  </Button>
                  <p className="text-center text-[10px] leading-4 text-[#89897e]">
                    Pesanan belum dibayar. Tim toko akan menghubungi Anda untuk konfirmasi.
                  </p>
                </form>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}

export function StoreHome() {
  const { products, loading, error, cart, addToCart } = useStoreContext()
  const featuredProducts = products.slice(0, 3)

  return (
    <>
      <section id="beranda" className="mx-auto grid max-w-7xl gap-8 px-4 pb-14 pt-8 sm:px-7 sm:pb-20 sm:pt-12 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:px-10 lg:pb-24 lg:pt-14">
        <div className="max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#dedbcf] bg-white/70 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8a6847] sm:text-[11px]">
            <span className="size-1.5 rounded-full bg-[#bd6744]" />
            Teman baik setiap upacara
          </div>
          <h1 className="max-w-[620px] font-serif text-[clamp(3.2rem,7vw,6.6rem)] leading-[0.94] tracking-[-0.065em] text-[#1e392b]">
            Hadirkan
            <br />
            <span className="italic text-[#b05d3e]">makna</span> di
            <br />
            setiap momen.
          </h1>
          <p className="mt-6 max-w-md text-sm leading-7 text-[#6e7469] sm:text-base">
            Pilihan perlengkapan upacara yang dikurasi dengan cermat, untuk menemani tradisi dan keseharian Anda.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/koleksi" className="store-action inline-flex h-13 items-center gap-3 rounded-full bg-[#1e392b] px-7 text-sm font-medium text-white transition hover:bg-[#31553d]">
              Jelajahi koleksi <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link to="/tentang-kami" className="store-action inline-flex h-13 items-center gap-2 rounded-full px-5 text-sm font-medium text-[#656e62] transition hover:bg-white">
              Cerita kami <ArrowDown className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-10 flex items-center gap-4 border-t border-[#e1ded4] pt-5">
            <div className="flex -space-x-2">
              <span className="flex size-8 items-center justify-center rounded-full border-2 border-[#f7f5ef] bg-[#d7a47a] text-[10px] text-white">✦</span>
              <span className="flex size-8 items-center justify-center rounded-full border-2 border-[#f7f5ef] bg-[#6e8a68] text-[10px] text-white">✦</span>
              <span className="flex size-8 items-center justify-center rounded-full border-2 border-[#f7f5ef] bg-[#c57855] text-[10px] text-white">✦</span>
            </div>
            <p className="text-xs leading-5 text-[#777a70]">
              Dipilih dengan hati
              <span className="block font-medium text-[#37493a]">untuk kebutuhan yang berarti</span>
            </p>
          </div>
        </div>

        <div className="store-hero-art relative min-h-[330px] overflow-hidden rounded-[30px] bg-[#e8e1cf] sm:min-h-[470px] lg:min-h-[560px]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_25%,rgba(255,255,255,0.7),transparent_38%),linear-gradient(145deg,#eee7d7,#d6d5bd_55%,#c7c9ae)]" />
          <div className="store-orbit absolute -right-16 top-9 size-64 rounded-full border border-[#1e392b]/10 sm:right-6 sm:size-80" />
          <div className="store-orbit store-orbit-reverse absolute right-0 top-24 size-52 rounded-full border border-[#1e392b]/10 sm:right-20 sm:top-16 sm:size-64" />
          <div className="absolute bottom-[-18%] left-[12%] size-[78%] rounded-t-full bg-[#e8c98e]/70" />
          <div className="absolute bottom-[-24%] right-[-12%] size-[66%] rounded-t-full bg-[#b96647]/75" />
          <div className="store-sparkle absolute left-[13%] top-[15%] flex size-14 items-center justify-center rounded-full bg-white/75 text-[#b96647] shadow-sm backdrop-blur sm:left-[18%] sm:top-[17%] sm:size-[72px]">
            <Sparkles className="size-7 sm:size-8" strokeWidth={1.4} aria-hidden="true" />
          </div>
          <div className="store-sparkle store-sparkle-delayed absolute right-[16%] top-[18%] flex size-10 items-center justify-center rounded-full bg-[#f3ead2]/80 text-[#49634b] sm:right-[19%] sm:top-[18%] sm:size-14">
            <Flower2 className="size-6 sm:size-7" strokeWidth={1.4} aria-hidden="true" />
          </div>
          <svg viewBox="0 0 540 500" className="absolute inset-x-0 bottom-0 mx-auto h-[88%] w-[90%] max-w-[540px]" role="img" aria-label="Ilustrasi dupa dan bunga persembahan">
            <ellipse cx="273" cy="447" rx="187" ry="25" fill="#584c36" opacity=".14" />
            <path d="M149 368c0-15 13-27 28-27h194c15 0 28 12 28 27v63H149z" fill="#f3ead7" />
            <path d="M149 367c10 22 36 38 76 41h118c26-3 46-17 56-41" fill="none" stroke="#cabda3" strokeWidth="4" />
            <ellipse cx="274" cy="368" rx="125" ry="35" fill="#fffaf0" />
            <ellipse cx="274" cy="366" rx="105" ry="23" fill="#e7d3ad" />
            <path d="M210 336l-10-172M251 339l-1-198M294 338l11-175M333 340l28-155" stroke="#634b36" strokeWidth="7" strokeLinecap="round" />
            <path d="M200 163c-14-26 20-36 4-61M250 140c-17-24 18-34 2-59M306 164c-13-24 19-33 5-57M361 184c-13-21 17-31 5-51" fill="none" stroke="#bd6744" strokeWidth="5" strokeLinecap="round" />
            <circle cx="204" cy="99" r="6" fill="#e5b46e" />
            <circle cx="251" cy="81" r="6" fill="#e5b46e" />
            <circle cx="312" cy="102" r="6" fill="#e5b46e" />
            <circle cx="366" cy="128" r="6" fill="#e5b46e" />
            <path d="M169 365c-22-21-26-42-10-56 13-12 33-5 42 13M379 362c23-19 29-40 14-55-12-12-32-7-43 11" fill="none" stroke="#76815d" strokeWidth="7" strokeLinecap="round" />
            <g fill="#c96f4d">
              <circle cx="158" cy="303" r="8" /><circle cx="147" cy="298" r="6" /><circle cx="168" cy="293" r="6" />
              <circle cx="395" cy="304" r="8" /><circle cx="384" cy="297" r="6" /><circle cx="405" cy="295" r="6" />
            </g>
            <g fill="#e8c98e">
              <circle cx="157" cy="304" r="3" /><circle cx="394" cy="304" r="3" />
            </g>
            <path d="M215 365c13-23 32-27 48-15 15 11 12 31-4 43-14 10-32 4-44-13z" fill="#d9a95f" />
            <path d="M315 365c-13-23-32-27-48-15-15 11-12 31 4 43 14 10 32 4 44-13z" fill="#d9a95f" />
            <circle cx="266" cy="377" r="8" fill="#fff2d6" />
          </svg>
          <div className="absolute bottom-5 left-5 rounded-2xl border border-white/60 bg-white/75 px-4 py-3 shadow-sm backdrop-blur-md sm:bottom-7 sm:left-7">
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#8b7654]">Dibuat untuk momen</p>
            <p className="mt-1 font-serif text-lg italic text-[#243b2c] sm:text-xl">yang penuh arti</p>
          </div>
          <div className="absolute right-5 top-5 flex size-12 rotate-[-12deg] items-center justify-center rounded-full bg-[#1e392b] text-[#f1d89e] sm:right-7 sm:top-7 sm:size-[60px]">
            <span className="text-center text-[8px] font-semibold uppercase leading-[1.1] tracking-[0.08em]">dipilih<br />dengan<br />hati</span>
          </div>
        </div>
      </section>

      <section className="border-y border-[#e7e2d7] bg-[#fbfaf6]">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 py-6 sm:grid-cols-3 sm:px-7 lg:px-10">
          {[
            { icon: Flower2, title: 'Pilihan penuh perhatian', copy: 'Kebutuhan upacara pilihan untuk berbagai momen.' },
            { icon: Truck, title: 'Pesan tanpa repot', copy: 'Kirim detail pesanan, toko bantu konfirmasi.' },
            { icon: Flame, title: 'Stok lebih jelas', copy: 'Ketersediaan barang mengikuti stok toko.' },
          ].map(({ icon: Icon, title, copy }) => (
            <div key={title} className="flex items-start gap-3 px-1 sm:px-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#efeee6] text-[#557052]">
                <Icon className="size-[18px]" strokeWidth={1.6} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#314636]">{title}</p>
                <p className="mt-1 text-xs leading-5 text-[#7c7d72]">{copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-7 sm:py-20 lg:px-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#a56846]">Koleksi kami</p>
            <h2 className="mt-2 font-serif text-4xl tracking-[-0.04em] text-[#1e392b] sm:text-5xl">Pilihan untuk memulai.</h2>
            <p className="mt-3 max-w-lg text-sm leading-6 text-[#74776d]">
              Jelajahi beberapa kebutuhan upacara pilihan dari toko kami.
            </p>
          </div>
          <Link to="/koleksi" className="store-action inline-flex h-12 w-fit items-center gap-2 rounded-full border border-[#d5d7ca] px-6 text-sm font-medium text-[#314636] transition hover:bg-white">
            Lihat semua koleksi <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {loading && <p className="mt-8 rounded-2xl bg-white p-8 text-center text-sm text-[#74776d]">Memuat koleksi...</p>}
        {!loading && error && products.length === 0 && (
          <p role="alert" className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</p>
        )}
        {!loading && !error && products.length === 0 && (
          <div className="mt-8 rounded-3xl border border-dashed border-[#d8d6ca] bg-white/70 px-6 py-12 text-center">
            <Flower2 className="mx-auto size-9 text-[#8a9a7e]" strokeWidth={1.4} aria-hidden="true" />
            <p className="mt-4 font-medium">Koleksi sedang disiapkan</p>
            <p className="mt-1 text-sm text-[#7c7d72]">Silakan kembali lagi nanti.</p>
          </div>
        )}
        {!loading && products.length > 0 && (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                quantityInCart={cart.find((item) => item.id === product.id)?.quantity ?? 0}
                onAdd={() => addToCart(product)}
              />
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-7 sm:pb-20 lg:px-10">
        <div className="grid gap-8 overflow-hidden rounded-[28px] bg-[#eae5d8] p-6 sm:p-10 md:grid-cols-[1fr_auto] md:items-center">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a56846]">Dari kami untuk Anda</p>
            <h2 className="mt-3 font-serif text-3xl leading-tight tracking-[-0.04em] text-[#1e392b] sm:text-4xl">
              Tradisi terasa dekat, saat setiap persiapan dilakukan dengan tenang.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-[#707467]">
              Kenali cara kami membantu Anda menyiapkan keperluan melalui halaman Tentang Kami.
            </p>
          </div>
          <Link to="/tentang-kami" className="inline-flex h-12 w-fit items-center gap-2 rounded-full border border-[#b8b8a8] px-5 text-sm font-medium text-[#314636] transition hover:bg-white/60">
            Tentang kami <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  )
}

export function StoreCatalog() {
  const { products, visibleProducts, categories, loading, error, search, category, setSearch, setCategory, cart, addToCart } = useStoreContext()

  return (
    <section className="mx-auto min-h-[65vh] max-w-7xl px-4 py-12 sm:px-7 sm:py-16 lg:px-10">
      <div className="rounded-[26px] bg-[#eae5d8] px-6 py-8 sm:px-10 sm:py-11">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#a56846]">Koleksi kami</p>
        <div className="mt-2 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-serif text-4xl tracking-[-0.04em] text-[#1e392b] sm:text-5xl">Temukan yang Anda cari.</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#74776d]">
              Jelajahi kebutuhan upacara pilihan. Stok dan harga mengikuti informasi terbaru dari toko.
            </p>
          </div>
          <label className="relative block w-full md:max-w-[280px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#909086]" aria-hidden="true" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari kebutuhan..." aria-label="Cari barang" className="h-11 rounded-full border-[#deded4] bg-white pl-10" />
          </label>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {categories.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setCategory(name)}
              className={`store-action min-h-11 rounded-full px-5 py-2.5 text-xs font-medium transition ${
                category === name
                  ? 'bg-[#1e392b] text-white'
                  : 'border border-[#dfded4] bg-white/70 text-[#73776c] hover:border-[#1e392b]'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
        {!loading && <p className="text-xs text-[#828276]">{visibleProducts.length} barang ditemukan</p>}
      </div>

      {loading && <p className="mt-8 rounded-2xl bg-white p-8 text-center text-sm text-[#74776d]">Memuat koleksi...</p>}
      {!loading && error && products.length === 0 && (
        <p role="alert" className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</p>
      )}
      {!loading && !error && products.length === 0 && (
        <div className="mt-8 rounded-3xl border border-dashed border-[#d8d6ca] bg-white/70 px-6 py-16 text-center">
          <Flower2 className="mx-auto size-9 text-[#8a9a7e]" strokeWidth={1.4} aria-hidden="true" />
          <p className="mt-4 font-medium">Koleksi sedang disiapkan</p>
          <p className="mt-1 text-sm text-[#7c7d72]">Silakan kembali lagi nanti.</p>
        </div>
      )}
      {!loading && products.length > 0 && visibleProducts.length === 0 && (
        <p className="mt-8 rounded-2xl bg-white p-8 text-center text-sm text-[#74776d]">Tidak ada barang yang cocok dengan pencarian.</p>
      )}
      {!loading && visibleProducts.length > 0 && (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleProducts.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
              quantityInCart={cart.find((item) => item.id === product.id)?.quantity ?? 0}
              onAdd={() => addToCart(product)}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export function StoreAbout() {
  return (
    <div className="mx-auto min-h-[70vh] max-w-7xl px-4 py-12 sm:px-7 sm:py-16 lg:px-10">
      <section className="grid gap-8 overflow-hidden rounded-[28px] bg-[#eae5d8] p-6 sm:p-10 lg:grid-cols-[1fr_0.8fr] lg:items-center lg:p-14">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#a56846]">Tentang kami</p>
          <h1 className="mt-3 max-w-2xl font-serif text-4xl leading-[1.05] tracking-[-0.05em] text-[#1e392b] sm:text-6xl">
            Menemani persiapan, dengan lebih tenang.
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-[#6e7469] sm:text-base">
            Toko Upacara menyediakan pilihan perlengkapan upacara untuk membantu Anda menyiapkan kebutuhan dengan mudah. Kami ingin proses memilih, menanyakan stok, dan mengirim pesanan terasa sederhana.
          </p>
          <Link to="/koleksi" className="store-action mt-7 inline-flex h-13 items-center gap-3 rounded-full bg-[#1e392b] px-7 text-sm font-medium text-white transition hover:bg-[#31553d]">
            Lihat koleksi <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="store-hero-art relative flex min-h-[270px] items-center justify-center overflow-hidden rounded-[22px] bg-[#d4d5c1] sm:min-h-[340px]">
          <div className="absolute -right-10 -top-10 size-64 rounded-full border border-[#1e392b]/10" />
          <div className="absolute -bottom-20 -left-10 size-64 rounded-full bg-[#d9a95f]/50" />
          <div className="relative flex size-40 items-center justify-center rounded-full bg-[#f5efde] text-[#567255] shadow-[0_20px_60px_-25px_rgba(40,54,38,0.3)] sm:size-52">
            <Flower2 className="size-24 sm:size-32" strokeWidth={1} aria-hidden="true" />
            <span className="absolute -right-2 top-5 flex size-12 items-center justify-center rounded-full bg-[#bd6744] text-[#fff5dd] sm:size-14">
              <Sparkles className="size-6" strokeWidth={1.4} aria-hidden="true" />
            </span>
          </div>
          <p className="absolute bottom-5 left-5 font-serif text-xl italic text-[#425640]">Dengan hati</p>
        </div>
      </section>

      <section className="py-14 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#a56846]">Yang kami utamakan</p>
          <h2 className="mt-2 font-serif text-3xl tracking-[-0.04em] text-[#1e392b] sm:text-4xl">Sederhana, jelas, dan membantu.</h2>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            { number: '01', title: 'Pilihan yang relevan', copy: 'Katalog berisi barang yang dikelola langsung oleh toko.' },
            { number: '02', title: 'Informasi stok', copy: 'Ketersediaan diperbarui mengikuti pergerakan stok.' },
            { number: '03', title: 'Konfirmasi personal', copy: 'Pesanan ditinjau toko sebelum pembayaran dan pengiriman disepakati.' },
          ].map(({ number, title, copy }) => (
            <article key={number} className="rounded-2xl border border-[#e5e2d8] bg-[#fcfbf7] p-5 sm:p-6">
              <p className="font-serif text-2xl italic text-[#bd6744]">{number}</p>
              <h3 className="mt-5 font-semibold text-[#314636]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#777a70]">{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-[26px] bg-[#1e392b] px-6 py-8 text-white sm:px-10 sm:py-10">
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e9c989]">Cara berbelanja</p>
            <h2 className="mt-2 font-serif text-3xl tracking-[-0.04em] sm:text-4xl">Pesan dalam tiga langkah.</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/70">
              Pilih barang, kirim data pemesan, lalu tunggu toko menghubungi Anda untuk mengonfirmasi ongkir dan pembayaran.
            </p>
          </div>
          <Link to="/koleksi" className="store-action inline-flex h-13 w-fit items-center gap-2 rounded-full bg-[#f1d89e] px-6 text-sm font-semibold text-[#243b2c] transition hover:bg-white">
            Mulai belanja <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  )
}
