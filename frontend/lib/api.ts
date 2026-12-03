export type Product = {
  _id: string
  name: string
  description?: string
  price: number
  category: 'PC' | 'Tablette' | 'Fourniture' | string
  stock: number
  imageUrl?: string
  isActive?: boolean
}

export type CartItem = { product: Product; quantity: number }
export type Cart = { items: CartItem[] }
export type User = { id?: string; _id?: string; name: string; email: string; role?: 'customer' | 'admin' }

export class ApiError extends Error {
  status: number
  constructor(message: string, status = 500) {
    super(message)
    this.status = status
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/backend/${path.replace(/^\//, '')}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    cache: 'no-store',
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(data.message || 'Une erreur est survenue. Réessayez.', response.status)
  }
  return data as T
}

export const formatPrice = (value: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(value)
