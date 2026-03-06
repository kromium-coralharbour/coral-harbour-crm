'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import {
  LayoutDashboard, Users, Building2, Shield, FileText,
  CheckSquare, BarChart3, Settings, LogOut, Menu, X,
  Landmark, ChevronRight, Bell, Users2, Network, UserSearch
} from 'lucide-react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

const nav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/clients', label: 'Client Registry', icon: Users },
  { href: '/entities', label: 'Corporate Entities', icon: Building2 },
  { href: '/trusts', label: 'Trusts & Foundations', icon: Landmark },
  { href: '/registry', label: 'Director Registry', icon: Users2 },
  { href: '/beneficial-owners', label: 'Beneficial Owners', icon: UserSearch },
  { href: '/relationships', label: 'Relationship Map', icon: Network },
  { href: '/compliance', label: 'Compliance', icon: Shield },
  { href: '/documents', label: 'Document Vault', icon: FileText },
  { href: '/tasks', label: 'Tasks', icon: CheckSquare },
  { href: '/reports', label: 'Reports', icon: BarChart3 },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar({ userEmail, userRole }: { userEmail?: string; userRole?: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-amber-400 flex items-center justify-center flex-shrink-0">
            <span className="text-teal-900 font-bold text-xs tracking-widest">CH</span>
          </div>
          <div>
            <div className="text-white font-semibold text-sm tracking-wide leading-tight">Coral Harbour</div>
            <div className="text-white/40 text-[9px] tracking-[0.2em] uppercase leading-tight">Fiduciary Services</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded text-sm transition-all group ${
                active
                  ? 'bg-white/10 text-white'
                  : 'text-white/55 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon size={16} className={active ? 'text-amber-400' : 'text-white/40 group-hover:text-white/70'} />
              <span className="flex-1">{label}</span>
              {active && <ChevronRight size={12} className="text-amber-400/60" />}
            </Link>
          )
        })}
      </nav>

      {/* User + logout */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-teal-600 flex items-center justify-center">
            <span className="text-white text-xs font-medium">
              {userEmail?.charAt(0).toUpperCase() || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white/80 text-xs truncate">{userEmail || 'User'}</div>
            <div className="text-white/35 text-[10px]">{userRole || 'Fiduciary Specialist'}</div>
          </div>
          <button className="text-white/30 hover:text-white/70 transition-colors">
            <Bell size={14} />
          </button>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 text-white/40 hover:text-red-400 hover:bg-red-400/10 rounded text-xs transition-all"
        >
          <LogOut size={13} />
          Sign out
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setOpen(true)}
        className="fixed top-4 left-4 z-50 lg:hidden bg-teal-900 text-white p-2 rounded shadow-lg"
      >
        <Menu size={18} />
      </button>

      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-64 bg-[#122e2d] shadow-2xl">
            <button
              onClick={() => setOpen(false)}
              className="absolute top-4 right-4 text-white/50 hover:text-white"
            >
              <X size={18} />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden lg:flex w-60 flex-shrink-0 bg-[#122e2d] flex-col h-screen sticky top-0">
        <SidebarContent />
      </div>
    </>
  )
}
