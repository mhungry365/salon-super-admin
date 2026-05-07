import { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Download } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { RevenueEntry, Salon } from '../types'
import { PAYMENT_LABELS, SOURCE_LABELS } from '../types'

function fmt(n: number) { return `€${n.toFixed(2)}` }

const PAYMENT_BADGE: Record<string, string> = {
  cash: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  revolut: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  tw_prepaid: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  tw_card: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
}

export default function SalonRevenue() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [salon, setSalon] = useState<Salon | null>(null)
  const [entries, setEntries] = useState<RevenueEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [filterPayment, setFilterPayment] = useState('')

  useEffect(() => {
    if (!id) return
    const load = async () => {
      const now = new Date()
      const defaultFrom = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
      const defaultTo = now.toISOString().slice(0, 10)
      setFrom(defaultFrom); setTo(defaultTo)

      const [{ data: s }] = await Promise.all([
        supabase.from('salons').select('*').eq('id', id).single(),
      ])
      setSalon(s as Salon)
    }
    load()
  }, [id])

  useEffect(() => {
    if (!id || !from || !to) return
    const load = async () => {
      setLoading(true)
      let q = supabase.from('revenue_entries').select('*').eq('salon_id', id).gte('date', from).lte('date', to).order('date', { ascending: false })
      if (filterPayment) q = q.eq('payment', filterPayment)
      const { data } = await q
      setEntries((data as RevenueEntry[]) || [])
      setLoading(false)
    }
    load()
  }, [id, from, to, filterPayment])

  const totals = useMemo(() => {
    const gross = entries.reduce((s, r) => s + Number(r.amount), 0)
    const tips = entries.reduce((s, r) => s + Number(r.tip || 0), 0)
    return { gross, tips, total: gross + tips }
  }, [entries])

  const paymentBreakdown = useMemo(() => {
    const map: Record<string, { count: number; amount: number; tips: number }> = {}
    entries.forEach(r => {
      if (!map[r.payment]) map[r.payment] = { count: 0, amount: 0, tips: 0 }
      map[r.payment].count++
      map[r.payment].amount += Number(r.amount)
      map[r.payment].tips += Number(r.tip || 0)
    })
    return Object.entries(map).map(([key, v]) => ({
      key, label: PAYMENT_LABELS[key] || key, ...v, total: v.amount + v.tips,
    }))
  }, [entries])

  const exportCSV = () => {
    const headers = ['Date', 'Service', 'Source', 'Payment', 'Staff', 'Amount', 'Tip', 'Total']
    const rows = entries.map(e => [
      e.date, e.service, SOURCE_LABELS[e.source] || e.source,
      PAYMENT_LABELS[e.payment] || e.payment, e.staff || '',
      e.amount, e.tip || 0, (Number(e.amount) + Number(e.tip || 0)).toFixed(2),
    ])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = `revenue-${id}-${from}-${to}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(`/salons/${id}`)} className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 text-sm">
          <ArrowLeft size={16} /> {salon?.name || 'Salon'}
        </button>
        <span className="text-slate-700">/</span>
        <h1 className="text-xl font-bold text-white">Revenue</h1>
        <button onClick={exportCSV} className="ml-auto flex items-center gap-2 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-300 text-sm font-medium px-3 py-2 rounded-lg transition-colors">
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-6 flex flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-400">From</label>
          <input type="date" value={from} onChange={e => setFrom(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-400">To</label>
          <input type="date" value={to} onChange={e => setTo(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
        </div>
        <select value={filterPayment} onChange={e => setFilterPayment(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500">
          <option value="">All Payment Methods</option>
          {Object.entries(PAYMENT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Gross Revenue', value: fmt(totals.gross), color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
          { label: 'Tips', value: fmt(totals.tips), color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/20' },
          { label: 'Total incl. Tips', value: fmt(totals.total), color: 'text-sky-400', bg: 'bg-sky-500/10 border-sky-500/20' },
        ].map(({ label, value, color, bg }) => (
          <div key={label} className={`border rounded-xl p-4 ${bg}`}>
            <p className="text-xs text-slate-400 mb-1">{label}</p>
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Payment breakdown */}
      {paymentBreakdown.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 mb-6">
          <h2 className="font-semibold text-white mb-3 text-sm">Payment Breakdown</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-800">
                {['Method', 'Count', 'Service', 'Tips', 'Total'].map(h => (
                  <th key={h} className="text-left py-2 pr-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-800">
                {paymentBreakdown.map(p => (
                  <tr key={p.key}>
                    <td className="py-2.5 pr-4">
                      <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium border ${PAYMENT_BADGE[p.key] || ''}`}>{p.label}</span>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-400">{p.count}</td>
                    <td className="py-2.5 pr-4 text-white">{fmt(p.amount)}</td>
                    <td className="py-2.5 pr-4 text-yellow-400">{fmt(p.tips)}</td>
                    <td className="py-2.5 text-emerald-400 font-semibold">{fmt(p.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Entries table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-7 w-7 border-b-2 border-sky-500" /></div>
        ) : entries.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-16">No entries found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-800">
                <tr>
                  {['Date', 'Service', 'Source', 'Payment', 'Staff', 'Amount', 'Tip', 'Total'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {entries.map(e => (
                  <tr key={e.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">{e.date}</td>
                    <td className="px-4 py-3 text-white font-medium">{e.service}</td>
                    <td className="px-4 py-3 text-slate-400">{SOURCE_LABELS[e.source] || e.source}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${PAYMENT_BADGE[e.payment] || ''}`}>
                        {PAYMENT_LABELS[e.payment] || e.payment}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{e.staff || '—'}</td>
                    <td className="px-4 py-3 text-white">{fmt(Number(e.amount))}</td>
                    <td className="px-4 py-3 text-yellow-400">{Number(e.tip) > 0 ? fmt(Number(e.tip)) : '—'}</td>
                    <td className="px-4 py-3 text-emerald-400 font-semibold">{fmt(Number(e.amount) + Number(e.tip || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
