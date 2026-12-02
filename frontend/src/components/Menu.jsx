import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useCarrito } from '../carrito/CarritoContext'

export default function Menu() {
  const { usuario, esEncargado, cerrarSesion } = useAuth()
  const { unidades } = useCarrito()
  const navegar = useNavigate()

  function salir() {
    cerrarSesion()
    navegar('/login', { replace: true })
  }

  return (
    <header className="menu">
      <span className="marca">☕ Cafetería Fiores</span>
      {usuario && (
        <>
          <nav>
            {esEncargado ? (
              <>
                <NavLink to="/encargado/productos">Productos</NavLink>
                <NavLink to="/encargado/pedidos">Pedidos del día</NavLink>
              </>
            ) : (
              <>
                <NavLink to="/catalogo">Catálogo</NavLink>
                <NavLink to="/carrito">
                  Carrito <span className="contador">{unidades}</span>
                </NavLink>
                <NavLink to="/mis-pedidos">Mis pedidos</NavLink>
              </>
            )}
          </nav>
          <div className="usuario">
            <span>
              {usuario.first_name || usuario.username} <small className="rol">{usuario.rol}</small>
            </span>
            <button className="secundario" onClick={salir}>
              Cerrar sesión
            </button>
          </div>
        </>
      )}
    </header>
  )
}
