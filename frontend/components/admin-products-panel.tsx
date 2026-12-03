'use client'

import { FormEvent, useMemo, useState } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import { Archive, Boxes, Check, Edit3, Package, Plus, RotateCcw, Search, X } from 'lucide-react'
import ProductImage from '@/components/product-image'
import { apiRequest, formatPrice, Product } from '@/lib/api'

type ProductDraft = {
  name: string
  description: string
  price: string
  category: 'PC' | 'Tablette' | 'Fourniture'
  stock: string
  imageUrl: string
}

const emptyDraft: ProductDraft = {
  name: '',
  description: '',
  price: '',
  category: 'PC',
  stock: '0',
  imageUrl: '',
}

const categories: ProductDraft['category'][] = ['PC', 'Tablette', 'Fourniture']
const fetchProducts = (url: string) => apiRequest<Product[]>(url.replace('/api/backend/', ''))

export default function AdminProductsPanel() {
  const { mutate: revalidatePublicCatalog } = useSWRConfig()
  const { data, error, isLoading, mutate } = useSWR<Product[]>('/api/backend/admin/products', fetchProducts, {
    shouldRetryOnError: false,
  })
  const products = data || []
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft)
  const [searchTerm, setSearchTerm] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('all')
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  const activeProducts = products.filter((product) => product.isActive !== false)
  const filteredProducts = useMemo(() => {
    const needle = searchTerm.trim().toLocaleLowerCase('fr')
    return products.filter((product) => {
      const matchesSearch = !needle || `${product.name} ${product.category}`.toLocaleLowerCase('fr').includes(needle)
      const matchesAvailability = availabilityFilter === 'all'
        || (availabilityFilter === 'active' ? product.isActive !== false : product.isActive === false)
      return matchesSearch && matchesAvailability
    })
  }, [products, searchTerm, availabilityFilter])

  function startCreate() {
    setEditingId('')
    setDraft(emptyDraft)
    setActionError('')
    setNotice('')
    setFormOpen(true)
  }

  function startEdit(product: Product) {
    setEditingId(product._id)
    setDraft({
      name: product.name,
      description: product.description || '',
      price: String(product.price),
      category: categories.includes(product.category as ProductDraft['category'])
        ? product.category as ProductDraft['category']
        : 'PC',
      stock: String(product.stock),
      imageUrl: product.imageUrl || '',
    })
    setActionError('')
    setNotice('')
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditingId('')
    setDraft(emptyDraft)
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setActionError('')
    setNotice('')
    try {
      const payload = {
        ...draft,
        name: draft.name.trim(),
        description: draft.description.trim(),
        price: Number(draft.price),
        stock: Number(draft.stock),
        imageUrl: draft.imageUrl.trim(),
      }
      await apiRequest<Product>(editingId ? `admin/products/${encodeURIComponent(editingId)}` : 'admin/products', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })
      await Promise.all([mutate(), revalidatePublicCatalog('/api/backend/products')])
      setNotice(editingId ? 'Produit mis à jour.' : 'Produit ajouté au catalogue.')
      closeForm()
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Le produit n’a pas pu être enregistré.')
    } finally {
      setSaving(false)
    }
  }

  async function changeAvailability(product: Product) {
    const nextAvailability = product.isActive === false
    setBusyId(product._id)
    setActionError('')
    setNotice('')
    try {
      await apiRequest<Product>(`admin/products/${encodeURIComponent(product._id)}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextAvailability }),
      })
      await Promise.all([mutate(), revalidatePublicCatalog('/api/backend/products')])
      setNotice(nextAvailability ? 'Produit remis en ligne.' : 'Produit retiré du catalogue public.')
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'La disponibilité n’a pas pu être modifiée.')
    } finally {
      setBusyId('')
    }
  }

  return (
    <section className="admin-products-panel" aria-label="Gestion du catalogue">
      <div className="admin-product-overview" aria-label="Indicateurs du catalogue">
        <article className="admin-stat"><span className="admin-overview-icon"><Boxes size={18} /></span><div><strong>{products.length}</strong><small>Références au catalogue</small></div></article>
        <article className="admin-stat"><span className="admin-overview-icon"><Check size={18} /></span><div><strong>{activeProducts.length}</strong><small>Produits en ligne</small></div></article>
        <article className="admin-stat"><span className="admin-overview-icon"><Package size={18} /></span><div><strong>{products.reduce((sum, product) => sum + product.stock, 0)}</strong><small>Unités en stock</small></div></article>
        <article className="admin-stat"><span className="admin-overview-icon"><Archive size={18} /></span><div><strong>{activeProducts.filter((product) => product.stock <= 3).length}</strong><small>Stock faible ou épuisé</small></div></article>
      </div>

      <section className="admin-product-editor" aria-labelledby="admin-product-editor-title">
        <div className="admin-product-editor-heading">
          <div><p className="product-eyebrow">CATALOGUE</p><h2 id="admin-product-editor-title">{editingId ? 'Modifier le produit' : 'Ajouter un produit'}</h2><p>Les prix et les quantités sont vérifiés côté serveur.</p></div>
          {!formOpen ? <button className="admin-action-button" type="button" onClick={startCreate}><Plus size={15} /> Nouveau produit</button> : <button className="admin-secondary-button" type="button" onClick={closeForm}><X size={15} /> Fermer</button>}
        </div>
        {formOpen && <form className="admin-product-form" onSubmit={saveProduct}>
          <label className="admin-product-field"><span>Nom du produit</span><input autoFocus maxLength={160} required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
          <label className="admin-product-field"><span>Catégorie</span><select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as ProductDraft['category'] })}>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
          <label className="admin-product-field"><span>Prix (€)</span><input type="number" min="0.01" max="1000000" step="0.01" required value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} /></label>
          <label className="admin-product-field"><span>Stock</span><input type="number" min="0" max="1000000" step="1" required value={draft.stock} onChange={(event) => setDraft({ ...draft, stock: event.target.value })} /></label>
          <label className="admin-product-field admin-product-description"><span>Description</span><textarea maxLength={2000} rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
          <label className="admin-product-field admin-product-image-url"><span>URL de l’image (facultative)</span><input type="url" maxLength={2048} placeholder="https://…" value={draft.imageUrl} onChange={(event) => setDraft({ ...draft, imageUrl: event.target.value })} /></label>
          <div className="admin-product-form-actions"><button className="admin-action-button" type="submit" disabled={saving}>{saving ? 'Enregistrement…' : <><Check size={15} /> {editingId ? 'Enregistrer les changements' : 'Ajouter au catalogue'}</>}</button><button className="admin-secondary-button" type="button" onClick={closeForm} disabled={saving}>Annuler</button></div>
        </form>}
      </section>

      {actionError && <p className="form-error" role="alert">{actionError}</p>}
      {notice && <p className="admin-product-notice" role="status">{notice}</p>}
      {error && <p className="form-error" role="alert">{error.message}</p>}

      <div className="admin-product-list-heading"><div><h2>Produits</h2><p>{filteredProducts.length} résultat{filteredProducts.length === 1 ? '' : 's'}</p></div><button className="admin-secondary-button" type="button" onClick={() => void mutate()} aria-label="Actualiser la liste"><RotateCcw size={15} /> Actualiser</button></div>
      <section className="admin-product-toolbar" aria-label="Rechercher et filtrer les produits">
        <label className="admin-search"><Search size={17} /><span className="sr-only">Rechercher un produit</span><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Nom ou catégorie" /></label>
        <label className="admin-filter"><span>Disponibilité</span><select value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value)}><option value="all">Tous</option><option value="active">En ligne</option><option value="inactive">Retirés</option></select></label>
      </section>

      {isLoading && <p className="catalog-message" role="status">Chargement des produits…</p>}
      {!isLoading && !error && filteredProducts.length === 0 && <div className="empty-state"><Package size={28} /><h2>Aucun produit trouvé</h2><p>Ajoutez un produit ou modifiez les filtres.</p></div>}
      <div className="admin-product-list">
        {filteredProducts.map((product) => (
          <article className={`admin-product-row${product.isActive === false ? ' is-inactive' : ''}`} key={product._id}>
            <ProductImage product={product} alt={product.name} width={68} height={68} sizes="68px" />
            <div className="admin-product-details"><p className="product-eyebrow">{product.category}</p><h3>{product.name}</h3><p>{product.description || 'Aucune description renseignée.'}</p></div>
            <div className="admin-product-numbers"><strong>{formatPrice(product.price)}</strong><span className={product.stock <= 3 ? 'admin-stock-low' : ''}>{product.stock} en stock</span></div>
            <span className={`admin-product-state${product.isActive === false ? ' is-inactive' : ''}`}>{product.isActive === false ? 'Retiré' : 'En ligne'}</span>
            <div className="admin-product-actions"><button className="admin-secondary-button" type="button" onClick={() => startEdit(product)} aria-label={`Modifier ${product.name}`}><Edit3 size={15} /> Modifier</button><button className="admin-secondary-button" type="button" onClick={() => void changeAvailability(product)} disabled={busyId === product._id} aria-label={product.isActive === false ? `Remettre ${product.name} en ligne` : `Retirer ${product.name} du catalogue`}>{product.isActive === false ? <><RotateCcw size={15} /> Remettre en ligne</> : <><Archive size={15} /> Retirer</>}</button></div>
          </article>
        ))}
      </div>
    </section>
  )
}
