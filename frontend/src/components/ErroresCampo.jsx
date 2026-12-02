import { erroresDe } from '../utils/errores'

/** Muestra bajo un campo del formulario los errores que devolvió la API para ese campo. */
export default function ErroresCampo({ errores, campo }) {
  const lista = erroresDe(errores, campo)
  if (lista.length === 0) return null
  return (
    <ul className="errores-campo">
      {lista.map((texto) => (
        <li key={texto}>{texto}</li>
      ))}
    </ul>
  )
}
