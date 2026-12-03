'use client'

import Image from 'next/image'
import { useState } from 'react'
import type { Product } from '@/lib/api'

type ProductImageProps = {
  product: Pick<Product, 'name' | 'description' | 'category' | 'imageUrl'>
  alt: string
  sizes: string
  fill?: boolean
  width?: number
  height?: number
  className?: string
}

function fallbackFor(product: ProductImageProps['product']) {
  const name = `${product.name} ${product.description || ''}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

  if (name.includes('souris')) return '/products/mouse.png'
  if (name.includes('ecran') || name.includes('monitor')) return '/products/monitor.png'
  if (name.includes('clavier') || name.includes('keyboard')) return '/products/keyboard.png'
  if (name.includes('casque') || name.includes('headphone')) return '/products/headphones.png'
  if (product.category === 'Tablette' || name.includes('tablette')) return '/products/tablet.png'
  if (name.includes('gamer') || name.includes('gaming') || name.includes('tour ')) return '/products/gaming-pc.png'
  if (product.category === 'PC') return '/products/laptop.png'
  return '/products/keyboard.png'
}

function normalizeImageUrl(url?: string) {
  const value = url?.trim()
  if (!value) return undefined
  if (/^https?:\/\//i.test(value)) return value
  if (value.startsWith('/')) return value
  return `/${value}`
}

export default function ProductImage({ product, alt, sizes, fill = false, width, height, className }: ProductImageProps) {
  const fallback = fallbackFor(product)
  const [failed, setFailed] = useState(false)
  const src = failed ? fallback : normalizeImageUrl(product.imageUrl) || fallback

  return (
    <Image
      src={src}
      alt={alt}
      sizes={sizes}
      fill={fill}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      className={className}
      unoptimized
      onError={() => setFailed(true)}
    />
  )
}
