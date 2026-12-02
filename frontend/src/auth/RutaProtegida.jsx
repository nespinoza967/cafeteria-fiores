import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'

/**
 * Protege un grupo de rutas.
 * - Sin sesión: redirige a /login (y luego vuelve a la página pedida).
 * - Con `rol` y un usuario de otro rol: muestra "Acceso denegado".
 */
export default function RutaProtegida({ rol }) {
  const { usuario, cargando } = useAuth()
  const ubicacion = useLocation()

  if (cargando) return <p className="estado">Cargando sesión…</p>
  if (!usuario) return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />
  if (rol && usuario.rol !== rol) {
    return (
      <div className="tarjeta acceso-denegado">
        <div className="grande" aria-hidden="true">
          🔒
        </div>
        <h2>Acceso denegado</h2>
        <p>
          Esta sección es solo para el {rol}. Tu rol es <strong>{usuario.rol}</strong>.
        </p>
        <Link to="/">Volver al inicio</Link>
      </div>
    )
  }
  return <Outlet />
}
