import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import RequireLogin from './components/RequireLogin'
import LoginPage from './pages/LoginPage'
import ProductEditorPage from './pages/ProductEditorPage'
import ProductPage from './pages/ProductPage'
import ProductsPage from './pages/ProductsPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireLogin />}>
          <Route element={<Layout />}>
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/new" element={<ProductEditorPage key="new" />} />
            <Route path="/products/:id" element={<ProductPage />} />
            <Route path="/products/:id/edit" element={<ProductEditorPage key="edit" />} />
            <Route path="*" element={<Navigate to="/products" replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
