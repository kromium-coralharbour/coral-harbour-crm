'use client'
import { ReactNode, useState } from 'react'
import { X, AlertTriangle } from 'lucide-react'

// ─── STATUS BADGE ───
const statusColors: Record<string, string> = {
  // KYC
  Verified: 'bg-emerald-100 text-emerald-800',
  Pending: 'bg-amber-100 text-amber-800',
  Expired: 'bg-red-100 text-red-800',
  Incomplete: 'bg-gray-100 text-gray-700',
  // Entity
  Active: 'bg-emerald-100 text-emerald-800',
  Dormant: 'bg-gray-100 text-gray-700',
  'In Liquidation': 'bg-red-100 text-red-800',
  'Struck Off': 'bg-red-200 text-red-900',
  // Compliance
  Compliant: 'bg-emerald-100 text-emerald-800',
  'Due Soon': 'bg-amber-100 text-amber-800',
  Overdue: 'bg-red-100 text-red-800',
  'Pending Review': 'bg-blue-100 text-blue-800',
  // Tasks
  'In Progress': 'bg-blue-100 text-blue-800',
  Completed: 'bg-emerald-100 text-emerald-800',
  // Risk
  Low: 'bg-emerald-100 text-emerald-800',
  Medium: 'bg-amber-100 text-amber-800',
  High: 'bg-red-100 text-red-800',
  Critical: 'bg-red-200 text-red-900',
  // Trust
  Terminated: 'bg-gray-200 text-gray-700',
  Suspended: 'bg-orange-100 text-orange-800',
}

export function Badge({ status, size = 'sm' }: { status: string; size?: 'xs' | 'sm' }) {
  const color = statusColors[status] || 'bg-gray-100 text-gray-700'
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 font-medium ${color} ${size === 'xs' ? 'text-[10px]' : 'text-xs'}`}>
      {status}
    </span>
  )
}

// ─── JURISDICTION BADGE ───
const jurisColors: Record<string, string> = {
  'Barbados': 'bg-blue-50 text-blue-800 border border-blue-200',
  'Cayman Islands': 'bg-teal-50 text-teal-800 border border-teal-200',
  'British Virgin Islands': 'bg-purple-50 text-purple-800 border border-purple-200',
}
export function JurisdictionBadge({ jurisdiction }: { jurisdiction: string }) {
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-medium ${jurisColors[jurisdiction] || 'bg-gray-100 text-gray-700'}`}>
      {jurisdiction === 'British Virgin Islands' ? 'BVI' : jurisdiction === 'Cayman Islands' ? 'Cayman' : jurisdiction}
    </span>
  )
}

// ─── PEP BADGE ───
export function PepBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 bg-red-50 text-red-700 text-[10px] font-medium border border-red-200">
      <AlertTriangle size={9} /> PEP
    </span>
  )
}

// ─── STAT CARD ───
export function StatCard({ label, value, sub, color = 'teal' }: {
  label: string; value: string | number; sub?: string; color?: 'teal' | 'gold' | 'red' | 'green'
}) {
  const bar: Record<string, string> = {
    teal: 'bg-teal-700',
    gold: 'bg-amber-400',
    red: 'bg-red-500',
    green: 'bg-emerald-500',
  }
  return (
    <div className="bg-white rounded-lg border border-gray-100 p-5 relative overflow-hidden">
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${bar[color]}`} />
      <div className="text-gray-500 text-xs font-medium uppercase tracking-wide mb-2">{label}</div>
      <div className="text-2xl font-semibold text-gray-900">{value}</div>
      {sub && <div className="text-gray-400 text-xs mt-1">{sub}</div>}
    </div>
  )
}

// ─── PAGE HEADER ───
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-6 gap-4">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
        {subtitle && <p className="text-gray-500 text-sm mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  )
}

// ─── BTN ───
export function Btn({ children, onClick, variant = 'primary', size = 'md', type = 'button', disabled = false }: {
  children: ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md'; type?: 'button' | 'submit'; disabled?: boolean
}) {
  const base = 'inline-flex items-center gap-1.5 rounded font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed'
  const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2 text-sm' }
  const variants = {
    primary: 'bg-teal-700 text-white hover:bg-teal-800',
    secondary: 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    ghost: 'text-gray-500 hover:text-gray-800 hover:bg-gray-100',
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${sizes[size]} ${variants[variant]}`}>
      {children}
    </button>
  )
}

// ─── MODAL ───
export function Modal({ open, onClose, title, children, width = 'max-w-2xl' }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; width?: string
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-white rounded-xl shadow-2xl w-full ${width} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white rounded-t-xl z-10">
          <h2 className="font-semibold text-gray-900">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

// ─── FORM FIELD ───
export function Field({ label, children, required }: { label: string; children: ReactNode; required?: boolean }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}

export const inputCls = 'w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent placeholder-gray-400'
export const selectCls = inputCls + ' cursor-pointer'

// ─── EMPTY STATE ───
export function EmptyState({ icon: Icon, title, body, action }: {
  icon: React.ElementType; title: string; body: string; action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3">
        <Icon size={22} className="text-gray-400" />
      </div>
      <div className="text-gray-700 font-medium text-sm mb-1">{title}</div>
      <div className="text-gray-400 text-xs max-w-xs mb-4">{body}</div>
      {action}
    </div>
  )
}

// ─── SEARCH INPUT ───
export function SearchInput({ value, onChange, placeholder }: {
  value: string; onChange: (v: string) => void; placeholder?: string
}) {
  return (
    <input
      type="search"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder || 'Search…'}
      className="rounded-lg border border-gray-200 px-3 py-2 text-sm w-full max-w-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
    />
  )
}

// ─── TABLE ───
export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-100">
      <table className="w-full min-w-full text-sm">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            {head.map(h => (
              <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50 bg-white">{children}</tbody>
      </table>
    </div>
  )
}

export function Td({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 text-gray-700 ${className}`}>{children}</td>
}

// ─── CONFIRM DIALOG ───
export function ConfirmDialog({ open, onClose, onConfirm, title, message }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: string
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} width="max-w-md">
      <p className="text-gray-600 text-sm mb-6">{message}</p>
      <div className="flex gap-3 justify-end">
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn variant="danger" onClick={() => { onConfirm(); onClose() }}>Confirm</Btn>
      </div>
    </Modal>
  )
}
