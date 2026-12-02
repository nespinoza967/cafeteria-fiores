import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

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
      const esDeEncargado = desde?.startsWith('/encargado')
      const valida = desde && desde !== '/login' && esDeEncargado === (yo.rol === 'encargado')
      navegar(valida ? desde : '/', { replace: true })
    } catch (err) {
      setError(err.status === 401 ? 'Usuario o contraseña incorrectos.' : err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="tarjeta login" onSubmit={enviar}>
      <h1>Iniciar sesión</h1>
      <label>
        Usuario
        <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
      </label>
      <label>
        Contraseña
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
      </label>
      {error && <p className="alerta error">{error}</p>}
      <button disabled={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
    </form>
  )
}
