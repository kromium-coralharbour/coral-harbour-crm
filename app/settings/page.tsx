'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { PageHeader, Btn, Field, inputCls, selectCls } from '@/components/ui'
import { User, Shield, Bell, Building2, Save, CheckCircle2 } from 'lucide-react'

export default function SettingsPage() {
  const [profile, setProfile] = useState<any>({})
  const [password, setPassword] = useState({ current: '', new: '', confirm: '' })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [pwSaving, setPwSaving] = useState(false)
  const [pwError, setPwError] = useState('')
  const [pwSaved, setPwSaved] = useState(false)
  const [tab, setTab] = useState<'profile' | 'security' | 'firm'>('profile')

  useEffect(() => {
    const load = async () => {
      const sb = createClient()
      const { data: { user } } = await sb.auth.getUser()
      if (!user) return
      const { data: p } = await sb.from('profiles').select('*').eq('id', user.id).single()
      setProfile(p || { email: user.email })
    }
    load()
  }, [])

  const saveProfile = async () => {
    setSaving(true)
    const sb = createClient()
    const { data: { user } } = await sb.auth.getUser()
    if (user) {
      await sb.from('profiles').upsert({ id: user.id, ...profile })
    }
    setSaving(false); setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const savePassword = async () => {
    setPwError('')
    if (password.new !== password.confirm) { setPwError('Passwords do not match.'); return }
    if (password.new.length < 8) { setPwError('Password must be at least 8 characters.'); return }
    setPwSaving(true)
    const sb = createClient()
    const { error } = await sb.auth.updateUser({ password: password.new })
    if (error) { setPwError(error.message); setPwSaving(false); return }
    setPwSaving(false); setPwSaved(true)
    setPassword({ current: '', new: '', confirm: '' })
    setTimeout(() => setPwSaved(false), 3000)
  }

  const tabs = [
    { key: 'profile', label: 'My Profile', icon: User },
    { key: 'security', label: 'Security', icon: Shield },
    { key: 'firm', label: 'Firm Settings', icon: Building2 },
  ] as const

  return (
    <DashboardLayout>
      <PageHeader title="Settings" subtitle="Manage your account, security, and firm preferences" />

      {/* Tab bar */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-6 w-fit">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Icon size={14} />{label}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {tab === 'profile' && (
        <div className="bg-white rounded-xl border border-gray-100 p-6 max-w-2xl">
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
            <div className="w-16 h-16 rounded-2xl bg-teal-700 flex items-center justify-center">
              <span className="text-white text-2xl font-semibold">
                {(profile.full_name || profile.email || 'U').charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <div className="font-semibold text-gray-900">{profile.full_name || 'Your Name'}</div>
              <div className="text-gray-400 text-sm">{profile.email}</div>
              <div className="text-teal-700 text-xs mt-0.5">{profile.role || 'Fiduciary Specialist'}</div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <Field label="Full Name">
              <input className={inputCls} value={profile.full_name || ''} onChange={e => setProfile({ ...profile, full_name: e.target.value })} placeholder="Your full name" />
            </Field>
            <Field label="Email Address">
              <input className={inputCls} value={profile.email || ''} disabled placeholder="Email cannot be changed here" />
            </Field>
            <Field label="Role">
              <select className={selectCls} value={profile.role || 'Fiduciary Specialist'} onChange={e => setProfile({ ...profile, role: e.target.value })}>
                <option>Admin</option>
                <option>Fiduciary Specialist</option>
                <option>Compliance Officer</option>
                <option>Corporate Administrator</option>
                <option>Read Only</option>
              </select>
            </Field>
            <Field label="Jurisdiction Access">
              <input className={inputCls} value={(profile.jurisdiction_access || []).join(', ')} readOnly placeholder="Set by Admin" />
            </Field>
          </div>
          <Btn onClick={saveProfile} disabled={saving}>
            {saved ? <><CheckCircle2 size={14} className="text-emerald-400" /> Saved</> : saving ? 'Saving…' : <><Save size={14} /> Save Profile</>}
          </Btn>
        </div>
      )}

      {/* Security Tab */}
      {tab === 'security' && (
        <div className="bg-white rounded-xl border border-gray-100 p-6 max-w-xl">
          <h3 className="font-medium text-gray-900 mb-4">Change Password</h3>
          <div className="space-y-4 mb-6">
            <Field label="New Password">
              <input type="password" className={inputCls} value={password.new} onChange={e => setPassword({ ...password, new: e.target.value })} placeholder="Minimum 8 characters" />
            </Field>
            <Field label="Confirm New Password">
              <input type="password" className={inputCls} value={password.confirm} onChange={e => setPassword({ ...password, confirm: e.target.value })} />
            </Field>
          </div>
          {pwError && <div className="bg-red-50 text-red-700 text-xs rounded-lg px-3 py-2 border border-red-100 mb-4">{pwError}</div>}
          <Btn onClick={savePassword} disabled={pwSaving}>
            {pwSaved ? <><CheckCircle2 size={14} className="text-emerald-400" /> Password Updated</> : pwSaving ? 'Updating…' : 'Update Password'}
          </Btn>

          <div className="mt-8 pt-6 border-t border-gray-100">
            <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2"><Shield size={14} className="text-teal-700" /> Session & Access</h3>
            <div className="space-y-3">
              {[
                { label: 'Session Timeout', value: '8 hours of inactivity' },
                { label: 'Two-Factor Authentication', value: 'Managed via Supabase Auth' },
                { label: 'Row Level Security', value: 'Active on all tables' },
                { label: 'Audit Logging', value: 'All writes logged' },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between py-2 border-b border-gray-50">
                  <span className="text-sm text-gray-600">{label}</span>
                  <span className="text-xs text-gray-400">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Firm Settings Tab */}
      {tab === 'firm' && (
        <div className="space-y-4 max-w-2xl">
          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <h3 className="font-medium text-gray-900 mb-4 flex items-center gap-2"><Building2 size={14} className="text-teal-700" /> Firm Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Firm Name">
                <input className={inputCls} defaultValue="Coral Harbour Fiduciary Services" />
              </Field>
              <Field label="Primary Jurisdiction">
                <select className={selectCls} defaultValue="Barbados">
                  <option>Barbados</option><option>Cayman Islands</option><option>British Virgin Islands</option>
                </select>
              </Field>
              <Field label="FSC Licence Number">
                <input className={inputCls} placeholder="FSC-XXXXXXXX" />
              </Field>
              <Field label="Registered Address">
                <input className={inputCls} defaultValue="Chelston Park, Building 2, Collymore Rock, Bridgetown" />
              </Field>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <h3 className="font-medium text-gray-900 mb-4 flex items-center gap-2"><Bell size={14} className="text-teal-700" /> Notification Preferences</h3>
            <div className="space-y-3">
              {[
                { label: 'Compliance deadlines (30 days)', key: 'comp30', defaultChecked: true },
                { label: 'KYC expiry reminders', key: 'kyc', defaultChecked: true },
                { label: 'Task overdue alerts', key: 'task', defaultChecked: true },
                { label: 'New client onboarded', key: 'client', defaultChecked: false },
              ].map(({ label, key, defaultChecked }) => (
                <label key={key} className="flex items-center justify-between py-2 border-b border-gray-50 cursor-pointer">
                  <span className="text-sm text-gray-700">{label}</span>
                  <div className="relative">
                    <input type="checkbox" defaultChecked={defaultChecked} className="sr-only peer" />
                    <div className="w-10 h-5 bg-gray-200 peer-checked:bg-teal-600 rounded-full transition-colors" />
                    <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-5 shadow-sm" />
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <h3 className="font-medium text-gray-900 mb-4">Active Jurisdictions</h3>
            <div className="space-y-2">
              {[
                { name: 'Barbados', reg: 'FSC Licensed', status: 'Active' },
                { name: 'Cayman Islands', reg: 'CIMA Registered', status: 'Active' },
                { name: 'British Virgin Islands', reg: 'BVI FSC Registered Agent', status: 'Active' },
              ].map(({ name, reg, status }) => (
                <div key={name} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <div className="font-medium text-sm text-gray-900">{name}</div>
                    <div className="text-xs text-gray-400">{reg}</div>
                  </div>
                  <span className="text-xs font-medium text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">{status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
