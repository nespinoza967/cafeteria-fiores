// Cliente HTTP de la API: agrega el token JWT a cada petición y, si el token
// de acceso expiró (401), lo renueva con el de refresco y reintenta una vez.
// Si no se puede renovar, borra la sesión y avisa para volver al login.

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace(/\/$/, '')

const CLAVE_ACCESO = 'fiores_access'
const CLAVE_REFRESCO = 'fiores_refresh'

export const tokens = {
  acceso: () => localStorage.getItem(CLAVE_ACCESO),
  refresco: () => localStorage.getItem(CLAVE_REFRESCO),
  guardar({ access, refresh }) {
    if (access) localStorage.setItem(CLAVE_ACCESO, access)
    if (refresh) localStorage.setItem(CLAVE_REFRESCO, refresh)
  },
  borrar() {
    localStorage.removeItem(CLAVE_ACCESO)
    localStorage.removeItem(CLAVE_REFRESCO)
  },
}

/** Error de la API con el código HTTP y el cuerpo JSON (errores por campo, detail, etc.). */
export class ApiError extends Error {
  constructor(status, datos) {
    super(mensajeDeError(datos) || `Error ${status}`)
    this.status = status
    this.datos = datos || {}
  }
}

function mensajeDeError(datos) {
  if (!datos) return ''
  if (typeof datos === 'string') return datos
  if (datos.detail) return datos.detail
  const primero = Object.values(datos)[0]
  if (Array.isArray(primero)) return String(primero[0])
  return ''
}

// Si varias peticiones reciben 401 a la vez, comparten una sola renovación
let renovacionEnCurso = null

async function renovarToken() {
  const refresh = tokens.refresco()
  if (!refresh) return false
  if (!renovacionEnCurso) {
    renovacionEnCurso = fetch(`${API_URL}/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    })
      .then(async (r) => {
        if (!r.ok) return false
        tokens.guardar(await r.json())
        return true
      })
      .catch(() => false)
      .finally(() => {
        renovacionEnCurso = null
      })
  }
  return renovacionEnCurso
}

function sesionExpirada() {
  tokens.borrar()
  window.dispatchEvent(new Event('sesion-expirada'))
}

async function leerCuerpo(respuesta) {
  if (respuesta.status === 204) return null
  const texto = await respuesta.text()
  try {
    return texto ? JSON.parse(texto) : null
  } catch {
    return texto
  }
}

/**
 * Llama a la API. `ruta` es relativa a /api (ej. '/productos/?search=cafe').
 * Devuelve el JSON de la respuesta o lanza ApiError.
 */
export async function api(ruta, { method = 'GET', body, autenticar = true, reintento = true } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (autenticar && tokens.acceso()) headers.Authorization = `Bearer ${tokens.acceso()}`

  let respuesta
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, { detail: 'No se pudo conectar con el servidor.' })
  }

  if (respuesta.status === 401 && autenticar) {
    if (reintento && (await renovarToken())) {
      return api(ruta, { method, body, autenticar, reintento: false })
    }
    sesionExpirada()
  }

  const datos = await leerCuerpo(respuesta)
  if (!respuesta.ok) throw new ApiError(respuesta.status, datos)
  return datos
}
