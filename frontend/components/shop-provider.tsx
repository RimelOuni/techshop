'use client'

import { createContext, ReactNode, useContext, useMemo } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import { apiRequest, Cart, CartItem, User } from '@/lib/api'

type Session = { authenticated: boolean; user?: User }
type ShopContextValue = {
  user: User | null
  authenticated: boolean
  sessionLoading: boolean
  items: CartItem[]
  cartLoading: boolean
  count: number
  total: number
  error: string
  add: (productId: string, quantity?: number) => Promise<void>
  setQuantity: (productId: string, quantity: number) => Promise<void>
  remove: (productId: string) => Promise<void>
  reload: () => Promise<void>
  setUser: (user: User | null) => void
}

const ShopContext = createContext<ShopContextValue | null>(null)
const loadJson = async <T,>(url: string): Promise<T> => {
  const response = await fetch(url, { cache: 'no-store' })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'Chargement impossible.')
  return data as T
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const { data: session, error: sessionError, isLoading: sessionLoading, mutate: refreshSession } =
    useSWR<Session>('/api/session', loadJson, { shouldRetryOnError: false })
  const authenticated = Boolean(session?.authenticated)
  const { data: cart, error: cartError, isLoading: cartLoading, mutate: refreshCart } = useSWR<Cart>(
    authenticated ? '/api/backend/cart' : null,
    loadJson,
    { shouldRetryOnError: false },
  )
  const { mutate } = useSWRConfig()
  const items = cart?.items?.filter((item) => item.product) ?? []
  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const total = items.reduce((sum, item) => sum + item.quantity * item.product.price, 0)

  const value = useMemo<ShopContextValue>(() => ({
    user: session?.user ?? (authenticated ? { name: 'Mon compte', email: '' } : null),
    authenticated,
    sessionLoading,
    items,
    cartLoading,
    count,
    total,
    error: sessionError?.message || cartError?.message || '',
    add: async (productId, quantity = 1) => {
      await apiRequest('/cart', { method: 'POST', body: JSON.stringify({ productId, quantity }) })
      await refreshCart()
    },
    setQuantity: async (productId, quantity) => {
      if (quantity < 1) return
      await apiRequest(`/cart/${encodeURIComponent(productId)}`, { method: 'PUT', body: JSON.stringify({ quantity }) })
      await refreshCart()
    },
    remove: async (productId) => {
      await apiRequest(`/cart/${encodeURIComponent(productId)}`, { method: 'DELETE' })
      await refreshCart()
    },
    reload: async () => {
      await refreshSession()
      await refreshCart()
      await mutate('/api/backend/products')
    },
    setUser: (user) => {
      void mutate('/api/session', { authenticated: Boolean(user), user }, { revalidate: false })
    },
  }), [session, authenticated, sessionLoading, items, cartLoading, count, total, sessionError, cartError, refreshCart, refreshSession, mutate])

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>
}

export function useShop() {
  const value = useContext(ShopContext)
  if (!value) throw new Error('useShop doit être utilisé dans ShopProvider')
  return value
}
