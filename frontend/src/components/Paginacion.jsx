export default function Paginacion({ pagina, total, porPagina = 10, onCambiar }) {
  const paginas = Math.max(1, Math.ceil(total / porPagina))
  if (paginas <= 1) return null
  return (
    <div className="paginacion">
      <button className="secundario" disabled={pagina <= 1} onClick={() => onCambiar(pagina - 1)}>
        ← Anterior
      </button>
      <span>
        Página {pagina} de {paginas}
      </span>
      <button className="secundario" disabled={pagina >= paginas} onClick={() => onCambiar(pagina + 1)}>
        Siguiente →
      </button>
    </div>
  )
}
