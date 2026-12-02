const pesos = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })

/** 1500 → "$1.500" */
export function clp(valor) {
  return pesos.format(valor ?? 0)
}
