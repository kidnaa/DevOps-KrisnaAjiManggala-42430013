import type { ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from '@/pages/Login'
import Products from '@/pages/Products'
import Dashboard from '@/pages/Dashboard'
import Stock from '@/pages/Stock'
import Sales from '@/pages/Sales'
import Warehouse from '@/pages/Warehouse'
import Storefront, { StoreAbout, StoreCatalog, StoreHome } from '@/pages/Storefront'
import OnlineOrders from '@/pages/OnlineOrders'
import { getSessionId } from '@/lib/api'

function RequireLogin({ children }: { children: ReactNode }) {
  return getSessionId() ? <>{children}</> : <Navigate to="/admin/login" replace />
}

function AdminEntry() {
  return <Navigate to={getSessionId() ? '/admin/dashboard' : '/admin/login'} replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Storefront />}>
          <Route index element={<StoreHome />} />
          <Route path="koleksi" element={<StoreCatalog />} />
          <Route path="tentang-kami" element={<StoreAbout />} />
        </Route>
        <Route path="/shop" element={<Navigate to="/" replace />} />
        <Route path="/admin" element={<AdminEntry />} />
        <Route path="/admin/login" element={<Login />} />
        <Route
          path="/admin/dashboard"
          element={
            <RequireLogin>
              <Dashboard />
            </RequireLogin>
          }
        />
        <Route
          path="/admin/products"
          element={
            <RequireLogin>
              <Products />
            </RequireLogin>
          }
        />
        <Route
          path="/admin/stock"
          element={
            <RequireLogin>
              <Stock />
            </RequireLogin>
          }
        />
        <Route
          path="/admin/sales"
          element={
            <RequireLogin>
              <Sales />
            </RequireLogin>
          }
        />
        <Route
          path="/admin/warehouse"
          element={
            <RequireLogin>
              <Warehouse />
            </RequireLogin>
          }
        />
        <Route
          path="/admin/online-orders"
          element={
            <RequireLogin>
              <OnlineOrders />
            </RequireLogin>
          }
        />
        <Route path="/login" element={<Navigate to="/admin/login" replace />} />
        <Route path="/products" element={<Navigate to="/admin/products" replace />} />
        <Route path="/stock" element={<Navigate to="/admin/stock" replace />} />
        <Route path="/sales" element={<Navigate to="/admin/sales" replace />} />
        <Route path="/warehouse" element={<Navigate to="/admin/warehouse" replace />} />
        <Route path="/online-orders" element={<Navigate to="/admin/online-orders" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}