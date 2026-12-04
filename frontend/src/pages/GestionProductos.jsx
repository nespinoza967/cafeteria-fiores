import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api/cliente'
import { useAuth } from '../auth/AuthContext'
import { listarTodo, query } from '../api/catalogo'
import Paginacion from '../components/Paginacion'
import { emojiProducto, tonoCategoria } from '../utils/emoji'
import { clp } from '../utils/formato'

export default function GestionProductos() {
  const ubicacion = useLocation()
  // El barista ve el mismo listado, pero sin crear, editar ni eliminar (la API también le responde 403)
  const { esEncargado: puedeModificar } = useAuth()
  const [categorias, setCategorias] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [busquedaAplicada, setBusquedaAplicada] = useState('')
  const [categoria, setCategoria] = useState('')
  const [disponible, setDisponible] = useState('')
  const [pagina, setPagina] = useState(1)
  const [datos, setDatos] = useState({ count: 0, results: [] })
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  // El aviso de "producto guardado" llega desde el formulario
  const [aviso, setAviso] = useState(ubicacion.state?.aviso ? { tipo: 'exito', texto: ubicacion.state.aviso } : null)
  const [porEliminar, setPorEliminar] = useState(null)
  const [eliminando, setEliminando] = useState(false)

  useEffect(() => {
    listarTodo('/categorias/')
      .then(setCategorias)
      .catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    const t = setTimeout(() => {
      setBusquedaAplicada(busqueda.trim())
      setPagina(1)
    }, 300)
    return () => clearTimeout(t)
  }, [busqueda])

  const cargar = useCallback(() => {
    setCargando(true)
    setError('')
    return api(`/productos/${query({ search: busquedaAplicada, categoria, disponible, page: pagina })}`)
      .then(setDatos)
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false))
  }, [busquedaAplicada, categoria, disponible, pagina])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function eliminar() {
    const producto = porEliminar
    setEliminando(true)
    try {
      await api(`/productos/${producto.id}/`, { method: 'DELETE' })
      setAviso({ tipo: 'exito', texto: `Producto ${producto.codigo} eliminado.` })
      // Si era el último de la página, vuelve a la anterior
      if (datos.results.length === 1 && pagina > 1) setPagina(pagina - 1)
      else await cargar()
    } catch (e) {
      // 409: el producto figura en pedidos; la API explica el motivo
      setAviso({ tipo: 'error', texto: e.message })
    } finally {
      setEliminando(false)
      setPorEliminar(null)
    }
  }

  return (
    <section>
      <div className="encabezado">
        <div>
          <h1>{puedeModificar ? 'Gestión de productos' : 'Catálogo de productos'}</h1>
          <p>
            {datos.count} productos en el catálogo
            {!puedeModificar && <span className="etiqueta solo-lectura">👁️ Solo lectura</span>}
          </p>
        </div>
        {puedeModificar && (
          <Link className="boton" to="/encargado/productos/nuevo">
            + Nuevo producto
          </Link>
        )}
      </div>

      <div className="filtros">
        <div className="buscador">
          <input
            type="search"
            placeholder="Buscar por nombre o código…"
            aria-label="Buscar por nombre o código"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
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
        <select
          value={disponible}
          onChange={(e) => {
            setDisponible(e.target.value)
            setPagina(1)
          }}
        >
          <option value="">Disponibles y no disponibles</option>
          <option value="true">Solo disponibles</option>
          <option value="false">Solo no disponibles</option>
        </select>
      </div>

      {aviso && <p className={`alerta ${aviso.tipo}`}>{aviso.texto}</p>}
      {error && <p className="alerta error">{error}</p>}
      {cargando && <p className="estado">Cargando productos…</p>}
      {!cargando && !error && datos.results.length === 0 && <p className="estado">No hay productos que coincidan.</p>}

      {datos.results.length > 0 && (
        <div className="tarjeta tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Disponible</th>
                {puedeModificar && <th></th>}
              </tr>
            </thead>
            <tbody>
              {datos.results.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="celda-producto">
                      <span className="mini" style={{ background: tonoCategoria(p.categoria) }} aria-hidden="true">
                        {emojiProducto(p)}
                      </span>
                      <div>
                        <strong>{p.nombre}</strong>
                        <div className="codigo">{p.codigo}</div>
                      </div>
                    </div>
                  </td>
                  <td>{p.categoria_nombre}</td>
                  <td>
                    <strong>{clp(p.precio)}</strong>
                  </td>
                  <td>{p.agotado ? <span className="etiqueta estado-cancelado">Agotado</span> : p.stock}</td>
                  <td>
                    <span className={`si-no ${p.disponible ? 'si' : 'no'}`}>{p.disponible ? '● Sí' : '○ No'}</span>
                  </td>
                  {puedeModificar && (
                    <td className="acciones-fila">
                      <Link to={`/encargado/productos/${p.id}/editar`}>✏️ Editar</Link>
                      <button className="peligro chico" onClick={() => setPorEliminar(p)}>
                        Eliminar
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Paginacion pagina={pagina} total={datos.count} onCambiar={setPagina} />

      {porEliminar && (
        <div className="fondo-modal" role="dialog" aria-modal="true" aria-labelledby="titulo-eliminar">
          <div className="tarjeta modal">
            <div className="grande" aria-hidden="true">
              🗑️
            </div>
            <h2 id="titulo-eliminar">¿Eliminar producto?</h2>
            <p>
              Vas a eliminar <strong>{porEliminar.codigo} · {porEliminar.nombre}</strong>. Esta acción no se puede
              deshacer.
            </p>
            <div className="acciones">
              <button className="secundario" onClick={() => setPorEliminar(null)} disabled={eliminando}>
                Cancelar
              </button>
              <button className="peligro" onClick={eliminar} disabled={eliminando}>
                {eliminando ? 'Eliminando…' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
