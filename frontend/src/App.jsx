import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext'
import RutaProtegida from './auth/RutaProtegida'
import Menu from './components/Menu'
import Login from './pages/Login'
import Pendiente from './pages/Pendiente'

// "/" lleva a la pantalla principal de cada rol
function Inicio() {
  const { esEncargado } = useAuth()
  return <Navigate to={esEncargado ? '/encargado/pedidos' : '/catalogo'} replace />
}

export default function App() {
  return (
    <AuthProvider>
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
              <Route path="/catalogo" element={<Pendiente titulo="Catálogo" />} />
              <Route path="/mis-pedidos" element={<Pendiente titulo="Mis pedidos" />} />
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
    </AuthProvider>
  )
}
