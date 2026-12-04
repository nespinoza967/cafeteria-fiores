import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, tokens } from '../api/cliente'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  // true mientras se revisa si hay una sesión guardada al abrir la página
  const [cargando, setCargando] = useState(Boolean(tokens.acceso()))

  const cerrarSesion = useCallback(() => {
    tokens.borrar()
    setUsuario(null)
  }, [])

  // Al cargar la app, si hay token guardado se pide el usuario a /api/me/
  useEffect(() => {
    if (!tokens.acceso()) return
    api('/me/')
      .then(setUsuario)
      .catch(() => cerrarSesion())
      .finally(() => setCargando(false))
  }, [cerrarSesion])

  // El cliente HTTP avisa cuando el token no se pudo renovar
  useEffect(() => {
    const alExpirar = () => setUsuario(null)
    window.addEventListener('sesion-expirada', alExpirar)
    return () => window.removeEventListener('sesion-expirada', alExpirar)
  }, [])

  async function iniciarSesion(username, password) {
    const par = await api('/auth/login/', {
      method: 'POST',
      body: { username, password },
      autenticar: false,
    })
    tokens.guardar(par)
    const yo = await api('/me/')
    setUsuario(yo)
    return yo
  }

  // Crea la cuenta (siempre como cliente) y deja la sesión iniciada con los tokens que entrega la API
  async function registrar(datos) {
    const respuesta = await api('/auth/registro/', { method: 'POST', body: datos, autenticar: false })
    tokens.guardar(respuesta)
    setUsuario(respuesta.usuario)
    return respuesta.usuario
  }

  const valor = {
    usuario,
    cargando,
    esEncargado: usuario?.rol === 'encargado',
    // El encargado y el barista ven los pedidos del día y avanzan su estado
    gestionaPedidos: usuario?.rol === 'encargado' || usuario?.rol === 'barista',
    iniciarSesion,
    registrar,
    cerrarSesion,
  }
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
