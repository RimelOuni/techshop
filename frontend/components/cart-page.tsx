'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { formatPrice } from '@/lib/api'
import ProductImage from '@/components/product-image'
import { useShop } from '@/components/shop-provider'

export default function CartPage() {
  const { items, total, setQuantity, remove, cartLoading, authenticated } = useShop()
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  async function run(id: string, action: () => Promise<void>) {
    setError('')
    setBusyId(id)
    try { await action() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Mise à jour impossible.') }
    finally { setBusyId('') }
  }

  if (!authenticated && !cartLoading) return <main className="simple-page"><div className="simple-heading"><p className="eyebrow">VOTRE SÉLECTION</p><h1>Votre panier</h1></div><div className="empty-state"><ShoppingBag size={30} /><h2>Connectez-vous pour retrouver votre panier</h2><p>Votre sélection est liée à votre compte pour vous suivre sur tous vos appareils.</p><Link className="primary-button" href="/connexion?retour=panier">Me connecter <ArrowRight size={16} /></Link></div></main>

  return <main className="simple-page"><div className="simple-heading"><p className="eyebrow">VOTRE SÉLECTION</p><h1>Votre panier <span>{items.length} article{items.length !== 1 ? 's' : ''}</span></h1><Link href="/" className="back-link dark"><ArrowLeft size={15} /> Continuer mes achats</Link></div>
    {cartLoading ? <p className="catalog-message">Chargement de votre panier…</p> : items.length === 0 ? <div className="empty-state"><ShoppingBag size={30} /><h2>Votre panier attend sa première trouvaille.</h2><p>Parcourez le catalogue et ajoutez-y vos essentiels.</p><Link className="primary-button" href="/">Voir le catalogue <ArrowRight size={16} /></Link></div> : <div className="cart-layout"><section className="cart-list" aria-label="Articles du panier">
      {items.map(({ product, quantity }) => <article className="cart-item" key={product._id}><div className="cart-thumb"><ProductImage product={product} alt={product.name} fill sizes="100px" /></div><div className="cart-item-main"><p className="product-eyebrow">{product.category}</p><h2>{product.name}</h2><p>{formatPrice(product.price)} l’unité</p><button className="remove-button" onClick={() => run(product._id, () => remove(product._id))} disabled={busyId === product._id}><Trash2 size={14} /> Supprimer</button></div><div className="cart-item-side"><strong>{formatPrice(product.price * quantity)}</strong><div className="quantity-control"><button aria-label={`Retirer une unité de ${product.name}`} disabled={quantity <= 1 || busyId === product._id} onClick={() => run(product._id, () => setQuantity(product._id, quantity - 1))}><Minus size={14} /></button><span>{quantity}</span><button aria-label={`Ajouter une unité de ${product.name}`} disabled={quantity >= product.stock || busyId === product._id} onClick={() => run(product._id, () => setQuantity(product._id, quantity + 1))}><Plus size={14} /></button></div></div></article>)}
      {error && <p className="form-error" role="alert">{error}</p>}
    </section><aside className="order-summary"><p className="eyebrow">RÉCAPITULATIF</p><h2>Votre commande</h2><div className="summary-row"><span>Sous-total</span><span>{formatPrice(total)}</span></div><div className="summary-row"><span>Livraison</span><span className="free-label">Offerte</span></div><div className="summary-total"><span>Total TTC</span><strong>{formatPrice(total)}</strong></div><p className="tax-note">Taxes comprises. Livraison suivie offerte dès 100 €.</p><Link className="primary-button full-button" href="/paiement">Passer au paiement <ArrowRight size={16} /></Link><div className="checkout-assurance"><span>Stripe</span><span>Paiement chiffré</span></div></aside></div>}
  </main>
}
