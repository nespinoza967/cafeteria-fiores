import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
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
import Pendiente from './pages/Pendiente'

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
        <Menu />
        <main>
          <Routes>
            <Route path="/login" element={<Login />} />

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
