import { NextRequest, NextResponse } from 'next/server'

const COOKIE_NAME = 'atelier_session'
type RouteContext = { params: Promise<{ action: string }> }

export async function POST(request: NextRequest, context: RouteContext) {
  const { action } = await context.params
  const secure = process.env.NODE_ENV === 'production'

  if (action === 'logout') {
    const response = NextResponse.json({ ok: true })
    response.cookies.set(COOKIE_NAME, '', {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    })
    return response
  }

  if (!['login', 'register'].includes(action)) {
    return NextResponse.json({ message: 'Action inconnue.' }, { status: 404 })
  }

  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '')
  if (!base) return NextResponse.json({ message: 'L’URL de l’API n’est pas configurée.' }, { status: 503 })

  try {
    const upstream = await fetch(`${base}/auth/${action}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(await request.json()),
      cache: 'no-store',
    })
    const result = await upstream.json().catch(() => ({}))
    if (!upstream.ok) {
      return NextResponse.json(
        { message: result.message || 'Connexion impossible.' },
        { status: upstream.status },
      )
    }
    if (typeof result.token !== 'string' || !result.user) {
      return NextResponse.json({ message: 'Réponse d’authentification invalide.' }, { status: 502 })
    }

    const response = NextResponse.json({ user: result.user })
    response.cookies.set(COOKIE_NAME, result.token, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })
    return response
  } catch {
    return NextResponse.json({ message: 'Impossible de joindre le serveur boutique.' }, { status: 502 })
  }
}
