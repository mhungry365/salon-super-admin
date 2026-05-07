export interface Salon {
  id: string
  created_at: string
  name: string
  email: string
  phone: string | null
  address: string | null
  status: string
  owner_id: string
}

export interface SalonUser {
  id: string
  created_at: string
  salon_id: string
  user_id: string
  role: string
  status: string
  full_name: string | null
  email: string | null
}

export interface RevenueEntry {
  id: string
  created_at: string
  salon_id: string
  date: string
  source: string
  service: string
  amount: number
  tip: number | null
  payment: string
  staff: string | null
  notes: string | null
}

export interface ExpenseEntry {
  id: string
  created_at: string
  salon_id: string
  date: string
  category: string
  description: string
  amount: number
}

export interface Appointment {
  id: string
  created_at: string
  salon_id: string
  date: string
  time: string
  duration: number
  client_name: string
  service: string
  status: string
  source: string
  staff: string | null
}

export const STATUS_COLOR: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-700',
  pending: 'bg-amber-100 text-amber-700',
  suspended: 'bg-red-100 text-red-600',
}

export const PAYMENT_LABELS: Record<string, string> = {
  cash: 'Cash', revolut: 'Revolut', tw_prepaid: 'TW Prepaid', tw_card: 'TW Card',
}

export const SOURCE_LABELS: Record<string, string> = {
  walkin: 'Walk-in', treatwell: 'Treatwell', phone: 'Phone',
}
