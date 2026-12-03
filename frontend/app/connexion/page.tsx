import { Suspense } from 'react'
import LoginPage from '@/components/login-page'
export default function Page() { return <Suspense fallback={<main className="auth-layout"><div className="auth-form-wrap">Chargement…</div></main>}><LoginPage /></Suspense> }
