import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MAX_UNIDADES, useCarrito } from '../carrito/CarritoContext'
import ConfirmarPedido from '../components/ConfirmarPedido'
import { clp } from '../utils/formato'

export default function Carrito() {
  const { items, unidades, total, cambiarCantidad, quitar, vaciar } = useCarrito()
  const [aviso, setAviso] = useState('')

  function cambiar(id, valor) {
    setAviso(cambiarCantidad(id, Number(valor)) || '')
  }

  if (items.length === 0) {
    return (
      <section className="tarjeta">
        <h1>Carrito</h1>
        <p className="estado">Tu carrito está vacío.</p>
        <Link to="/catalogo">Ir al catálogo</Link>
      </section>
    )
  }

  return (
    <section className="tarjeta">
      <h1>Carrito</h1>
      {aviso && <p className="alerta error">{aviso}</p>}
      <table className="tabla">
        <thead>
          <tr>
            <th>Producto</th>
            <th>Precio</th>
            <th>Cantidad</th>
            <th>Subtotal</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items.map(({ producto, cantidad }) => (
            <tr key={producto.id}>
              <td>{producto.nombre}</td>
              <td>{clp(producto.precio)}</td>
              <td>
                <div className="cantidad">
                  <button className="secundario" onClick={() => cambiar(producto.id, cantidad - 1)} disabled={cantidad <= 1}>
                    −
                  </button>
                  <span>{cantidad}</span>
                  <button className="secundario" onClick={() => cambiar(producto.id, cantidad + 1)}>
                    +
                  </button>
                </div>
              </td>
              <td>{clp(producto.precio * cantidad)}</td>
              <td>
                <button className="secundario" onClick={() => quitar(producto.id)}>
                  Quitar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        <strong>
          {unidades} de {MAX_UNIDADES} unidades · Total {clp(total)}
        </strong>
      </p>
      <div className="acciones">
        <button className="secundario" onClick={vaciar}>
          Vaciar carrito
        </button>
        <Link to="/catalogo">Seguir comprando</Link>
      </div>
      <ConfirmarPedido />
    </section>
  )
}
