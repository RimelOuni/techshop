'use client'

import Link from 'next/link'
import useSWR from 'swr'
import { useState } from 'react'
import { ArrowRight, Check, Clock3, Euro, PackageCheck, Search, ShieldCheck, ShoppingBag, Truck } from 'lucide-react'
import { apiRequest, formatPrice } from '@/lib/api'
import { useShop } from '@/components/shop-provider'
import ProductImage from '@/components/product-image'
import AdminProductsPanel from '@/components/admin-products-panel'

type AdminOrder = {
  _id: string
  createdAt: string
  status: string
  totalAmount: number
  user?: { name: string; email: string }
  items: { product?: { name: string; category: string; imageUrl?: string }; quantity: number; priceAtPurchase: number }[]
}

type AdminTab = 'orders' | 'products'

const statusLabels: Record<string, string> = {
  pending: 'En attente de paiement',
  paid: 'À expédier',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
}

const fetchOrders = (url: string) => apiRequest<AdminOrder[]>(url.replace('/api/backend/', ''))

export default function AdminPage() {
  const { user, authenticated, sessionLoading } = useShop()
  const [activeTab, setActiveTab] = useState<AdminTab>('orders')
  const [updatingId, setUpdatingId] = useState('')
  const [actionError, setActionError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const { data: orders, error, isLoading, mutate } = useSWR<AdminOrder[]>(
    user?.role === 'admin' ? '/api/backend/admin/orders' : null,
    fetchOrders,
    { shouldRetryOnError: false },
  )

  const allOrders = orders || []
  const revenue = allOrders
    .filter((order) => ['paid', 'shipped', 'delivered'].includes(order.status))
    .reduce((sum, order) => sum + order.totalAmount, 0)
  const filteredOrders = allOrders.filter((order) => {
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    const needle = searchTerm.trim().toLocaleLowerCase('fr')
    const matchesSearch = !needle || [order._id, order.user?.name, order.user?.email]
      .some((value) => value?.toLocaleLowerCase('fr').includes(needle))
    return matchesStatus && matchesSearch
  })

  async function updateStatus(orderId: string, status: 'shipped' | 'delivered') {
    setUpdatingId(orderId)
    setActionError('')
    try {
      await apiRequest(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      await mutate()
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'La commande n’a pas pu être mise à jour.')
    } finally {
      setUpdatingId('')
    }
  }

  if (sessionLoading) return <main className="simple-page"><p className="catalog-message">Vérification de votre accès…</p></main>

  if (!authenticated || user?.role !== 'admin') {
    return <main className="simple-page"><div className="empty-state"><ShieldCheck size={30} /><h1>Accès réservé à l’administration</h1><p>Connectez-vous avec un compte administrateur pour gérer les commandes et les produits.</p><Link className="primary-button" href="/connexion">Se connecter <ArrowRight size={16} /></Link></div></main>
  }

  return (
    <main className="simple-page admin-page">
      <header className="admin-heading">
        <div className="simple-heading">
          <p className="eyebrow">TECHSHOP <span aria-hidden="true">/</span> ADMINISTRATION</p>
          <h1>Bonjour{user.name ? `, ${user.name.split(' ')[0]}` : ' et bienvenue'}.</h1>
          <p className="muted-copy">Votre espace de pilotage des commandes et du catalogue.</p>
        </div>
        <div className="admin-heading-actions">
          <div className="admin-identity"><ShieldCheck size={16} /><span><strong>Accès administrateur</strong><small>{user.email}</small></span></div>
          <Link className="admin-store-link" href="/"><span>Voir la boutique</span><ArrowRight size={15} /></Link>
        </div>
      </header>

      <div className="admin-tabs" role="tablist" aria-label="Sections de l’administration">
        <button id="admin-orders-tab" role="tab" aria-selected={activeTab === 'orders'} aria-controls="admin-orders-panel" className={activeTab === 'orders' ? 'active' : ''} onClick={() => setActiveTab('orders')}>Commandes</button>
        <button id="admin-products-tab" role="tab" aria-selected={activeTab === 'products'} aria-controls="admin-products-panel" className={activeTab === 'products' ? 'active' : ''} onClick={() => setActiveTab('products')}>Produits</button>
      </div>

      {activeTab === 'orders' ? <section id="admin-orders-panel" role="tabpanel" aria-labelledby="admin-orders-tab" tabIndex={0}>
        <section className="admin-overview" aria-label="Indicateurs de l’activité">
          <article className="admin-stat"><span className="admin-overview-icon"><ShoppingBag size={18} /></span><div><strong>{allOrders.length}</strong><small>Commandes au total</small></div></article>
          <article className="admin-stat"><span className="admin-overview-icon"><Clock3 size={18} /></span><div><strong>{allOrders.filter((order) => order.status === 'pending').length}</strong><small>En attente</small></div></article>
          <article className="admin-stat"><span className="admin-overview-icon"><PackageCheck size={18} /></span><div><strong>{allOrders.filter((order) => order.status === 'paid').length}</strong><small>À expédier</small></div></article>
          <article className="admin-stat"><span className="admin-overview-icon"><Truck size={18} /></span><div><strong>{allOrders.filter((order) => order.status === 'shipped').length}</strong><small>En livraison</small></div></article>
          <article className="admin-stat admin-revenue"><span className="admin-overview-icon"><Euro size={18} /></span><div><strong>{formatPrice(revenue)}</strong><small>Chiffre d’affaires encaissé</small></div></article>
        </section>

        <section className="admin-toolbar" aria-label="Rechercher et filtrer les commandes">
          <label className="admin-search"><Search size={17} /><span className="sr-only">Rechercher une commande ou un client</span><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="N° de commande, nom ou e-mail" /></label>
          <label className="admin-filter"><span>Statut</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">Tous les statuts</option><option value="pending">En attente</option><option value="paid">À expédier</option><option value="shipped">En livraison</option><option value="delivered">Livrées</option><option value="cancelled">Annulées</option></select></label>
          <span className="admin-result-count">{filteredOrders.length} commande{filteredOrders.length === 1 ? '' : 's'}</span>
        </section>

        {actionError && <p className="form-error" role="alert">{actionError}</p>}
        {error && <p className="form-error" role="alert">{error.message}</p>}
        {isLoading && <p className="catalog-message" role="status">Chargement des commandes…</p>}
        {!isLoading && !error && allOrders.length === 0 && <div className="empty-state"><PackageCheck size={28} /><h2>Aucune commande pour le moment</h2><p>Les commandes payées apparaîtront ici.</p></div>}
        {!isLoading && !error && allOrders.length > 0 && filteredOrders.length === 0 && <div className="empty-state"><Search size={28} /><h2>Aucun résultat</h2><p>Modifiez votre recherche ou le statut sélectionné.</p></div>}

        <section className="admin-order-list" aria-label="Liste des commandes">
          {filteredOrders.map((order) => {
            const nextStatus = order.status === 'paid' ? 'shipped' : order.status === 'shipped' ? 'delivered' : null
            return (
              <article className="admin-order" key={order._id}>
                <header className="admin-order-header">
                  <div><p className="product-eyebrow">COMMANDE · {order._id.slice(-7).toUpperCase()}</p><h2>{order.user?.name || 'Client'}</h2><p>{order.user?.email || 'Adresse indisponible'}</p></div>
                  <div className="admin-order-meta"><span className={`order-status ${order.status}`}>{statusLabels[order.status] || order.status}</span><time dateTime={order.createdAt}>{new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(order.createdAt))}</time></div>
                </header>
                <div className="admin-order-items">
                  {order.items.map((item, index) => <div className="admin-order-item" key={`${order._id}-${index}`}>
                    {item.product ? <ProductImage product={item.product} alt="" width={48} height={48} sizes="48px" /> : <div className="admin-order-thumb" aria-hidden="true" />}
                    <span>{item.quantity} × {item.product?.name || 'Produit indisponible'}</span>
                    <strong>{formatPrice(item.priceAtPurchase * item.quantity)}</strong>
                  </div>)}
                </div>
                <footer className="admin-order-footer"><div><span>Total</span><strong>{formatPrice(order.totalAmount)}</strong></div>{nextStatus ? <button className="admin-action-button" onClick={() => updateStatus(order._id, nextStatus)} disabled={updatingId === order._id}>{updatingId === order._id ? 'Mise à jour…' : <>{nextStatus === 'shipped' ? <Truck size={15} /> : <Check size={15} />}{nextStatus === 'shipped' ? 'Marquer expédiée' : 'Marquer livrée'}</>}</button> : <span className="admin-final-status">{order.status === 'delivered' ? 'Commande terminée' : order.status === 'cancelled' ? 'Paiement annulé' : 'En attente du paiement'}</span>}</footer>
              </article>
            )
          })}
        </section>
      </section> : <section id="admin-products-panel" role="tabpanel" aria-labelledby="admin-products-tab" tabIndex={0}><AdminProductsPanel /></section>}
    </main>
  )
}
