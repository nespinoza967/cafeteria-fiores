import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext'
import RutaProtegida from './auth/RutaProtegida'
import { CarritoProvider } from './carrito/CarritoContext'
import Menu from './components/Menu'
import Carrito from './pages/Carrito'
import Catalogo from './pages/Catalogo'
import FormProducto from './pages/FormProducto'
import GestionProductos from './pages/GestionProductos'
import Login from './pages/Login'
import MisPedidos from './pages/MisPedidos'
import PedidosDia from './pages/PedidosDia'
import Registro from './pages/Registro'
import Pendiente from './pages/Pendiente'

// Al cambiar de página, vuelve arriba
function VolverArriba() {
  const { pathname } = useLocation()
  // Con llaves: el efecto no debe devolver nada (scrollTo puede devolver una promesa)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

// "/" lleva a la pantalla principal de cada rol
function Inicio() {
  const { esEncargado } = useAuth()
  return <Navigate to={esEncargado ? '/encargado/pedidos' : '/catalogo'} replace />
}

export default function App() {
  return (
    <AuthProvider>
      <CarritoProvider>
      <BrowserRouter>
        <VolverArriba />
        <Menu />
        <main>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/registro" element={<Registro />} />

            {/* Cualquier usuario con sesión */}
            <Route element={<RutaProtegida />}>
              <Route path="/" element={<Inicio />} />
            </Route>

            {/* Solo clientes */}
            <Route element={<RutaProtegida rol="cliente" />}>
              <Route path="/catalogo" element={<Catalogo />} />
              <Route path="/carrito" element={<Carrito />} />
              <Route path="/mis-pedidos" element={<MisPedidos />} />
            </Route>

            {/* Solo encargado */}
            <Route element={<RutaProtegida rol="encargado" />}>
              <Route path="/encargado/productos" element={<GestionProductos />} />
              <Route path="/encargado/productos/nuevo" element={<FormProducto />} />
              <Route path="/encargado/productos/:id/editar" element={<FormProducto />} />
              <Route path="/encargado/pedidos" element={<PedidosDia />} />
            </Route>

            <Route path="*" element={<Pendiente titulo="Página no encontrada" />} />
          </Routes>
        </main>
      </BrowserRouter>
      </CarritoProvider>
    </AuthProvider>
  )
}
