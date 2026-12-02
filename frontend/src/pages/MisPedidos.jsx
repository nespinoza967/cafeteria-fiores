import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api/cliente'
import Esqueleto from '../components/Esqueleto'
import EstadoPedido from '../components/EstadoPedido'
import LineaEstado from '../components/LineaEstado'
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
  const [porCancelar, setPorCancelar] = useState(null)
  const [cancelando, setCancelando] = useState(false)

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

  async function cancelar() {
    const pedido = porCancelar
    setCancelando(true)
    setAviso(null)
    try {
      await api(`/pedidos/${pedido.id}/cancelar/`, { method: 'POST' })
      setAviso({ tipo: 'exito', texto: `Pedido #${pedido.id} cancelado. Repusimos el stock de sus productos.` })
      await cargar()
    } catch (e) {
      setAviso({ tipo: 'error', texto: e.message })
    } finally {
      setCancelando(false)
      setPorCancelar(null)
    }
  }

  return (
    <section>
      <div className="encabezado">
        <div>
          <h1>Mis pedidos</h1>
          <p>Revisa el estado de tus pedidos y cancela los que aún no se preparan.</p>
        </div>
      </div>

      {aviso && <p className={`alerta ${aviso.tipo}`}>{aviso.texto}</p>}
      {error && <p className="alerta error">{error}</p>}
      {cargando && <Esqueleto cantidad={2} alto={220} />}
      {!cargando && !error && datos.results.length === 0 && (
        <div className="tarjeta vacio-estado">
          <span className="grande">🧾</span>
          <p>Aún no tienes pedidos.</p>
          <Link to="/catalogo">Hacer mi primer pedido →</Link>
        </div>
      )}

      {!cargando && (
        <div className="lista-pedidos">
          {datos.results.map((p) => (
            <article key={p.id} className="tarjeta pedido">
              <div className="pedido-cabecera">
                <div>
                  <h3>Pedido #{p.id}</h3>
                  <div className="pedido-meta">
                    <span>📅 {fechaCorta(p.fecha)}</span>
                    <span>⏰ Retiro a las {p.hora_retiro.slice(0, 5)}</span>
                  </div>
                </div>
                <EstadoPedido pedido={p} />
              </div>
              <LineaEstado estado={p.estado} />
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
              {p.observacion && <p className="alerta aviso">Observación: {p.observacion}</p>}
              <footer className="acciones">
                <strong>Total {clp(p.total)}</strong>
                {p.estado === 'PENDIENTE' && (
                  <button className="peligro chico" onClick={() => setPorCancelar(p)}>
                    Cancelar pedido
                  </button>
                )}
              </footer>
            </article>
          ))}
        </div>
      )}

      <Paginacion pagina={pagina} total={datos.count} onCambiar={setPagina} />

      {porCancelar && (
        <div className="fondo-modal" role="dialog" aria-modal="true" aria-labelledby="titulo-cancelar">
          <div className="tarjeta modal">
            <div className="grande" aria-hidden="true">
              🧾
            </div>
            <h2 id="titulo-cancelar">¿Cancelar el pedido #{porCancelar.id}?</h2>
            <p className="estado">Se repondrá el stock de sus productos. Esta acción no se puede deshacer.</p>
            <div className="acciones">
              <button className="secundario" onClick={() => setPorCancelar(null)} disabled={cancelando}>
                No, mantener
              </button>
              <button className="peligro" onClick={cancelar} disabled={cancelando}>
                {cancelando ? 'Cancelando…' : 'Sí, cancelar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
