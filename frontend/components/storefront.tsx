'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { ArrowRight, Check, Headphones, LogOut, Menu, PackageCheck, Search, ShieldCheck, ShoppingBag, UserRound, X } from 'lucide-react'
import { Product } from '@/lib/api'
import { useShop } from '@/components/shop-provider'
import ProductCard from '@/components/product-card'

const categories = ['Tout voir', 'PC', 'Tablette', 'Fourniture']
async function getProducts(url: string): Promise<Product[]> {
  const response = await fetch(url, { cache: 'no-store' })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'Impossible de charger le catalogue.')
  return Array.isArray(data) ? data : data.products || []
}

export default function Storefront() {
  const [category, setCategory] = useState('Tout voir')
  const [sort, setSort] = useState('featured')
  const [query, setQuery] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const { count, authenticated, user, setUser } = useShop()
  const { data: products, error, isLoading } = useSWR<Product[]>('/api/backend/products', getProducts, { shouldRetryOnError: false })

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
  }
  const visible = useMemo(() => {
    const filtered = (products || []).filter((product) => {
      const matchesCategory = category === 'Tout voir' || product.category === category
      const text = `${product.name} ${product.description || ''}`.toLocaleLowerCase('fr')
      return matchesCategory && text.includes(query.toLocaleLowerCase('fr'))
    })
    if (sort === 'price-low') filtered.sort((a, b) => a.price - b.price)
    if (sort === 'price-high') filtered.sort((a, b) => b.price - a.price)
    if (sort === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name, 'fr'))
    return filtered
  }, [products, category, query, sort])

  return (
    <>
      <div className="announcement"><span>La technologie qui vous accompagne.</span><span>Livraison offerte dès 100 € <ArrowRight size={14} /></span></div>
      <header className="site-header">
        <div className="header-inner">
          <Link href="/" className="brand" aria-label="TechShop, accueil"><span className="brand-mark">T</span><span>TechShop</span></Link>
          <nav className={mobileOpen ? 'main-nav open' : 'main-nav'} aria-label="Navigation principale">
            <a href="#catalogue" onClick={() => setMobileOpen(false)}>Catalogue</a>
            <a href="#promesse" onClick={() => setMobileOpen(false)}>Notre atelier</a>
            {authenticated && <Link href="/commandes" onClick={() => setMobileOpen(false)}>Mes commandes</Link>}
            {user?.role === 'admin' && <Link href="/admin" onClick={() => setMobileOpen(false)}>Administration</Link>}
          </nav>
          <div className="header-actions">
            <label className="search-box"><Search size={17} /><input aria-label="Rechercher un produit" placeholder="Rechercher" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
            {authenticated ? <><Link className="account-link" href="/commandes" aria-label="Mes commandes"><UserRound size={18} /><span>Mon compte</span></Link><button className="logout-link" onClick={signOut} aria-label="Se déconnecter"><LogOut size={17} /></button></> : <Link className="account-link" href="/connexion"><span>Connexion</span></Link>}
            <Link href="/panier" className="bag-link" aria-label={`Panier, ${count} article(s)`}><ShoppingBag size={19} /><span>Panier</span><b>{count}</b></Link>
            <button className="mobile-toggle" onClick={() => setMobileOpen(!mobileOpen)} aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}>{mobileOpen ? <X /> : <Menu />}</button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-line" /> L’INFORMATIQUE, BIEN CHOISIE</p>
            <h1>Le bon outil.<br /><span>Le bon rythme.</span></h1>
            <p className="hero-text">Des équipements soigneusement sélectionnés pour travailler, créer et vous simplifier la vie.</p>
            <a className="primary-button" href="#catalogue">Découvrir la sélection <ArrowRight size={17} /></a>
            <div className="hero-note"><span className="note-check"><Check size={13} /></span>Conseil humain · Matériel testé · Livraison suivie</div>
          </div>
          <div className="hero-image"><Image src="/atelier-hero.png" alt="Ordinateur portable, tablette et clavier sélectionnés par TechShop" fill priority sizes="(max-width: 760px) 100vw, 58vw" /><div className="hero-image-label"><span>ÉDITION 2026</span><strong>La rentrée, à votre façon.</strong></div></div>
        </section>

        <section id="promesse" className="promise-strip" aria-label="Nos engagements">
          <div><PackageCheck /><span><strong>Expédition soignée</strong><small>Suivi à chaque étape</small></span></div>
          <div><ShieldCheck /><span><strong>Paiement sécurisé</strong><small>Chiffrement Stripe</small></span></div>
          <div><Headphones /><span><strong>Une équipe à l’écoute</strong><small>Avant et après l’achat</small></span></div>
        </section>

        <section id="catalogue" className="catalog-section">
          <div className="section-heading"><div><p className="eyebrow">TROUVEZ VOTRE ESSENTIEL</p><h2>La sélection du moment</h2><p>Des choix utiles, sans détour.</p></div><a href="#catalogue" className="text-link">Tout le catalogue <ArrowRight size={16} /></a></div>
          <div className="catalog-controls"><div className="category-tabs" role="group" aria-label="Filtrer par catégorie">{categories.map((item) => <button key={item} className={category === item ? 'category-tab active' : 'category-tab'} onClick={() => setCategory(item)}>{item}</button>)}</div><label className="sort-control"><span>Trier</span><select aria-label="Trier les produits" value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">En vedette</option><option value="price-low">Prix croissant</option><option value="price-high">Prix décroissant</option><option value="name">Nom</option></select></label></div>
          {isLoading && <div className="catalog-message" role="status">Chargement de la sélection…</div>}
          {error && <div className="catalog-message error-message" role="alert"><strong>Le catalogue est momentanément indisponible.</strong><span>{error.message}</span><span>Vérifiez que l’API Express est accessible et que son URL se termine par <code>/api</code>.</span></div>}
          {!isLoading && !error && visible.length === 0 && <div className="catalog-message">{products?.length ? 'Aucun produit ne correspond à cette recherche.' : 'Aucun produit disponible pour le moment.'}</div>}
          <div className="product-grid">{visible.map((product) => <ProductCard key={product._id} product={product} onNeedLogin={(productId) => { window.location.href = `/connexion?ajouter=${encodeURIComponent(productId)}` }} />)}</div>
        </section>

        <section className="newsletter-band"><div><p className="eyebrow">UN PEU DE NOUVEAU, DE TEMPS EN TEMPS</p><h2>La tech qui mérite votre attention.</h2><p>Des conseils et nouveautés, sans bruit inutile.</p></div><Link href="/connexion" className="newsletter-link">Créer mon compte <ArrowRight size={16} /></Link></section>
      </main>

      <footer className="site-footer"><Link href="/" className="brand"><span className="brand-mark">T</span><span>TechShop</span></Link><p>Le numérique, en toute simplicité.</p><span>© TechShop</span></footer>
    </>
  )
}
