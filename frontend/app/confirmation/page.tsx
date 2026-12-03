'use client'

import Link from 'next/link'
import useSWR from 'swr'
import { useSearchParams } from 'next/navigation'
import { Check, PackageCheck } from 'lucide-react'
import { apiRequest } from '@/lib/api'

type PaymentConfirmation = { status: string }

export default function ConfirmationPage() {
  const params = useSearchParams()
  const orderId = params.get('commande')
  const { data, error, isLoading, mutate } = useSWR<PaymentConfirmation>(
    orderId ? `confirm-order-${orderId}` : null,
    () => apiRequest<PaymentConfirmation>(`/orders/${encodeURIComponent(orderId!)}/confirm`, { method: 'POST' }),
    { shouldRetryOnError: false, revalidateOnFocus: false },
  )
  const paid = data?.status === 'paid'

  return <main className="simple-page"><section className="confirmation-card"><div className="confirmation-mark"><Check size={30} /></div><p className="eyebrow">MERCI POUR VOTRE CONFIANCE</p><h1>{paid ? 'Votre commande est confirmée.' : 'Votre paiement a été transmis.'}</h1><p>{paid ? 'Le paiement est validé et votre panier a été vidé.' : isLoading ? 'Nous vérifions la confirmation sécurisée de Stripe…' : 'La confirmation peut prendre quelques instants. Vous pourrez réessayer depuis cette page.'}</p>{error && <button className="mode-switch" type="button" onClick={() => void mutate()}>Réessayer la confirmation</button>}{orderId && <p className="confirmation-reference">Référence de commande · {orderId.slice(-8).toUpperCase()}</p>}<div className="confirmation-note"><PackageCheck size={18} /> Un récapitulatif apparaîtra dans votre espace client.</div><Link className="primary-button" href="/commandes">Voir mes commandes</Link></section></main>
}
