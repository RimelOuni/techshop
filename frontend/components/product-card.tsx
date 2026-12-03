'use client'

import { useState } from 'react'
import { Check, Plus, ShoppingBag } from 'lucide-react'
import { formatPrice, Product } from '@/lib/api'
import ProductImage from '@/components/product-image'
import { useShop } from '@/components/shop-provider'

export default function ProductCard({ product, onNeedLogin }: { product: Product; onNeedLogin: (productId: string) => void }) {
  const { add, authenticated } = useShop()
  const [busy, setBusy] = useState(false)
  const [added, setAdded] = useState(false)
  const [addError, setAddError] = useState('')
  const soldOut = product.stock <= 0

  async function addProduct() {
    if (!authenticated) return onNeedLogin(product._id)
    setBusy(true)
    setAddError('')
    try {
      await add(product._id, 1)
      setAdded(true)
      window.setTimeout(() => setAdded(false), 1500)
    } catch (cause) {
      setAddError(cause instanceof Error ? cause.message : 'Impossible d’ajouter ce produit au panier.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="product-card">
      <div className="product-photo">
        <ProductImage product={product} alt={product.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" />
        <span className="product-category">{product.category}</span>
        {soldOut && <span className="stock-tag">Épuisé</span>}
      </div>
      <div className="product-copy">
        <p className="product-eyebrow">TECHSHOP · SÉLECTION</p>
        <h3>{product.name}</h3>
        <p className="product-description">{product.description || 'Une sélection pensée pour votre quotidien numérique.'}</p>
        <div className="product-bottom">
          <div>
            <strong className="product-price">{formatPrice(product.price)}</strong>
            {product.stock > 0 && product.stock <= 3 && <span className="stock-low">Plus que {product.stock} en stock</span>}
          </div>
          <button className="icon-button add-button" onClick={addProduct} disabled={busy || soldOut} aria-label={`Ajouter ${product.name} au panier`}>
            {added ? <Check size={18} /> : <Plus size={18} />}
            <span>{added ? 'Ajouté' : busy ? 'Ajout…' : 'Ajouter'}</span>
          </button>
        </div>
        {addError && <p className="add-error" role="alert">{addError}</p>}
      </div>
    </article>
  )
}
