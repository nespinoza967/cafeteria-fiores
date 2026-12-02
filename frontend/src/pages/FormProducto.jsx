import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api/cliente'
import { listarTodo } from '../api/catalogo'
import ErroresCampo from '../components/ErroresCampo'

const VACIO = { codigo: '', nombre: '', categoria: '', precio: '', stock: '', disponible: true }

/** Crear (/encargado/productos/nuevo) o editar (/encargado/productos/:id/editar) un producto. */
export default function FormProducto() {
  const { id } = useParams()
  const editando = Boolean(id)
  const navegar = useNavigate()
  const [producto, setProducto] = useState(VACIO)
  const [categorias, setCategorias] = useState([])
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [errores, setErrores] = useState(null)
  const [errorCarga, setErrorCarga] = useState('')

  useEffect(() => {
    const pedidos = [listarTodo('/categorias/'), editando ? api(`/productos/${id}/`) : Promise.resolve(null)]
    Promise.all(pedidos)
      .then(([cats, actual]) => {
        setCategorias(cats)
        if (actual) {
          const { codigo, nombre, categoria, precio, stock, disponible } = actual
          setProducto({ codigo, nombre, categoria, precio, stock, disponible })
        }
      })
      .catch((e) => setErrorCarga(e.status === 404 ? 'El producto no existe.' : e.message))
      .finally(() => setCargando(false))
  }, [id, editando])

  function cambiar(campo, valor) {
    setProducto((actual) => ({ ...actual, [campo]: valor }))
  }

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setErrores(null)
    // Se envían los valores tal cual: las validaciones (CAF-000, precio, stock) las hace la API
    const cuerpo = {
      ...producto,
      categoria: producto.categoria === '' ? null : Number(producto.categoria),
      precio: producto.precio === '' ? null : Number(producto.precio),
      stock: producto.stock === '' ? null : Number(producto.stock),
    }
    try {
      const guardado = await api(editando ? `/productos/${id}/` : '/productos/', {
        method: editando ? 'PUT' : 'POST',
        body: cuerpo,
      })
      navegar('/encargado/productos', {
        state: { aviso: `Producto ${guardado.codigo} ${editando ? 'actualizado' : 'creado'} correctamente.` },
      })
    } catch (err) {
      setErrores(err.datos && Object.keys(err.datos).length ? err.datos : { detail: err.message })
    } finally {
      setGuardando(false)
    }
  }

  if (cargando) return <p className="estado">Cargando…</p>
  if (errorCarga) {
    return (
      <div className="tarjeta">
        <p className="alerta error">{errorCarga}</p>
        <Link to="/encargado/productos">Volver a productos</Link>
      </div>
    )
  }

  return (
    // noValidate: los errores que se muestran son los que devuelve la API
    <form className="tarjeta formulario" onSubmit={guardar} noValidate>
      <h1>{editando ? 'Editar producto' : 'Nuevo producto'}</h1>

      <label>
        Código (formato CAF-000)
        <input value={producto.codigo} onChange={(e) => cambiar('codigo', e.target.value)} placeholder="CAF-023" />
        <ErroresCampo errores={errores} campo="codigo" />
      </label>

      <label>
        Nombre
        <input value={producto.nombre} onChange={(e) => cambiar('nombre', e.target.value)} />
        <ErroresCampo errores={errores} campo="nombre" />
      </label>

      <label>
        Categoría
        <select value={producto.categoria} onChange={(e) => cambiar('categoria', e.target.value)}>
          <option value="">Selecciona una categoría</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
              {c.activa ? '' : ' (inactiva)'}
            </option>
          ))}
        </select>
        <ErroresCampo errores={errores} campo="categoria" />
      </label>

      <div className="fila-campos">
        <label>
          Precio ($100 a $20.000)
          <input type="number" value={producto.precio} onChange={(e) => cambiar('precio', e.target.value)} />
          <ErroresCampo errores={errores} campo="precio" />
        </label>
        <label>
          Stock
          <input type="number" value={producto.stock} onChange={(e) => cambiar('stock', e.target.value)} />
          <ErroresCampo errores={errores} campo="stock" />
        </label>
      </div>

      <label className="check">
        <input type="checkbox" checked={producto.disponible} onChange={(e) => cambiar('disponible', e.target.checked)} />
        Disponible para la venta
      </label>
      <ErroresCampo errores={errores} campo="disponible" />

      {(errores?.detail || errores?.non_field_errors) && (
        <p className="alerta error">{errores.detail || errores.non_field_errors}</p>
      )}

      <div className="acciones">
        <Link to="/encargado/productos">Cancelar</Link>
        <button disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  )
}
