import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, Users, TrendingUp, CalendarDays, Clock, CheckCircle, XCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Salon } from '../types'
import { STATUS_COLOR } from '../types'

interface Stats {
  totalSalons: number
  pendingSalons: number
  totalStaff: number
  totalRevenue: number
  totalAppointments: number
}

function fmt(n: number) { return `€${n.toFixed(2)}` }
function fmtDate(s: string) {
  return new Date(s).toLocaleDateString('en-IE', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<Stats>({ totalSalons: 0, pendingSalons: 0, totalStaff: 0, totalRevenue: 0, totalAppointments: 0 })
  const [recentSalons, setRecentSalons] = useState<Salon[]>([])
  const [pendingSalons, setPendingSalons] = useState<Salon[]>([])
  const [loading, setLoading] = useState(true)
  const [actionId, setActionId] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    const [
      { data: salons },
      { data: staff },
      { data: revenue },
      { data: appointments },
    ] = await Promise.all([
      supabase.from('salons').select('*').order('created_at', { ascending: false }),
      supabase.from('salon_users').select('id').eq('status', 'active'),
      supabase.from('revenue_entries').select('amount'),
      supabase.from('appointments').select('id'),
    ])

    const allSalons = (salons as Salon[]) || []
    const pending = allSalons.filter(s => s.status === 'pending')
    const totalRev = ((revenue || []) as { amount: number }[]).reduce((s, r) => s + Number(r.amount), 0)

    setStats({
      totalSalons: allSalons.filter(s => s.status === 'active').length,
      pendingSalons: pending.length,
      totalStaff: (staff || []).length,
      totalRevenue: totalRev,
      totalAppointments: (appointments || []).length,
    })
    setRecentSalons(allSalons.slice(0, 5))
    setPendingSalons(pending)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const updateStatus = async (id: string, status: string) => {
    setActionId(id)
    await supabase.from('salons').update({ status }).eq('id', id)
    await load()
    setActionId(null)
  }

  const METRIC_CARDS = [
    { label: 'Active Salons', value: stats.totalSalons, icon: Building2, color: 'text-sky-400', bg: 'bg-sky-500/10 border-sky-500/20' },
    { label: 'Pending Approvals', value: stats.pendingSalons, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
    { label: 'Total Staff', value: stats.totalStaff, icon: Users, color: 'text-violet-400', bg: 'bg-violet-500/10 border-violet-500/20' },
    { label: 'Revenue Logged', value: fmt(stats.totalRevenue), icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
    { label: 'Appointments', value: stats.totalAppointments, icon: CalendarDays, color: 'text-pink-400', bg: 'bg-pink-500/10 border-pink-500/20' },
  ]

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Platform Overview</h1>
        <p className="text-slate-400 text-sm mt-1">Real-time metrics across all salons</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-500" /></div>
      ) : (
        <>
          {/* Metric cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            {METRIC_CARDS.map(({ label, value, icon: Icon, color, bg }) => (
              <div key={label} className={`border rounded-xl p-4 ${bg}`}>
                <div className="flex items-center gap-2 mb-3">
                  <Icon size={16} className={color} />
                  <span className="text-xs text-slate-400 font-medium">{label}</span>
                </div>
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pending approvals */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl">
              <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
                <h2 className="font-semibold text-white text-sm">Pending Approvals</h2>
                <span className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">{pendingSalons.length}</span>
              </div>
              {pendingSalons.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-8">No pending approvals</p>
              ) : (
                <div className="divide-y divide-slate-800">
                  {pendingSalons.map(s => (
                    <div key={s.id} className="px-5 py-3.5 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-white">{s.name}</p>
                        <p className="text-xs text-slate-500">{s.email} · {fmtDate(s.created_at)}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => updateStatus(s.id, 'active')}
                          disabled={actionId === s.id}
                          className="flex items-center gap-1 text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 px-2.5 py-1.5 rounded-lg transition-colors font-medium disabled:opacity-50">
                          <CheckCircle size={12} /> Approve
                        </button>
                        <button
                          onClick={() => updateStatus(s.id, 'suspended')}
                          disabled={actionId === s.id}
                          className="flex items-center gap-1 text-xs bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 px-2.5 py-1.5 rounded-lg transition-colors font-medium disabled:opacity-50">
                          <XCircle size={12} /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent registrations */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl">
              <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
                <h2 className="font-semibold text-white text-sm">Recent Registrations</h2>
                <button onClick={() => navigate('/salons')} className="text-xs text-sky-400 hover:text-sky-300 transition-colors">View all</button>
              </div>
              <div className="divide-y divide-slate-800">
                {recentSalons.map(s => (
                  <button key={s.id} onClick={() => navigate(`/salons/${s.id}`)}
                    className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-slate-800/50 transition-colors text-left">
                    <div>
                      <p className="text-sm font-medium text-white">{s.name}</p>
                      <p className="text-xs text-slate-500">{s.email} · {fmtDate(s.created_at)}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${STATUS_COLOR[s.status] || STATUS_COLOR.pending}`}>
                      {s.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
