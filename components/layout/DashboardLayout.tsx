'use client'
import { useEffect, useState, ReactNode } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter, usePathname } from 'next/navigation'
import Sidebar from '@/components/layout/Sidebar'

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const [userEmail, setUserEmail] = useState<string>('')
  const [userRole, setUserRole] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const check = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setUserEmail(user.email || '')
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
      setUserRole(profile?.role || 'Fiduciary Specialist')
      setLoading(false)
    }
    check()
  }, [router])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#122e2d] flex items-center justify-center">
        <div className="text-white/40 text-sm">Loading…</div>
      </div>
    )
  }

  // Title from path
  const titles: Record<string, string> = {
    '/dashboard': 'Dashboard',
    '/clients': 'Client Registry',
    '/entities': 'Corporate Entities',
    '/trusts': 'Trusts & Foundations',
    '/registry': 'Director & Shareholder Registry',
    '/beneficial-owners': 'Beneficial Owner Registry',
    '/relationships': 'Entity Relationship Map',
    '/compliance': 'Compliance',
    '/documents': 'Document Vault',
    '/tasks': 'Tasks',
    '/reports': 'Reports',
    '/settings': 'Settings',
  }
  const pageTitle = Object.entries(titles).find(([k]) => pathname.startsWith(k))?.[1] || 'CRM'

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar userEmail={userEmail} userRole={userRole} />
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-100 px-6 py-3.5 flex items-center justify-between lg:pl-6 pl-16">
          <div>
            <h2 className="font-semibold text-gray-900 text-sm">{pageTitle}</h2>
            <p className="text-gray-400 text-[10px] tracking-wide">Coral Harbour Fiduciary Services</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-xs text-gray-400 hidden sm:block">
              {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
            </div>
          </div>
        </header>
        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-5 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
