import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/cliente'
import { useCarrito } from '../carrito/CarritoContext'
import { aplanarErrores } from '../utils/errores'
import { clp } from '../utils/formato'
import ErroresCampo from './ErroresCampo'

/** Hora sugerida: ahora + 20 minutos, redondeada a los 5 minutos siguientes ("HH:MM"). */
function horaSugerida() {
  const d = new Date(Date.now() + 20 * 60 * 1000)
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0)
  const hhmm = d.toTimeString().slice(0, 5)
  if (hhmm < '08:00') return '08:00'
  return hhmm > '18:00' ? '' : hhmm
}

export default function ConfirmarPedido() {
  const { items, total, vaciar } = useCarrito()
  const navegar = useNavigate()
  const [hora, setHora] = useState(horaSugerida)
  const [observacion, setObservacion] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [errores, setErrores] = useState(null)

  async function confirmar(e) {
    e.preventDefault()
    setEnviando(true)
    setErrores(null)
    try {
      // Las reglas (horario, 20 min, máximo 10, stock) las valida la API
      const pedido = await api('/pedidos/', {
        method: 'POST',
        body: {
          hora_retiro: hora,
          observacion,
          items: items.map((i) => ({ producto: i.producto.id, cantidad: i.cantidad })),
        },
      })
      vaciar()
      navegar('/mis-pedidos', {
        state: { aviso: `Pedido #${pedido.id} confirmado por ${clp(pedido.total)}. Retíralo a las ${pedido.hora_retiro.slice(0, 5)}.` },
      })
    } catch (err) {
      setErrores(err.datos && Object.keys(err.datos).length ? err.datos : { detail: err.message })
    } finally {
      setEnviando(false)
    }
  }

  const erroresGenerales = errores ? aplanarErrores({ detail: errores.detail, items: errores.items, otros: errores.non_field_errors }) : []

  return (
    <form className="confirmar" onSubmit={confirmar}>
      <h3>⏰ ¿Cuándo lo retiras?</h3>
      <label>
        Hora de retiro (08:00 a 18:00, al menos 20 minutos desde ahora)
        <input type="time" min="08:00" max="18:00" value={hora} onChange={(e) => setHora(e.target.value)} required />
        <ErroresCampo errores={errores} campo="hora_retiro" />
      </label>
      <label>
        Observación (opcional)
        <textarea
          rows="2"
          maxLength="300"
          placeholder="Ej: sin azúcar"
          value={observacion}
          onChange={(e) => setObservacion(e.target.value)}
        />
        <ErroresCampo errores={errores} campo="observacion" />
      </label>
      {erroresGenerales.length > 0 && (
        <div className="alerta error">
          <div>
            <strong>No se pudo crear el pedido:</strong>
            <ul>
              {erroresGenerales.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <button disabled={enviando || items.length === 0}>
        {enviando ? 'Confirmando…' : `Confirmar pedido por ${clp(total)}`}
      </button>
    </form>
  )
}
