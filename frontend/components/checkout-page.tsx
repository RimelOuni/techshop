'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'
import { ArrowLeft, ArrowRight, Check, LockKeyhole, ShieldCheck } from 'lucide-react'
import { apiRequest, formatPrice } from '@/lib/api'
import ProductImage from '@/components/product-image'
import { useShop } from '@/components/shop-provider'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '')
type CheckoutSession = { clientSecret: string; orderId: string }
type CheckoutResponse = { clientSecret?: string; orderId: string; status?: 'paid' }

function PaymentForm({ orderId }: { orderId: string }) {
  const stripe = useStripe()
  const elements = useElements()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function pay(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!stripe || !elements) return
    setBusy(true)
    setError('')
    try {
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: { return_url: `${window.location.origin}/confirmation?commande=${encodeURIComponent(orderId)}` },
        redirect: 'if_required',
      })
      if (result.error) {
        setError(result.error.message || 'Le paiement n’a pas abouti. Vérifiez les informations de votre carte.')
        return
      }
      if (result.paymentIntent?.status === 'succeeded') {
        window.location.assign(`/confirmation?commande=${encodeURIComponent(orderId)}`)
        return
      }
      setError('Le paiement est en cours de confirmation. Consultez vos commandes dans quelques instants.')
    } catch {
      setError('Impossible de vérifier le paiement. Réessayez sans quitter cette page.')
    } finally {
      setBusy(false)
    }
  }

  return <form className="payment-form" onSubmit={pay}><p className="eyebrow">PAIEMENT SÉCURISÉ</p><h2>Vos informations de paiement</h2><p className="payment-caption">Vos données bancaires sont chiffrées et traitées directement par Stripe.</p><div className="payment-element"><PaymentElement options={{ layout: 'tabs' }} /></div>{error && <p role="alert" className="form-error">{error}</p>}<button className="primary-button full-button" disabled={!stripe || !elements || busy}>{busy ? 'Vérification du paiement…' : 'Payer ma commande'} <LockKeyhole size={16} /></button><p className="payment-caption centered"><ShieldCheck size={15} /> Paiement sécurisé · Confirmation après validation Stripe</p></form>
}

export default function CheckoutPage() {
  const { items, total, authenticated, cartLoading } = useShop()
  const [checkout, setCheckout] = useState<CheckoutSession | null>(null)
  const checkoutKey = useRef<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function preparePayment() {
    setBusy(true)
    setError('')
    try {
      checkoutKey.current ||= crypto.randomUUID()
      const result = await apiRequest<CheckoutResponse>('/orders/checkout', {
        method: 'POST',
        body: JSON.stringify({ checkoutKey: checkoutKey.current, items: items.map(({ product, quantity }) => ({ productId: product._id, quantity })) }),
      })
      if (!result.orderId) throw new Error('Le serveur n’a pas renvoyé la référence de commande.')
      if (result.status === 'paid') {
        window.location.assign(`/confirmation?commande=${encodeURIComponent(result.orderId)}`)
        return
      }
      if (!result.clientSecret) throw new Error('Le serveur n’a pas renvoyé les informations de paiement.')
      setCheckout({ clientSecret: result.clientSecret, orderId: result.orderId })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Impossible de préparer le paiement.')
    } finally {
      setBusy(false)
    }
  }

  if (!authenticated && !cartLoading) return <main className="simple-page"><div className="empty-state"><h1>Connectez-vous pour payer</h1><Link className="primary-button" href="/connexion?retour=panier">Connexion <ArrowRight size={16} /></Link></div></main>
  if (!cartLoading && items.length === 0) return <main className="simple-page"><div className="empty-state"><h1>Votre panier est vide</h1><Link className="primary-button" href="/">Voir le catalogue <ArrowRight size={16} /></Link></div></main>

  return <main className="simple-page checkout-page"><div className="simple-heading"><p className="eyebrow">DERNIÈRE ÉTAPE</p><h1>Paiement</h1><Link href="/panier" className="back-link dark"><ArrowLeft size={15} /> Retour au panier</Link></div><div className="checkout-layout"><section className="checkout-panel">{checkout ? <Elements stripe={stripePromise} options={{ clientSecret: checkout.clientSecret, appearance: { theme: 'stripe', variables: { colorPrimary: '#2458d3', borderRadius: '10px', fontFamily: 'Geist, sans-serif' } } }}><PaymentForm orderId={checkout.orderId} /></Elements> : <div className="payment-form"><p className="eyebrow">PAIEMENT SÉCURISÉ</p><h2>Prêt à finaliser ?</h2><p className="payment-caption">Le montant final sera vérifié par le serveur à partir des prix actuels et du stock disponible.</p>{error && <p role="alert" className="form-error">{error}</p>}<button className="primary-button full-button" onClick={preparePayment} disabled={busy || cartLoading}>{busy ? 'Préparation…' : 'Continuer vers le paiement'} <ArrowRight size={16} /></button><p className="payment-caption centered"><LockKeyhole size={15} /> Vos informations bancaires restent chez Stripe.</p></div>}</section><aside className="order-summary checkout-summary"><p className="eyebrow">VOTRE COMMANDE</p><h2>Récapitulatif</h2><div className="checkout-lines">{items.map(({ product, quantity }) => <div className="checkout-line" key={product._id}><div className="checkout-thumb"><ProductImage product={product} alt="" fill sizes="58px" /><b>{quantity}</b></div><span>{product.name}</span><strong>{formatPrice(product.price * quantity)}</strong></div>)}</div><div className="summary-row"><span>Sous-total</span><span>{formatPrice(total)}</span></div><div className="summary-row"><span>Livraison</span><span className="free-label">Offerte</span></div><div className="summary-total"><span>Total TTC</span><strong>{formatPrice(total)}</strong></div><div className="checkout-assurance"><Check size={15} /> Une confirmation sera envoyée après validation du paiement.</div></aside></div></main>
}
