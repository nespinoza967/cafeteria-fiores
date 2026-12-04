import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useCarrito } from '../carrito/CarritoContext'
import { iniciales } from '../utils/emoji'

export default function Menu() {
  const { usuario, esEncargado, gestionaPedidos, cerrarSesion } = useAuth()
  const { unidades } = useCarrito()
  const navegar = useNavigate()

  function salir() {
    cerrarSesion()
    navegar('/login', { replace: true })
  }

  return (
    <header className="menu">
      <Link to="/" className="marca">
        <span className="marca-logo" aria-hidden="true">
          ☕
        </span>
        Cafetería Fiores
      </Link>
      {usuario && (
        <>
          <nav>
            {gestionaPedidos ? (
              <>
                <NavLink to="/encargado/pedidos">📋 Pedidos del día</NavLink>
                {esEncargado && <NavLink to="/encargado/productos">🧁 Productos</NavLink>}
              </>
            ) : (
              <>
                <NavLink to="/catalogo">🍽️ Catálogo</NavLink>
                <NavLink to="/carrito">
                  🛒 Carrito <span className={`contador ${unidades ? '' : 'vacio'}`}>{unidades}</span>
                </NavLink>
                <NavLink to="/mis-pedidos">🧾 Mis pedidos</NavLink>
              </>
            )}
          </nav>
          <div className="usuario">
            <span className="avatar" aria-hidden="true">
              {iniciales(usuario)}
            </span>
            <span className="usuario-datos">
              <strong>{usuario.first_name || usuario.username}</strong>
              <span className="rol">{usuario.rol}</span>
            </span>
            <button className="secundario chico" onClick={salir}>
              Cerrar sesión
            </button>
          </div>
        </>
      )}
    </header>
  )
}
