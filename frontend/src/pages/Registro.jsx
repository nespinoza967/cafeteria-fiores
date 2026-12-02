import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import ErroresCampo from '../components/ErroresCampo'
import RequisitosContrasena from '../components/RequisitosContrasena'
import { contrasenaValida } from '../utils/contrasena'

const VACIO = { first_name: '', last_name: '', email: '', password: '', password2: '' }

export default function Registro() {
  const { usuario, registrar } = useAuth()
  const navegar = useNavigate()
  const [datos, setDatos] = useState(VACIO)
  const [verContrasena, setVerContrasena] = useState(false)
  const [errores, setErrores] = useState(null)
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to="/" replace />

  const cambiar = (campo) => (e) => setDatos((actual) => ({ ...actual, [campo]: e.target.value }))
  const listo =
    datos.first_name.trim() &&
    datos.last_name.trim() &&
    datos.email.trim() &&
    contrasenaValida(datos.password) &&
    datos.password === datos.password2

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    setErrores(null)
    try {
      await registrar(datos)
      navegar('/catalogo', { replace: true, state: { bienvenida: true } })
    } catch (err) {
      if (err.status === 429) setErrores({ detail: 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.' })
      else setErrores(err.datos && Object.keys(err.datos).length ? err.datos : { detail: err.message })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="login-pagina">
      <section className="login-portada">
        <div className="login-ilustracion" aria-hidden="true">
          🥐☕✨
        </div>
        <div>
          <h1>Crea tu cuenta</h1>
          <p>Regístrate con tu correo y empieza a pedir en menos de un minuto.</p>
        </div>
        <ul className="login-beneficios">
          <li>
            <span>🔒</span> Tu contraseña se guarda cifrada
          </li>
          <li>
            <span>🧾</span> Revisa tu historial de pedidos
          </li>
          <li>
            <span>⏰</span> Retira a la hora que elijas
          </li>
        </ul>
      </section>

      {/* noValidate: los errores finales los entrega la API */}
      <form className="login" onSubmit={enviar} noValidate>
        <h2>Crear cuenta</h2>
        <p className="subtitulo">
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
        </p>

        <div className="fila-campos">
          <label>
            Nombre
            <input value={datos.first_name} onChange={cambiar('first_name')} autoComplete="given-name" />
            <ErroresCampo errores={errores} campo="first_name" />
          </label>
          <label>
            Apellido
            <input value={datos.last_name} onChange={cambiar('last_name')} autoComplete="family-name" />
            <ErroresCampo errores={errores} campo="last_name" />
          </label>
        </div>

        <label>
          Correo
          <input
            type="email"
            value={datos.email}
            onChange={cambiar('email')}
            autoComplete="email"
            placeholder="tucorreo@ejemplo.com"
          />
          <ErroresCampo errores={errores} campo="email" />
        </label>

        <label>
          Contraseña
          <div className="campo-contrasena">
            <input
              type={verContrasena ? 'text' : 'password'}
              value={datos.password}
              onChange={cambiar('password')}
              autoComplete="new-password"
            />
            <button
              type="button"
              className="ver-contrasena"
              onClick={() => setVerContrasena((v) => !v)}
              aria-label={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {verContrasena ? '🙈' : '👁️'}
            </button>
          </div>
          <ErroresCampo errores={errores} campo="password" />
        </label>

        <label>
          Repetir contraseña
          <input
            type={verContrasena ? 'text' : 'password'}
            value={datos.password2}
            onChange={cambiar('password2')}
            autoComplete="new-password"
          />
          <ErroresCampo errores={errores} campo="password2" />
        </label>

        <RequisitosContrasena contrasena={datos.password} confirmacion={datos.password2} />

        {errores?.detail && <p className="alerta error">{errores.detail}</p>}

        <button disabled={enviando || !listo}>{enviando ? 'Creando cuenta…' : 'Crear cuenta'}</button>
      </form>
    </div>
  )
}
