import { useEffect, useState } from 'react'
import { api } from '../api/cliente'
import { listarTodo, query } from '../api/catalogo'
import { useCarrito } from '../carrito/CarritoContext'
import Paginacion from '../components/Paginacion'
import { clp } from '../utils/formato'

export default function Catalogo() {
  const carrito = useCarrito()
  const [categorias, setCategorias] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [busquedaAplicada, setBusquedaAplicada] = useState('')
  const [categoria, setCategoria] = useState('')
  const [pagina, setPagina] = useState(1)
  const [datos, setDatos] = useState({ count: 0, results: [] })
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState(null) // { tipo: 'exito' | 'error', texto }

  useEffect(() => {
    listarTodo('/categorias/')
      .then(setCategorias)
      .catch((e) => setError(e.message))
  }, [])

  // Espera 300 ms después de escribir antes de buscar
  useEffect(() => {
    const t = setTimeout(() => {
      setBusquedaAplicada(busqueda.trim())
      setPagina(1)
    }, 300)
    return () => clearTimeout(t)
  }, [busqueda])

  useEffect(() => {
    let vigente = true
    setCargando(true)
    setError('')
    api(`/productos/${query({ search: busquedaAplicada, categoria, page: pagina })}`)
      .then((d) => vigente && setDatos(d))
      .catch((e) => vigente && setError(e.message))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [busquedaAplicada, categoria, pagina])

  function agregar(producto) {
    const problema = carrito.agregar(producto)
    setAviso(problema ? { tipo: 'error', texto: problema } : { tipo: 'exito', texto: `${producto.nombre} agregado al carrito.` })
  }

  return (
    <section>
      <h1>Catálogo</h1>
      <div className="filtros">
        <input
          type="search"
          placeholder="Buscar por nombre…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <select
          value={categoria}
          onChange={(e) => {
            setCategoria(e.target.value)
            setPagina(1)
          }}
        >
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
      </div>

      {aviso && <p className={`alerta ${aviso.tipo}`}>{aviso.texto}</p>}
      {error && <p className="alerta error">{error}</p>}
      {cargando && <p className="estado">Cargando productos…</p>}
      {!cargando && !error && datos.results.length === 0 && <p className="estado">No hay productos que coincidan.</p>}

      <div className="grilla">
        {datos.results.map((p) => (
          <article key={p.id} className={`tarjeta producto ${p.agotado ? 'agotado' : ''}`}>
            <small className="estado">
              {p.codigo} · {p.categoria_nombre}
            </small>
            <h3>{p.nombre}</h3>
            <p className="precio">{clp(p.precio)}</p>
            {p.agotado ? (
              <span className="etiqueta-agotado">Agotado</span>
            ) : (
              <div className="acciones">
                <small className="estado">Stock: {p.stock}</small>
                <button onClick={() => agregar(p)}>
                  Agregar{carrito.cantidadDe(p.id) ? ` (${carrito.cantidadDe(p.id)})` : ''}
                </button>
              </div>
            )}
          </article>
        ))}
      </div>

      <Paginacion pagina={pagina} total={datos.count} onCambiar={setPagina} />
    </section>
  )
}
