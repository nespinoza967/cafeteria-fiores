/** Tarjetas grises animadas mientras cargan los datos. */
export default function Esqueleto({ cantidad = 6, alto = 190 }) {
  return (
    <div className="grilla" aria-hidden="true">
      {Array.from({ length: cantidad }, (_, i) => (
        <div key={i} className="esqueleto" style={{ height: alto }} />
      ))}
    </div>
  )
}
