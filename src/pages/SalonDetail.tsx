import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle, Ban, RotateCcw, Trash2, ExternalLink, Save } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Salon, SalonUser, RevenueEntry } from '../types'
import { STATUS_COLOR } from '../types'

const ROLE_COLOR: Record<string, string> = {
  owner: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
  manager: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  staff: 'bg-slate-700 text-slate-300 border-slate-600',
}

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString('en-IE', { day: 'numeric', month: 'short', year: 'numeric' })
}
function fmt(n: number) { return `€${n.toFixed(2)}` }

export default function SalonDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [salon, setSalon] = useState<Salon | null>(null)
  const [staff, setStaff] = useState<SalonUser[]>([])
  const [recentRevenue, setRecentRevenue] = useState<RevenueEntry[]>([])
  const [stats, setStats] = useState({ revenue: 0, expenses: 0, appointments: 0 })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  // edit state
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [editEmail, setEditEmail] = useState('')

  const load = async () => {
    if (!id) return
    setLoading(true)
    const [
      { data: s },
      { data: su },
      { data: rev },
      { data: exp },
      { data: appts },
      { data: recentRev },
    ] = await Promise.all([
      supabase.from('salons').select('*').eq('id', id).single(),
      supabase.from('salon_users').select('*').eq('salon_id', id).order('created_at'),
      supabase.from('revenue_entries').select('amount').eq('salon_id', id),
      supabase.from('expense_entries').select('amount').eq('salon_id', id),
      supabase.from('appointments').select('id').eq('salon_id', id),
      supabase.from('revenue_entries').select('*').eq('salon_id', id).order('date', { ascending: false }).limit(10),
    ])

    if (s) {
      const salon = s as Salon
      setSalon(salon)
      setName(salon.name); setPhone(salon.phone || ''); setAddress(salon.address || ''); setEditEmail(salon.email)
    }
    setStaff((su as SalonUser[]) || [])
    setRecentRevenue((recentRev as RevenueEntry[]) || [])

    const totalRev = ((rev || []) as { amount: number }[]).reduce((a, r) => a + Number(r.amount), 0)
    const totalExp = ((exp || []) as { amount: number }[]).reduce((a, e) => a + Number(e.amount), 0)
    setStats({ revenue: totalRev, expenses: totalExp, appointments: (appts || []).length })
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  const saveDetails = async () => {
    if (!id) return
    setSaving(true)
    await supabase.from('salons').update({ name, phone: phone || null, address: address || null, email: editEmail }).eq('id', id)
    setSalon(prev => prev ? { ...prev, name, phone: phone || null, address: address || null, email: editEmail } : prev)
    setSaving(false)
  }

  const updateStatus = async (status: string) => {
    if (!id) return
    setActionLoading(true)
    await supabase.from('salons').update({ status }).eq('id', id)
    setSalon(prev => prev ? { ...prev, status } : prev)
    setActionLoading(false)
  }

  const deleteSalon = async () => {
    if (!id || !salon) return
    if (!confirm(`Permanently delete "${salon.name}"? This cannot be undone.`)) return
    await supabase.from('salons').delete().eq('id', id)
    navigate('/salons', { replace: true })
  }

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-500" /></div>
  if (!salon) return <p className="text-slate-400 text-center py-20">Salon not found.</p>

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/salons')} className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 text-sm">
          <ArrowLeft size={16} /> Salons
        </button>
        <span className="text-slate-700">/</span>
        <h1 className="text-xl font-bold text-white">{salon.name}</h1>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${STATUS_COLOR[salon.status] || STATUS_COLOR.pending}`}>
          {salon.status}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Edit details */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h2 className="font-semibold text-white mb-4 text-sm">Salon Details</h2>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Salon Name</label>
                <input value={name} onChange={e => setName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Email</label>
                <input value={editEmail} onChange={e => setEditEmail(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Phone</label>
                <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Optional"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Registered</label>
                <p className="text-sm text-slate-400 py-2">{fmtDate(salon.created_at)}</p>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Address</label>
              <input value={address} onChange={e => setAddress(e.target.value)} placeholder="Optional"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
            <button onClick={saveDetails} disabled={saving}
              className="flex items-center gap-2 bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              <Save size={14} /> {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>

        {/* Actions + stats */}
        <div className="space-y-4">
          {/* Revenue summary */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h2 className="font-semibold text-white mb-3 text-sm">Revenue Summary</h2>
            <div className="space-y-2">
              {[
                { label: 'Total Revenue', value: fmt(stats.revenue), color: 'text-emerald-400' },
                { label: 'Total Expenses', value: fmt(stats.expenses), color: 'text-red-400' },
                { label: 'Net Profit', value: fmt(stats.revenue - stats.expenses), color: stats.revenue - stats.expenses >= 0 ? 'text-emerald-400' : 'text-red-400' },
                { label: 'Appointments', value: String(stats.appointments), color: 'text-sky-400' },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">{label}</span>
                  <span className={`text-sm font-semibold ${color}`}>{value}</span>
                </div>
              ))}
            </div>
            <button onClick={() => navigate(`/salons/${id}/revenue`)}
              className="mt-3 flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 transition-colors">
              Full revenue view <ExternalLink size={11} />
            </button>
          </div>

          {/* Status actions */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h2 className="font-semibold text-white mb-3 text-sm">Status</h2>
            <div className="space-y-2">
              {salon.status !== 'active' && (
                <button onClick={() => updateStatus('active')} disabled={actionLoading}
                  className="w-full flex items-center gap-2 justify-center bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 text-emerald-400 text-sm font-medium px-3 py-2 rounded-lg transition-colors disabled:opacity-50">
                  <CheckCircle size={14} /> Approve / Activate
                </button>
              )}
              {salon.status === 'active' && (
                <button onClick={() => updateStatus('suspended')} disabled={actionLoading}
                  className="w-full flex items-center gap-2 justify-center bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20 text-amber-400 text-sm font-medium px-3 py-2 rounded-lg transition-colors disabled:opacity-50">
                  <Ban size={14} /> Suspend
                </button>
              )}
              {salon.status === 'suspended' && (
                <button onClick={() => updateStatus('active')} disabled={actionLoading}
                  className="w-full flex items-center gap-2 justify-center bg-sky-500/10 border border-sky-500/20 hover:bg-sky-500/20 text-sky-400 text-sm font-medium px-3 py-2 rounded-lg transition-colors disabled:opacity-50">
                  <RotateCcw size={14} /> Reactivate
                </button>
              )}
              <button onClick={deleteSalon}
                className="w-full flex items-center gap-2 justify-center bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 text-sm font-medium px-3 py-2 rounded-lg transition-colors">
                <Trash2 size={14} /> Delete Salon
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Staff list */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl mb-6">
        <div className="px-5 py-4 border-b border-slate-800">
          <h2 className="font-semibold text-white text-sm">Staff ({staff.length})</h2>
        </div>
        {staff.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-8">No staff members</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-800">
                <tr>
                  {['Name', 'Email', 'Role', 'Status', 'Joined'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {staff.map(u => (
                  <tr key={u.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 text-white font-medium">{u.full_name || '—'}</td>
                    <td className="px-4 py-3 text-slate-400">{u.email || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${ROLE_COLOR[u.role] || ROLE_COLOR.staff}`}>{u.role}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${STATUS_COLOR[u.status] || STATUS_COLOR.pending}`}>{u.status}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{fmtDate(u.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent revenue */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="font-semibold text-white text-sm">Recent Activity (last 10 revenue entries)</h2>
          <button onClick={() => navigate(`/salons/${id}/revenue`)} className="text-xs text-sky-400 hover:text-sky-300 transition-colors flex items-center gap-1">
            View all <ExternalLink size={11} />
          </button>
        </div>
        {recentRevenue.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-8">No revenue entries yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-800">
                <tr>
                  {['Date', 'Service', 'Source', 'Payment', 'Amount'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {recentRevenue.map(r => (
                  <tr key={r.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">{r.date}</td>
                    <td className="px-4 py-3 text-white">{r.service}</td>
                    <td className="px-4 py-3 text-slate-400">{r.source}</td>
                    <td className="px-4 py-3 text-slate-400">{r.payment}</td>
                    <td className="px-4 py-3 text-emerald-400 font-semibold">{fmt(Number(r.amount))}</td>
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
