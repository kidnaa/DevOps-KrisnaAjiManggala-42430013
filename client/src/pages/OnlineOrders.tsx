import { useEffect, useState } from 'react'
import { Check, Clock3, PackageCheck, RefreshCw, X } from 'lucide-react'
import AppLayout from '@/components/AppLayout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { api } from '@/lib/api'

type OrderItem = { id: number; productName: string; quantity: number; price: number }
type OnlineOrder = {
  id: number
  customerName: string
  phone: string
  address: string
  note: string | null
  status: string
  total: number
  createdAt: string
  items: OrderItem[]
}

const rupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)

const statusInfo: Record<string, { label: string; className: string }> = {
  PENDING: { label: 'Menunggu konfirmasi', className: 'bg-amber-50 text-amber-800' },
  CONFIRMED: { label: 'Diproses', className: 'bg-blue-50 text-blue-800' },
  COMPLETED: { label: 'Selesai', className: 'bg-emerald-50 text-emerald-800' },
  CANCELLED: { label: 'Dibatalkan', className: 'bg-red-50 text-red-800' },
}

export default function OnlineOrders() {
  const [orders, setOrders] = useState<OnlineOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updating, setUpdating] = useState<number | null>(null)

  async function loadOrders() {
    setError('')
    try {
      setOrders(await api<OnlineOrder[]>('/store/orders'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat pesanan')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    api<OnlineOrder[]>('/store/orders')
      .then((data) => {
        if (active) setOrders(data)
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Gagal memuat pesanan')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function updateStatus(order: OnlineOrder, status: 'CONFIRMED' | 'COMPLETED' | 'CANCELLED') {
    if (status === 'CANCELLED' && !window.confirm(`Batalkan pesanan #${order.id}? Stok barang akan dikembalikan.`)) {
      return
    }
    setUpdating(order.id)
    setError('')
    try {
      await api(`/store/orders/${order.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      await loadOrders()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui pesanan')
    } finally {
      setUpdating(null)
    }
  }

  return (
    <AppLayout title="Pesanan online">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Tinjau detail, konfirmasi pelanggan, lalu perbarui status pesanan.</p>
        </div>
        <Button type="button" variant="outline" onClick={() => void loadOrders()} disabled={loading} className="gap-2">
          <RefreshCw className="size-4" aria-hidden="true" />
          Muat ulang
        </Button>
      </div>

      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {loading && <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Memuat pesanan...</p>}
      {!loading && !error && orders.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <PackageCheck className="mx-auto size-9 text-muted-foreground" aria-hidden="true" />
            <p className="mt-3 font-medium">Belum ada pesanan online</p>
            <p className="mt-1 text-sm text-muted-foreground">Pesanan pelanggan akan muncul di halaman ini.</p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {orders.map((order) => {
          const status = statusInfo[order.status] ?? { label: order.status, className: 'bg-muted text-muted-foreground' }
          const isUpdating = updating === order.id
          return (
            <Card key={order.id}>
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
                <div>
                  <CardTitle className="text-base">Pesanan #{order.id}</CardTitle>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock3 className="size-3.5" aria-hidden="true" />
                    {new Date(order.createdAt).toLocaleString('id-ID')}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${status.className}`}>{status.label}</span>
              </CardHeader>
              <CardContent>
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(240px,0.8fr)]">
                  <div>
                    <h3 className="text-sm font-semibold">Barang dipesan</h3>
                    <ul className="mt-2 divide-y rounded-lg border px-3">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-3 py-2.5 text-sm">
                          <span>{item.productName} <span className="text-muted-foreground">× {item.quantity}</span></span>
                          <span className="shrink-0 font-medium">{rupiah(item.price * item.quantity)}</span>
                        </li>
                      ))}
                      <li className="flex justify-between gap-3 py-3 text-sm font-semibold">
                        <span>Total</span><span>{rupiah(order.total)}</span>
                      </li>
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-sm font-semibold">Informasi pelanggan</h3>
                      <p className="mt-2 text-sm">{order.customerName}</p>
                      <a href={`tel:${order.phone}`} className="mt-1 inline-block text-sm text-primary underline">{order.phone}</a>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{order.address}</p>
                      {order.note && <p className="mt-2 text-sm"><span className="font-medium">Catatan:</span> {order.note}</p>}
                    </div>
                    {order.status === 'PENDING' && (
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => void updateStatus(order, 'CONFIRMED')} disabled={isUpdating} className="gap-1.5">
                          <Check className="size-4" aria-hidden="true" /> Konfirmasi
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void updateStatus(order, 'CANCELLED')} disabled={isUpdating} className="gap-1.5">
                          <X className="size-4" aria-hidden="true" /> Batalkan
                        </Button>
                      </div>
                    )}
                    {order.status === 'CONFIRMED' && (
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => void updateStatus(order, 'COMPLETED')} disabled={isUpdating} className="gap-1.5">
                          <PackageCheck className="size-4" aria-hidden="true" /> Tandai selesai
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void updateStatus(order, 'CANCELLED')} disabled={isUpdating} className="gap-1.5">
                          <X className="size-4" aria-hidden="true" /> Batalkan
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </AppLayout>
  )
}
