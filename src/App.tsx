import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import Home from './pages/Home'
import MotoDetail from './pages/MotoDetail'
import SellMoto from './pages/SellMoto'
import Favoritos from './pages/Favoritos'
import Agencias from './pages/Agencias'
import Tendencias from './pages/Tendencias'
import Layout from './components/Layout'
import { ComparadorProvider } from './context/ComparadorContext'
import { ToastProvider } from './context/ToastContext'

const Admin = lazy(() => import('./pages/Admin'))

function App() {
  return (
    <ToastProvider>
      <ComparadorProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="motos/:id" element={<MotoDetail />} />
              <Route path="vender" element={<SellMoto />} />
              <Route path="favoritos" element={<Favoritos />} />
              <Route path="agencias" element={<Agencias />} />
              <Route path="tendencias" element={<Tendencias />} />
            </Route>
            <Route
              path="/ignacio-admin-panel"
              element={
                <Suspense fallback={<div className="min-h-screen bg-gray-900 flex items-center justify-center text-gray-500">Cargando...</div>}>
                  <Admin />
                </Suspense>
              }
            />
          </Routes>
        </BrowserRouter>
      </ComparadorProvider>
    </ToastProvider>
  )
}

export default App
