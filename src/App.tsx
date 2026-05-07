import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import AuthGuard from './components/AuthGuard'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Salons from './pages/Salons'
import SalonDetail from './pages/SalonDetail'
import SalonRevenue from './pages/SalonRevenue'

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <Layout>{children}</Layout>
    </AuthGuard>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedLayout><Dashboard /></ProtectedLayout>} />
          <Route path="/salons" element={<ProtectedLayout><Salons /></ProtectedLayout>} />
          <Route path="/salons/:id" element={<ProtectedLayout><SalonDetail /></ProtectedLayout>} />
          <Route path="/salons/:id/revenue" element={<ProtectedLayout><SalonRevenue /></ProtectedLayout>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
