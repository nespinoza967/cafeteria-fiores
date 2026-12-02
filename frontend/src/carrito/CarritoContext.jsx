import { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'

export const MAX_UNIDADES = 10

const CarritoContext = createContext(null)

// El carrito se guarda por usuario en el navegador. Las reglas reales (stock,
// máximo de 10 unidades) las vuelve a validar la API al confirmar el pedido.
function leer(clave) {
  if (!clave) return []
  try {
    return JSON.parse(localStorage.getItem(clave)) || []
  } catch {
    return []
  }
}

export function CarritoProvider({ children }) {
  const { usuario } = useAuth()
  const clave = usuario ? `fiores_carrito_${usuario.id}` : null
  // key={clave}: al cambiar de usuario se crea un carrito nuevo leído de su propia clave
  return (
    <CarritoDeUsuario key={clave || 'sin-sesion'} clave={clave}>
      {children}
    </CarritoDeUsuario>
  )
}

function CarritoDeUsuario({ clave, children }) {
  // [{ producto: {id, codigo, nombre, precio, stock}, cantidad }]
  const [items, setItems] = useState(() => leer(clave))

  useEffect(() => {
    if (clave) localStorage.setItem(clave, JSON.stringify(items))
  }, [clave, items])

  const unidades = items.reduce((suma, item) => suma + item.cantidad, 0)
  const total = items.reduce((suma, item) => suma + item.cantidad * item.producto.precio, 0)
  const cantidadDe = (id) => items.find((i) => i.producto.id === id)?.cantidad || 0

  /** Agrega 1 unidad; devuelve un mensaje de error si no se puede. */
  function agregar(producto) {
    if (producto.stock <= 0) return 'Producto agotado.'
    if (unidades >= MAX_UNIDADES) return `El pedido no puede tener más de ${MAX_UNIDADES} unidades.`
    const enCarrito = cantidadDe(producto.id)
    if (enCarrito >= producto.stock) return `Solo quedan ${producto.stock} unidades de ${producto.nombre}.`
    setItems((actual) =>
      enCarrito
        ? actual.map((i) => (i.producto.id === producto.id ? { ...i, cantidad: i.cantidad + 1 } : i))
        : [...actual, { producto, cantidad: 1 }],
    )
    return null
  }

  /** Cambia la cantidad respetando stock y máximo; devuelve un mensaje si se tuvo que ajustar. */
  function cambiarCantidad(id, cantidad) {
    const item = items.find((i) => i.producto.id === id)
    if (!item) return null
    const maximo = Math.min(item.producto.stock, MAX_UNIDADES - (unidades - item.cantidad))
    const nueva = Math.max(1, Math.min(cantidad, maximo))
    setItems((actual) => actual.map((i) => (i.producto.id === id ? { ...i, cantidad: nueva } : i)))
    if (cantidad > item.producto.stock) return `Solo quedan ${item.producto.stock} unidades de ${item.producto.nombre}.`
    if (cantidad > nueva) return `El pedido no puede tener más de ${MAX_UNIDADES} unidades.`
    return null
  }

  const quitar = (id) => setItems((actual) => actual.filter((i) => i.producto.id !== id))
  const vaciar = () => setItems([])

  const valor = { items, unidades, total, cantidadDe, agregar, cambiarCantidad, quitar, vaciar }
  return <CarritoContext.Provider value={valor}>{children}</CarritoContext.Provider>
}

export function useCarrito() {
  return useContext(CarritoContext)
}
