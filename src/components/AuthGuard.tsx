import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

export default function AuthGuard({ children }: { children: ReactNode }) {
  const { session, loading, isSuperAdmin } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!loading && !session) navigate('/login', { replace: true })
  }, [loading, session])

  useEffect(() => {
    if (!loading && session && !isSuperAdmin) {
      supabase.auth.signOut().then(() => navigate('/login', { replace: true }))
    }
  }, [loading, session, isSuperAdmin])

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-500" />
      </div>
    )
  }

  if (!session || !isSuperAdmin) return null

  return <>{children}</>
}
