import { REQUISITOS } from '../utils/contrasena'

/**
 * Lista de requisitos de la contraseña.
 * - Gris mientras el campo está vacío.
 * - Al empezar a escribir: verde lo que se cumple y rojo lo que falta.
 */
export default function RequisitosContrasena({ contrasena, confirmacion }) {
  const escribio = contrasena.length > 0
  const items = [
    ...REQUISITOS.map((r) => ({ id: r.id, texto: r.texto, cumple: r.cumple(contrasena), activo: escribio })),
    {
      id: 'coinciden',
      texto: 'Las dos contraseñas coinciden',
      cumple: escribio && contrasena === confirmacion,
      activo: confirmacion.length > 0,
    },
  ]

  return (
    <ul className="requisitos" aria-live="polite">
      {items.map((item) => {
        const estado = !item.activo ? 'pendiente' : item.cumple ? 'ok' : 'falta'
        return (
          <li key={item.id} className={estado}>
            <span className="marca-requisito" aria-hidden="true">
              {estado === 'ok' ? '✓' : estado === 'falta' ? '✕' : '•'}
            </span>
            {item.texto}
            <span className="sr-only">
              {estado === 'ok' ? ' (cumple)' : estado === 'falta' ? ' (falta)' : ''}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
