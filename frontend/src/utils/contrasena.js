// Requisitos de contraseña: los mismos que valida la API (backend/fiorecore/validators.py).
// En React solo sirven para guiar a la persona mientras escribe; quien decide es la API.

export const REQUISITOS = [
  { id: 'largo', texto: 'Al menos 8 caracteres', cumple: (c) => c.length >= 8 },
  { id: 'mayuscula', texto: 'Una letra mayúscula', cumple: (c) => /[A-ZÁÉÍÓÚÑÜ]/.test(c) },
  { id: 'numero', texto: 'Un número', cumple: (c) => /\d/.test(c) },
  { id: 'especial', texto: 'Un carácter especial (! @ # $ % …)', cumple: (c) => /[^A-Za-zÁÉÍÓÚáéíóúÑñÜü0-9\s]/.test(c) },
]

export function contrasenaValida(contrasena) {
  return REQUISITOS.every((r) => r.cumple(contrasena))
}
