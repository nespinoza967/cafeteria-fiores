import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext'
import RutaProtegida from './auth/RutaProtegida'
import { CarritoProvider } from './carrito/CarritoContext'
import Menu from './components/Menu'
import Carrito from './pages/Carrito'
import Catalogo from './pages/Catalogo'
import Login from './pages/Login'
import MisPedidos from './pages/MisPedidos'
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
              <Route path="/encargado/productos" element={<Pendiente titulo="Gestión de productos" />} />
              <Route path="/encargado/pedidos" element={<Pendiente titulo="Pedidos del día" />} />
            </Route>

            <Route path="*" element={<Pendiente titulo="Página no encontrada" />} />
          </Routes>
        </main>
      </BrowserRouter>
      </CarritoProvider>
    </AuthProvider>
  )
}
