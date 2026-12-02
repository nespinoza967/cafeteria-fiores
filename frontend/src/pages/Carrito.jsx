import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MAX_UNIDADES, useCarrito } from '../carrito/CarritoContext'
import ConfirmarPedido from '../components/ConfirmarPedido'
import { emojiProducto, tonoCategoria } from '../utils/emoji'
import { clp } from '../utils/formato'

export default function Carrito() {
  const { items, unidades, total, cambiarCantidad, quitar, vaciar } = useCarrito()
  const [aviso, setAviso] = useState('')

  function cambiar(id, valor) {
    setAviso(cambiarCantidad(id, Number(valor)) || '')
  }

  if (items.length === 0) {
    return (
      <section className="tarjeta vacio-estado">
        <span className="grande" aria-hidden="true">
          🛒
        </span>
        <h2>Tu carrito está vacío</h2>
        <p>Agrega algo rico desde el catálogo.</p>
        <Link to="/catalogo">Ir al catálogo →</Link>
      </section>
    )
  }

  return (
    <section>
      <div className="encabezado">
        <div>
          <h1>Tu carrito</h1>
          <p>
            {unidades} {unidades === 1 ? 'unidad' : 'unidades'} de un máximo de {MAX_UNIDADES}
          </p>
        </div>
        <button className="secundario chico" onClick={vaciar}>
          🗑️ Vaciar carrito
        </button>
      </div>

      {aviso && <p className="alerta error">{aviso}</p>}

      <div className="carrito-layout">
        <div className="carrito-items">
          {items.map(({ producto, cantidad }) => (
            <article key={producto.id} className="tarjeta item-carrito">
              <div className="item-imagen" style={{ background: tonoCategoria(producto.categoria) }} aria-hidden="true">
                {emojiProducto(producto)}
              </div>
              <div className="item-info">
                <h3>{producto.nombre}</h3>
                <small>{clp(producto.precio)} c/u</small>
              </div>
              <div className="item-derecha">
                <strong>{clp(producto.precio * cantidad)}</strong>
                <div className="cantidad">
                  <button
                    aria-label={`Quitar una unidad de ${producto.nombre}`}
                    onClick={() => cambiar(producto.id, cantidad - 1)}
                    disabled={cantidad <= 1}
                  >
                    −
                  </button>
                  <span>{cantidad}</span>
                  <button
                    aria-label={`Agregar una unidad de ${producto.nombre}`}
                    onClick={() => cambiar(producto.id, cantidad + 1)}
                  >
                    +
                  </button>
                </div>
                <button className="quitar" onClick={() => quitar(producto.id)}>
                  Quitar
                </button>
              </div>
            </article>
          ))}
          <Link to="/catalogo">← Seguir comprando</Link>
        </div>

        <aside className="tarjeta resumen">
          <h2>Resumen</h2>
          <div className="barra-unidades" aria-hidden="true">
            <span style={{ width: `${(unidades / MAX_UNIDADES) * 100}%` }} />
          </div>
          <div className="resumen-fila">
            <span>Unidades</span>
            <span>
              {unidades} / {MAX_UNIDADES}
            </span>
          </div>
          <div className="resumen-total">
            <span>Total</span>
            <span>{clp(total)}</span>
          </div>
          <ConfirmarPedido />
        </aside>
      </div>
    </section>
  )
}
