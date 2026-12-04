import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

// Roles que pueden entrar a cada ruta (las mismas reglas que App.jsx)
function rolesDeRuta(ruta) {
  if (ruta === '/encargado/pedidos' || ruta === '/encargado/productos') return ['encargado', 'barista']
  if (ruta.startsWith('/encargado')) return ['encargado']
  return ['cliente']
}

export default function Login() {
  const { usuario, iniciarSesion } = useAuth()
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to="/" replace />

  async function enviar(e) {
    e.preventDefault()
    setError('')
    setEnviando(true)
    try {
      const yo = await iniciarSesion(username, password)
      // Vuelve a la página pedida solo si corresponde al rol del usuario que entró
      const desde = ubicacion.state?.desde
      const valida = desde && desde !== '/login' && rolesDeRuta(desde).includes(yo.rol)
      navegar(valida ? desde : '/', { replace: true })
    } catch (err) {
      if (err.status === 401) setError('Usuario o contraseña incorrectos.')
      else if (err.status === 429) setError('Demasiados intentos. Espera un minuto y vuelve a intentarlo.')
      else setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="login-pagina">
      <section className="login-portada">
        <div className="login-ilustracion" aria-hidden="true">
          ☕🥪🧁
        </div>
        <div>
          <h1>Tu pedido listo, sin filas</h1>
          <p>Arma tu pedido desde el celular, elige la hora de retiro y pásalo a buscar en el recreo.</p>
        </div>
        <ul className="login-beneficios">
          <li>
            <span>📱</span> Pide desde donde estés
          </li>
          <li>
            <span>⏰</span> Elige cuándo retirarlo
          </li>
          <li>
            <span>✅</span> Te esperamos con todo listo
          </li>
        </ul>
      </section>

      <form className="login" onSubmit={enviar}>
        <h2>Iniciar sesión</h2>
        <p className="subtitulo">
          ¿No tienes cuenta? <Link to="/registro">Créala aquí</Link>
        </p>
        <label>
          Usuario o correo
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            placeholder="tucorreo@ejemplo.com"
            required
          />
        </label>
        <label>
          Contraseña
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="••••••••"
            required
          />
        </label>
        {error && <p className="alerta error">{error}</p>}
        <button disabled={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
      </form>
    </div>
  )
}
