'use client'

import Link from 'next/link'
import useSWR from 'swr'
import { useMemo, useState } from 'react'
import { ArrowRight, ArrowUpRight, BadgeCheck, CalendarDays, PackageCheck, Search, ShoppingBag, Truck } from 'lucide-react'
import { apiRequest, formatPrice } from '@/lib/api'
import ProductImage from '@/components/product-image'
import { useShop } from '@/components/shop-provider'

type Order = {
  _id: string
  createdAt: string
  status: string
  totalAmount: number
  items: { product?: { _id: string; name: string; category: string; imageUrl?: string }; quantity: number; priceAtPurchase: number }[]
}

const labels: Record<string, string> = {
  pending: 'Paiement en attente',
  paid: 'Commande confirmée',
  shipped: 'En livraison',
  delivered: 'Livrée',
  cancelled: 'Annulée',
}
const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' })
const dateTimeFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })

function OrderProgress({ status }: { status: string }) {
  if (status === 'cancelled') return <p className="customer-order-cancelled">Cette commande a été annulée.</p>
  const stages = [
    { key: 'paid', label: 'Confirmée' },
    { key: 'shipped', label: 'Expédiée' },
    { key: 'delivered', label: 'Livrée' },
  ]
  const activeIndex = stages.findIndex((stage) => stage.key === status)
  return (
    <div className="customer-progress" aria-label={`État de la commande : ${labels[status] || status}`}>
      {stages.map((stage, index) => {
        const complete = activeIndex >= index
        const Icon = index === 0 ? BadgeCheck : index === 1 ? Truck : PackageCheck
        return <div className={`customer-progress-step${complete ? ' is-complete' : ''}`} key={stage.key}>
          <span className="customer-progress-icon"><Icon aria-hidden="true" /></span>
          <span>{stage.label}</span>
        </div>
      })}
    </div>
  )
}

export default function OrdersPage() {
  const { authenticated, sessionLoading, user } = useShop()
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const { data, error, isLoading } = useSWR<Order[]>(authenticated ? '/api/backend/orders' : null, (url: string) => apiRequest<Order[]>(url.replace('/api/backend/', '')), { shouldRetryOnError: false })
  const orders = data || []
  const activeOrders = orders.filter((order) => ['pending', 'paid', 'shipped'].includes(order.status))
  const totalSpent = orders.filter((order) => ['paid', 'shipped', 'delivered'].includes(order.status)).reduce((total, order) => total + order.totalAmount, 0)
  const visibleOrders = useMemo(() => {
    const needle = searchTerm.trim().toLocaleLowerCase('fr')
    return orders.filter((order) => {
      const matchesSearch = !needle || order._id.toLocaleLowerCase('fr').includes(needle)
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [orders, searchTerm, statusFilter])

  if (sessionLoading) return <main className="simple-page"><p className="catalog-message" role="status">Vérification de votre espace…</p></main>
  if (!authenticated) return <main className="simple-page"><section className="customer-empty"><div className="customer-empty-icon"><ShoppingBag aria-hidden="true" /></div><p className="eyebrow">VOTRE ESPACE CLIENT</p><h1>Retrouvez vos achats au même endroit.</h1><p>Connectez-vous pour consulter vos commandes et suivre leur livraison.</p><Link className="primary-button" href="/connexion">Me connecter <ArrowRight aria-hidden="true" /></Link></section></main>

  return (
    <main className="simple-page customer-dashboard">
      <header className="customer-welcome">
        <div>
          <p className="eyebrow">ESPACE CLIENT</p>
          <h1>Bonjour{user?.name ? `, ${user.name.split(' ')[0]}` : ''}.</h1>
          <p>Votre historique d’achat et le suivi de vos commandes.</p>
        </div>
        <Link href="/#catalogue" className="customer-shop-link">Continuer mes achats <ArrowUpRight aria-hidden="true" /></Link>
      </header>

      <section className="customer-metrics" aria-label="Résumé de votre activité">
        <article><span className="customer-metric-icon"><ShoppingBag aria-hidden="true" /></span><div><strong>{orders.length}</strong><span>Commandes passées</span></div></article>
        <article><span className="customer-metric-icon"><Truck aria-hidden="true" /></span><div><strong>{activeOrders.length}</strong><span>En cours</span></div></article>
        <article><span className="customer-metric-icon"><BadgeCheck aria-hidden="true" /></span><div><strong>{formatPrice(totalSpent)}</strong><span>Total des achats réglés</span></div></article>
      </section>

      <section className="customer-orders-section" aria-labelledby="customer-orders-title">
        <div className="customer-section-heading">
          <div><p className="eyebrow">VOTRE HISTORIQUE</p><h2 id="customer-orders-title">Mes commandes <span>{orders.length}</span></h2></div>
          <div className="customer-order-tools">
            <label className="customer-search"><Search aria-hidden="true" /><span className="sr-only">Rechercher par référence</span><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Référence de commande" /></label>
            <label className="sr-only" htmlFor="customer-order-status">Filtrer par statut</label>
            <select id="customer-order-status" className="customer-status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">Tous les statuts</option><option value="pending">En attente</option><option value="paid">Confirmées</option><option value="shipped">En livraison</option><option value="delivered">Livrées</option><option value="cancelled">Annulées</option>
            </select>
          </div>
        </div>

        {error && <p className="form-error" role="alert">{error.message}</p>}
        {isLoading && <p className="catalog-message" role="status">Chargement de vos commandes…</p>}
        {!isLoading && !error && orders.length === 0 && <section className="customer-empty customer-empty-inline"><div className="customer-empty-icon"><PackageCheck aria-hidden="true" /></div><h2>Votre première commande vous attend.</h2><p>Une fois vos achats confirmés, leur suivi apparaîtra ici.</p><Link className="primary-button" href="/#catalogue">Découvrir le catalogue <ArrowRight aria-hidden="true" /></Link></section>}
        {!isLoading && !error && orders.length > 0 && visibleOrders.length === 0 && <div className="customer-no-results"><Search aria-hidden="true" /><p>Aucune commande ne correspond à ces filtres.</p></div>}

        <div className="customer-order-list">
          {visibleOrders.map((order) => (
            <article className="customer-order-card" key={order._id}>
              <header className="customer-order-header">
                <div className="customer-order-reference"><span>RÉFÉRENCE</span><strong>#{order._id.slice(-8).toUpperCase()}</strong></div>
                <div className="customer-order-date"><CalendarDays aria-hidden="true" /><time dateTime={order.createdAt}>{dateFormatter.format(new Date(order.createdAt))}</time></div>
                <span className={`order-status ${order.status}`}>{labels[order.status] || order.status}</span>
              </header>
              <div className="customer-order-body">
                <div className="customer-order-products">
                  {order.items.map((item, index) => <div className="customer-order-product" key={`${order._id}-${index}`}>
                    {item.product ? <ProductImage product={item.product} alt="" width={58} height={58} sizes="58px" /> : <div className="order-thumb" aria-hidden="true">Tech</div>}
                    <div><strong>{item.product?.name || 'Produit indisponible'}</strong><span>{item.quantity} article{item.quantity > 1 ? 's' : ''}</span></div>
                    <b>{formatPrice(item.priceAtPurchase * item.quantity)}</b>
                  </div>)}
                </div>
                <aside className="customer-order-aside">
                  <div><span>Total payé</span><strong>{formatPrice(order.totalAmount)}</strong></div>
                  <OrderProgress status={order.status} />
                </aside>
              </div>
              <footer className="customer-order-footer"><span>{order.items.reduce((count, item) => count + item.quantity, 0)} article{order.items.reduce((count, item) => count + item.quantity, 0) > 1 ? 's' : ''}</span><span>{dateTimeFormatter.format(new Date(order.createdAt))}</span></footer>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
