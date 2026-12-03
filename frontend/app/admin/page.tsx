import type { Metadata } from 'next'
import AdminPage from '@/components/admin-page'

export const metadata: Metadata = {
  title: 'Administration des commandes — TechShop',
  description: 'Gestion sécurisée des commandes TechShop.',
  robots: { index: false, follow: false },
}

export default function Page() {
  return <AdminPage />
}
