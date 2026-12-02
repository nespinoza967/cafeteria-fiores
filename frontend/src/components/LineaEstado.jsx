const PASOS = [
  { valor: 'PENDIENTE', texto: 'Recibido' },
  { valor: 'EN_PREPARACION', texto: 'Preparando' },
  { valor: 'LISTO', texto: 'Listo' },
  { valor: 'ENTREGADO', texto: 'Entregado' },
]

/** Barra de progreso del pedido: Recibido → Preparando → Listo → Entregado. */
export default function LineaEstado({ estado }) {
  if (estado === 'CANCELADO') return null
  // Entregado es el final: todos los pasos quedan completados
  const actual = estado === 'ENTREGADO' ? PASOS.length : PASOS.findIndex((p) => p.valor === estado)
  return (
    <ol className="linea-estado" aria-label="Avance del pedido">
      {PASOS.map((paso, i) => (
        <li key={paso.valor} className={i < actual ? 'hecho' : i === actual ? 'actual' : ''}>
          <span className="punto">{i < actual ? '✓' : i + 1}</span>
          <span className="texto">{paso.texto}</span>
        </li>
      ))}
    </ol>
  )
}
