import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/cliente'
import { query } from '../api/catalogo'
import Esqueleto from '../components/Esqueleto'
import EstadoPedido from '../components/EstadoPedido'
import LineaEstado from '../components/LineaEstado'
import Paginacion from '../components/Paginacion'
import { clp } from '../utils/formato'

const ESTADOS = [
  { valor: '', texto: 'Todos' },
  { valor: 'PENDIENTE', texto: 'Pendiente' },
  { valor: 'EN_PREPARACION', texto: 'En preparación' },
  { valor: 'LISTO', texto: 'Listo' },
  { valor: 'ENTREGADO', texto: 'Entregado' },
  { valor: 'CANCELADO', texto: 'Cancelado' },
]
const NOMBRE_ESTADO = Object.fromEntries(ESTADOS.map((e) => [e.valor, e.texto]))

export default function PedidosDia() {
  const [estado, setEstado] = useState('PENDIENTE')
  const [pagina, setPagina] = useState(1)
  const [datos, setDatos] = useState({ count: 0, results: [] })
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState(null)
  const [avanzando, setAvanzando] = useState(null)

  // La API ya entrega solo los pedidos de hoy al encargado y al barista
  const cargar = useCallback(
    ({ silencioso = false } = {}) => {
      if (!silencioso) setCargando(true)
      setError('')
      return api(`/pedidos/${query({ estado, page: pagina })}`)
        .then(setDatos)
        .catch((e) => setError(e.message))
        .finally(() => setCargando(false))
    },
    [estado, pagina],
  )

  useEffect(() => {
    cargar()
    // Revisa si llegaron pedidos nuevos cada 30 segundos
    const intervalo = setInterval(() => cargar({ silencioso: true }), 30000)
    return () => clearInterval(intervalo)
  }, [cargar])

  async function avanzar(pedido) {
    setAvanzando(pedido.id)
    setAviso(null)
    try {
      const actualizado = await api(`/pedidos/${pedido.id}/avanzar/`, { method: 'POST' })
      setAviso({ tipo: 'exito', texto: `Pedido #${pedido.id} pasó a ${actualizado.estado_display}.` })
      await cargar({ silencioso: true })
    } catch (e) {
      setAviso({ tipo: 'error', texto: e.message })
    } finally {
      setAvanzando(null)
    }
  }

  return (
    <section>
      <div className="encabezado">
        <div>
          <h1>Pedidos del día</h1>
          <p>
            {new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })} · se
            actualiza cada 30 segundos
          </p>
        </div>
      </div>
      <div className="pestanas" role="tablist">
        {ESTADOS.map((e) => (
          <button
            key={e.valor}
            role="tab"
            aria-selected={estado === e.valor}
            className={estado === e.valor ? 'activa' : ''}
            onClick={() => {
              setEstado(e.valor)
              setPagina(1)
              setAviso(null)
            }}
          >
            {e.texto}
          </button>
        ))}
      </div>

      {aviso && <p className={`alerta ${aviso.tipo}`}>{aviso.texto}</p>}
      {error && <p className="alerta error">{error}</p>}
      {cargando && <Esqueleto cantidad={2} alto={220} />}
      {!cargando && !error && datos.results.length === 0 && (
        <div className="tarjeta vacio-estado">
          <span className="grande">☕</span>
          No hay pedidos {estado ? `en estado ${NOMBRE_ESTADO[estado]}` : ''} hoy.
        </div>
      )}

      <div className="lista-pedidos" hidden={cargando}>
        {datos.results.map((p) => (
          <article key={p.id} className="tarjeta pedido">
            <div className="pedido-cabecera">
              <div>
                <h3>
                  Pedido #{p.id} · Retiro {p.hora_retiro.slice(0, 5)}
                </h3>
                <div className="pedido-meta">
                  <span>
                    👤 {[p.cliente.first_name, p.cliente.last_name].filter(Boolean).join(' ') || p.cliente.username} (
                    {p.cliente.username})
                  </span>
                </div>
              </div>
              <EstadoPedido pedido={p} />
            </div>
            <LineaEstado estado={p.estado} />
            <ul className="detalle">
              {p.detalles.map((d) => (
                <li key={d.id}>
                  <span>
                    {d.cantidad} × {d.producto_nombre}
                  </span>
                  <span>{clp(d.subtotal)}</span>
                </li>
              ))}
            </ul>
            {p.observacion && <p className="alerta aviso">Observación: {p.observacion}</p>}
            <footer className="acciones">
              <strong>Total {clp(p.total)}</strong>
              {p.siguiente_estado && (
                <button onClick={() => avanzar(p)} disabled={avanzando === p.id}>
                  {avanzando === p.id ? 'Actualizando…' : `Pasar a ${NOMBRE_ESTADO[p.siguiente_estado]} →`}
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
