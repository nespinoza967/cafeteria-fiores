// Ícono y color decorativo para cada producto (solo presentación, no viene de la API)

const POR_PALABRA = [
  ['capuchino', '☕'],
  ['café helado', '🧋'],
  ['café', '☕'],
  ['té helado', '🧊'],
  ['té', '🍵'],
  ['chocolate', '🍫'],
  ['brownie', '🍫'],
  ['jugo', '🍊'],
  ['agua', '💧'],
  ['lata', '🥤'],
  ['barros', '🥩'],
  ['wrap', '🌯'],
  ['vegetariano', '🥗'],
  ['sándwich', '🥪'],
  ['queque', '🍰'],
  ['kuchen', '🥧'],
  ['galleta', '🍪'],
  ['papas', '🍟'],
  ['cereal', '🌾'],
  ['frutos', '🥜'],
  ['maní', '🥜'],
  ['empanada', '🥟'],
]

const POR_CATEGORIA = [
  ['caliente', '☕'],
  ['fría', '🧃'],
  ['sándwich', '🥪'],
  ['pastel', '🧁'],
  ['snack', '🥨'],
]

// Tonos pastel que rotan según la categoría (menta, durazno, lavanda, cielo, mantequilla, rosa)
const TONOS = ['#dff3e6', '#fde6d6', '#ebe4f7', '#dcedf8', '#fdf3cf', '#fbe1e8']

function buscar(lista, texto) {
  const t = (texto || '').toLowerCase()
  return lista.find(([palabra]) => t.includes(palabra))?.[1]
}

export function emojiProducto(producto) {
  return buscar(POR_PALABRA, producto.nombre) || buscar(POR_CATEGORIA, producto.categoria_nombre) || '🍽️'
}

export function emojiCategoria(nombre) {
  return buscar(POR_CATEGORIA, nombre) || '🍽️'
}

export function tonoCategoria(idCategoria) {
  return TONOS[(Number(idCategoria) || 0) % TONOS.length]
}

/** Iniciales para el avatar del menú: "Camila Rojas" → "CR". */
export function iniciales(usuario) {
  const nombre = [usuario?.first_name, usuario?.last_name].filter(Boolean).join(' ') || usuario?.username || '?'
  return nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}
