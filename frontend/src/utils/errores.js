/**
 * Convierte la respuesta de error de DRF en una lista de textos legibles.
 * DRF puede devolver: {"detail": "..."}, {"campo": ["..."]} o, en listas
 * anidadas, {"items": {"0": {"cantidad": ["..."]}}}.
 */
export function aplanarErrores(valor) {
  if (valor == null) return []
  if (typeof valor === 'string') return [valor]
  if (Array.isArray(valor)) return valor.flatMap(aplanarErrores)
  if (typeof valor === 'object') return Object.values(valor).flatMap(aplanarErrores)
  return [String(valor)]
}

/** Errores de un campo concreto (para mostrarlos bajo el input). */
export function erroresDe(datos, campo) {
  return aplanarErrores(datos?.[campo])
}
