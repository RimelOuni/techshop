import { apiRequest, ApiError, formatPrice } from '../lib/api'

describe('formatPrice', () => {
  test('formate un montant en euros', () => {
    expect(formatPrice(1299.5)).toMatch(/1\s?299,50\s*€/)
  })
})

describe('apiRequest', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('appelle /api/backend/ et renvoie le JSON', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [] }),
    })
    global.fetch = fetchMock as unknown as typeof fetch

    const data = await apiRequest<{ items: unknown[] }>('/cart')

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/cart',
      expect.objectContaining({ cache: 'no-store' })
    )
    expect(data).toEqual({ items: [] })
  })

  test('ajoute Content-Type quand il y a un body', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({}),
    })
    global.fetch = fetchMock as unknown as typeof fetch

    await apiRequest('/cart', { method: 'POST', body: JSON.stringify({ quantity: 1 }) })

    const options = fetchMock.mock.calls[0][1]
    expect(options.headers['Content-Type']).toBe('application/json')
  })

  test('lance une ApiError avec le message du serveur', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ message: 'Erreur serveur' }),
    }) as unknown as typeof fetch

    await expect(apiRequest('/cart')).rejects.toMatchObject({
      message: 'Erreur serveur',
      status: 500,
    })
    await expect(apiRequest('/cart')).rejects.toBeInstanceOf(ApiError)
  })
})
