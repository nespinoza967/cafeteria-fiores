import { api } from './cliente'

/** Recorre todas las páginas de una lista paginada (útil para selects como categorías). */
export async function listarTodo(ruta) {
  let resultados = []
  let pagina = 1
  for (;;) {
    const separador = ruta.includes('?') ? '&' : '?'
    const datos = await api(`${ruta}${separador}page=${pagina}`)
    resultados = resultados.concat(datos.results)
    if (!datos.next) return resultados
    pagina += 1
  }
}

/** Arma la query string omitiendo los filtros vacíos. */
export function query(params) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([clave, valor]) => {
    if (valor !== '' && valor !== null && valor !== undefined) qs.set(clave, valor)
  })
  const texto = qs.toString()
  return texto ? `?${texto}` : ''
}
