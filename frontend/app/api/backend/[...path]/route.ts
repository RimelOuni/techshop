import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'

const COOKIE_NAME = 'atelier_session'

type RouteContext = { params: Promise<{ path: string[] }> }

async function proxy(request: NextRequest, context: RouteContext) {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '')
  if (!base) {
    return NextResponse.json({ message: 'L’URL de l’API boutique n’est pas configurée.' }, { status: 503 })
  }
  let baseUrl: URL
  try {
    baseUrl = new URL(base)
  } catch {
    return NextResponse.json({ message: 'NEXT_PUBLIC_API_URL doit être une URL complète de l’API Express, terminée par /api.' }, { status: 503 })
  }
  if (!['http:', 'https:'].includes(baseUrl.protocol) || !baseUrl.pathname.replace(/\/+$/, '').endsWith('/api')) {
    return NextResponse.json({ message: 'NEXT_PUBLIC_API_URL doit être une URL complète de l’API Express, terminée par /api.' }, { status: 503 })
  }

  const { path } = await context.params
  const target = `${base}/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  const headers = new Headers()
  const contentType = request.headers.get('content-type')
  if (contentType) headers.set('content-type', contentType)
  if (token) headers.set('authorization', `Bearer ${token}`)

  let body: string | undefined
  if (!['GET', 'HEAD'].includes(request.method)) body = await request.text()

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body,
      cache: 'no-store',
    })
    const responseBody = await upstream.arrayBuffer()
    return new NextResponse(responseBody, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') || 'application/json',
        'cache-control': 'no-store',
      },
    })
  } catch {
    return NextResponse.json(
      { message: 'Impossible de joindre le serveur boutique. Vérifiez que l’API est accessible.' },
      { status: 502 },
    )
  }
}

export const GET = proxy
export const POST = proxy
export const PUT = proxy
export const PATCH = proxy
export const DELETE = proxy
