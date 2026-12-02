import { Link } from 'react-router-dom'

/** Página para rutas que no existen. */
export default function Pendiente({ titulo }) {
  return (
    <div className="tarjeta vacio-estado">
      <span className="grande" aria-hidden="true">
        🧭
      </span>
      <h2>{titulo}</h2>
      <p>La dirección que buscas no existe.</p>
      <Link to="/">Volver al inicio</Link>
    </div>
  )
}
