/** Etiqueta de color según el estado del pedido. */
export default function EstadoPedido({ pedido }) {
  return <span className={`etiqueta estado-${pedido.estado.toLowerCase()}`}>{pedido.estado_display}</span>
}
