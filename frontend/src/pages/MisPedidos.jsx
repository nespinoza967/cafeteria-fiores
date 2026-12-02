import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { api } from '../api/cliente'
import EstadoPedido from '../components/EstadoPedido'
import Paginacion from '../components/Paginacion'
import { clp } from '../utils/formato'

function fechaCorta(iso) {
  return new Date(iso).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' })
}

export default function MisPedidos() {
  const ubicacion = useLocation()
  const [pagina, setPagina] = useState(1)
  const [datos, setDatos] = useState({ count: 0, results: [] })
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  // El aviso de "pedido confirmado" llega desde el carrito
  const [aviso, setAviso] = useState(ubicacion.state?.aviso ? { tipo: 'exito', texto: ubicacion.state.aviso } : null)
  const [cancelando, setCancelando] = useState(null)

  const cargar = useCallback(() => {
    setCargando(true)
    setError('')
    return api(`/pedidos/?page=${pagina}`)
      .then(setDatos)
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false))
  }, [pagina])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function cancelar(pedido) {
    if (!window.confirm(`¿Cancelar el pedido #${pedido.id}? Se repondrá el stock de sus productos.`)) return
    setCancelando(pedido.id)
    setAviso(null)
    try {
      await api(`/pedidos/${pedido.id}/cancelar/`, { method: 'POST' })
      setAviso({ tipo: 'exito', texto: `Pedido #${pedido.id} cancelado.` })
      await cargar()
    } catch (e) {
      setAviso({ tipo: 'error', texto: e.message })
    } finally {
      setCancelando(null)
    }
  }

  return (
    <section>
      <h1>Mis pedidos</h1>
      {aviso && <p className={`alerta ${aviso.tipo}`}>{aviso.texto}</p>}
      {error && <p className="alerta error">{error}</p>}
      {cargando && <p className="estado">Cargando pedidos…</p>}
      {!cargando && !error && datos.results.length === 0 && <p className="estado">Aún no tienes pedidos.</p>}

      <div className="lista-pedidos">
        {datos.results.map((p) => (
          <article key={p.id} className="tarjeta pedido">
            <header className="acciones">
              <h3>Pedido #{p.id}</h3>
              <EstadoPedido pedido={p} />
            </header>
            <p className="estado">
              Hecho el {fechaCorta(p.fecha)} · Retiro a las {p.hora_retiro.slice(0, 5)}
            </p>
            <ul className="detalle">
              {p.detalles.map((d) => (
                <li key={d.id}>
                  <span>
                    {d.cantidad} × {d.producto_nombre} <small className="estado">({clp(d.precio_unitario)} c/u)</small>
                  </span>
                  <span>{clp(d.subtotal)}</span>
                </li>
              ))}
            </ul>
            {p.observacion && <p className="estado">Observación: {p.observacion}</p>}
            <footer className="acciones">
              <strong>Total {clp(p.total)}</strong>
              {p.estado === 'PENDIENTE' && (
                <button className="peligro" onClick={() => cancelar(p)} disabled={cancelando === p.id}>
                  {cancelando === p.id ? 'Cancelando…' : 'Cancelar pedido'}
                </button>
              )}
            </footer>
          </article>
        ))}
      </div>

      <Paginacion pagina={pagina} total={datos.count} onCambiar={setPagina} />
    </section>
  )
}
