import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET() {
  const token = (await cookies()).get('atelier_session')?.value
  if (!token) return NextResponse.json({ authenticated: false })

  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '')
  if (!base) return NextResponse.json({ authenticated: false })

  try {
    const response = await fetch(`${base}/auth/me`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
    if (!response.ok) return NextResponse.json({ authenticated: false })
    const result = await response.json()
    if (!result.user) return NextResponse.json({ authenticated: false })
    return NextResponse.json({ authenticated: true, user: result.user }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ authenticated: false })
  }
}
