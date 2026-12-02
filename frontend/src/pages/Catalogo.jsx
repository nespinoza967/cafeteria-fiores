import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { api } from '../api/cliente'
import { useAuth } from '../auth/AuthContext'
import { listarTodo, query } from '../api/catalogo'
import { useCarrito } from '../carrito/CarritoContext'
import Esqueleto from '../components/Esqueleto'
import Paginacion from '../components/Paginacion'
import { emojiCategoria, emojiProducto, tonoCategoria } from '../utils/emoji'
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
  const ubicacion = useLocation()
  const { usuario } = useAuth()
  // Recién registrado: mensaje de bienvenida
  const [aviso, setAviso] = useState(
    ubicacion.state?.bienvenida
      ? { tipo: 'exito', texto: `¡Bienvenido/a, ${usuario?.first_name || ''}! Tu cuenta quedó creada.` }
      : null,
  ) // { tipo: 'exito' | 'error', texto }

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

  function elegirCategoria(id) {
    setCategoria(id)
    setPagina(1)
  }

  function agregar(producto) {
    const problema = carrito.agregar(producto)
    setAviso(problema ? { tipo: 'error', texto: problema } : { tipo: 'exito', texto: `${producto.nombre} agregado al carrito.` })
  }

  return (
    <section>
      <div className="portada">
        <div>
          <h1>¿Qué se te antoja hoy?</h1>
          <p>Elige tus productos y retíralos listos a la hora que quieras.</p>
        </div>
        <span className="portada-emoji" aria-hidden="true">
          🥐
        </span>
      </div>

      <div className="filtros">
        <div className="buscador">
          <input
            type="search"
            placeholder="Buscar por nombre…"
            aria-label="Buscar productos por nombre"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
      </div>

      <div className="chips" role="group" aria-label="Filtrar por categoría">
        <button className={`chip ${categoria === '' ? 'activa' : ''}`} onClick={() => elegirCategoria('')}>
          Todo
        </button>
        {categorias.map((c) => (
          <button
            key={c.id}
            className={`chip ${String(categoria) === String(c.id) ? 'activa' : ''}`}
            onClick={() => elegirCategoria(c.id)}
          >
            {emojiCategoria(c.nombre)} {c.nombre}
          </button>
        ))}
      </div>

      {aviso && <p className={`alerta ${aviso.tipo}`}>{aviso.texto}</p>}
      {error && <p className="alerta error">{error}</p>}
      {cargando && <Esqueleto cantidad={8} alto={230} />}
      {!cargando && !error && datos.results.length === 0 && (
        <div className="tarjeta vacio-estado">
          <span className="grande">🔎</span>
          No hay productos que coincidan con tu búsqueda.
        </div>
      )}

      {!cargando && (
        <div className="grilla">
          {datos.results.map((p) => {
            const enCarrito = carrito.cantidadDe(p.id)
            return (
              <article key={p.id} className={`tarjeta producto ${p.agotado ? 'agotado' : ''}`}>
                <div className="producto-imagen" style={{ background: tonoCategoria(p.categoria) }} aria-hidden="true">
                  {emojiProducto(p)}
                </div>
                {p.agotado && <span className="etiqueta-agotado">Agotado</span>}
                {enCarrito > 0 && <span className="en-carrito">{enCarrito} en el carrito</span>}
                <div className="producto-cuerpo">
                  <span className="producto-categoria">{p.categoria_nombre}</span>
                  <h3>{p.nombre}</h3>
                  <div className="acciones">
                    <span className="precio">{clp(p.precio)}</span>
                    {!p.agotado && <span className={`stock ${p.stock <= 5 ? 'bajo' : ''}`}>Quedan {p.stock}</span>}
                  </div>
                  {!p.agotado && (
                    <div className="acciones">
                      <button onClick={() => agregar(p)}>+ Agregar</button>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      <Paginacion pagina={pagina} total={datos.count} onCambiar={setPagina} />
    </section>
  )
}
