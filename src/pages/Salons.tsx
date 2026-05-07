import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, CheckCircle, Ban, RotateCcw, Trash2, Eye } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Salon } from '../types'
import { STATUS_COLOR } from '../types'

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString('en-IE', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function Salons() {
  const navigate = useNavigate()
  const [salons, setSalons] = useState<Salon[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [actionId, setActionId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    let q = supabase.from('salons').select('*').order('created_at', { ascending: false })
    if (filterStatus) q = q.eq('status', filterStatus)
    const { data } = await q
    setSalons((data as Salon[]) || [])
    setLoading(false)
  }, [filterStatus])

  useEffect(() => { load() }, [load])

  const updateStatus = async (id: string, status: string) => {
    setActionId(id)
    await supabase.from('salons').update({ status }).eq('id', id)
    setSalons(prev => prev.map(s => s.id === id ? { ...s, status } : s))
    setActionId(null)
  }

  const deleteSalon = async (id: string, name: string) => {
    if (!confirm(`Permanently delete "${name}"? This cannot be undone.`)) return
    setActionId(id)
    await supabase.from('salons').delete().eq('id', id)
    setSalons(prev => prev.filter(s => s.id !== id))
    setActionId(null)
  }

  const filtered = salons.filter(s => {
    if (!search) return true
    const q = search.toLowerCase()
    return s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
  })

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Salons</h1>
        <p className="text-slate-400 text-sm mt-1">{salons.length} registered salons</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text" placeholder="Search by name or email…" value={search} onChange={e => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <select
          value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500">
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-7 w-7 border-b-2 border-sky-500" /></div>
        ) : filtered.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-16">No salons found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-800">
                <tr>
                  {['Salon', 'Email', 'Phone', 'Registered', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filtered.map(s => (
                  <tr key={s.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{s.name}</p>
                      {s.address && <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[160px]">{s.address}</p>}
                    </td>
                    <td className="px-4 py-3 text-slate-300">{s.email}</td>
                    <td className="px-4 py-3 text-slate-400">{s.phone || '—'}</td>
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">{fmtDate(s.created_at)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium border ${STATUS_COLOR[s.status] || STATUS_COLOR.pending}`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => navigate(`/salons/${s.id}`)} title="View"
                          className="p-1.5 text-slate-400 hover:text-sky-400 hover:bg-sky-500/10 rounded-lg transition-colors">
                          <Eye size={14} />
                        </button>
                        {s.status !== 'active' && (
                          <button onClick={() => updateStatus(s.id, 'active')} disabled={actionId === s.id} title="Approve"
                            className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors disabled:opacity-40">
                            <CheckCircle size={14} />
                          </button>
                        )}
                        {s.status === 'active' && (
                          <button onClick={() => updateStatus(s.id, 'suspended')} disabled={actionId === s.id} title="Suspend"
                            className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-amber-500/10 rounded-lg transition-colors disabled:opacity-40">
                            <Ban size={14} />
                          </button>
                        )}
                        {s.status === 'suspended' && (
                          <button onClick={() => updateStatus(s.id, 'active')} disabled={actionId === s.id} title="Reactivate"
                            className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors disabled:opacity-40">
                            <RotateCcw size={14} />
                          </button>
                        )}
                        <button onClick={() => deleteSalon(s.id, s.name)} disabled={actionId === s.id} title="Delete"
                          className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors disabled:opacity-40">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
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
