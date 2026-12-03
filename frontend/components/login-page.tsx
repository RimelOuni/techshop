'use client'

import Link from 'next/link'
import { FormEvent, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, ArrowRight, LockKeyhole, ShieldCheck } from 'lucide-react'
import { apiRequest, User } from '@/lib/api'
import { useShop } from '@/components/shop-provider'

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const router = useRouter()
  const params = useSearchParams()
  const { setUser } = useShop()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase(), password }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message || 'Vérifiez vos identifiants et réessayez.')
      setUser(result.user as User)
      const productToAdd = params.get('ajouter')
      if (productToAdd) {
        await apiRequest('/cart', { method: 'POST', body: JSON.stringify({ productId: productToAdd, quantity: 1 }) })
      }
      router.push(result.user.role === 'admin' ? '/admin' : productToAdd || params.get('retour') === 'panier' ? '/panier' : '/')
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Une erreur est survenue.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-story"><Link href="/" className="back-link"><ArrowLeft size={16} /> Retour à la boutique</Link><div className="auth-story-content"><span className="auth-monogram">T</span><p className="eyebrow">VOTRE ESPACE TECHSHOP</p><h1>La bonne tech,<br /><span>à portée de main.</span></h1><p>Connectez-vous pour retrouver vos commandes et votre panier, où que vous soyez.</p><div className="auth-benefit"><ShieldCheck size={18} /> Vos données et vos achats restent protégés.</div></div><span className="auth-footnote">ATELIER INFORMATIQUE · DEPUIS 2018</span></section>
      <section className="auth-form-wrap"><div className="auth-form-card"><p className="eyebrow">{mode === 'login' ? 'HEUREUX DE VOUS REVOIR' : 'BIENVENUE À L’ATELIER'}</p><h2>{mode === 'login' ? 'Connexion' : 'Créer un compte'}</h2><p className="auth-subtitle">{mode === 'login' ? 'Accédez à votre espace client.' : 'Quelques informations pour commencer.'}</p>
        <form onSubmit={submit} className="auth-form">
          {mode === 'register' && <label>Nom complet<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={80} placeholder="Votre nom" /></label>}
          <label>Adresse e-mail<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} placeholder="vous@exemple.fr" /></label>
          <label>Mot de passe<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={128} placeholder="8 caractères minimum" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button full-button" disabled={busy}>{busy ? 'Un instant…' : mode === 'login' ? 'Me connecter' : 'Créer mon compte'} <ArrowRight size={16} /></button>
        </form>
        <button className="mode-switch" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>{mode === 'login' ? 'Pas encore de compte ? ' : 'Déjà client ? '}<strong>{mode === 'login' ? 'Créer un compte' : 'Se connecter'}</strong></button>
        <div className="secure-note"><LockKeyhole size={15} /> Connexion sécurisée · Vos données ne sont jamais revendues</div>
      </div></section>
    </main>
  )
}
