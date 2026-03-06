'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { Badge, PepBadge, PageHeader, Btn, Modal, Field, inputCls, selectCls, Table, Td, EmptyState, SearchInput, ConfirmDialog } from '@/components/ui'
import { Plus, Users, Pencil, Trash2, Eye, UserCheck } from 'lucide-react'
import type { Client } from '@/lib/types'
import Link from 'next/link'

const blank: Partial<Client> = {
  full_name: '', client_type: 'Individual', email: '', phone: '',
  nationality: '', country_of_residence: '', kyc_status: 'Pending',
  risk_rating: 'Low', pep_status: false, assigned_specialist: '', notes: '', source: ''
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [filtered, setFiltered] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [kycFilter, setKycFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Partial<Client>>(blank)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const sb = createClient()
    const { data } = await sb.from('clients').select('*').order('full_name')
    setClients(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    let f = [...clients]
    if (search) f = f.filter(c => c.full_name.toLowerCase().includes(search.toLowerCase()) || c.email?.toLowerCase().includes(search.toLowerCase()))
    if (kycFilter) f = f.filter(c => c.kyc_status === kycFilter)
    if (typeFilter) f = f.filter(c => c.client_type === typeFilter)
    setFiltered(f)
  }, [clients, search, kycFilter, typeFilter])

  const openNew = () => { setEditing(blank); setModal(true); setError('') }
  const openEdit = (c: Client) => { setEditing(c); setModal(true); setError('') }

  const save = async () => {
    if (!editing.full_name) { setError('Full name is required'); return }
    setSaving(true)
    const sb = createClient()
    if (editing.id) {
      await sb.from('clients').update({ ...editing, updated_at: new Date().toISOString() }).eq('id', editing.id)
    } else {
      await sb.from('clients').insert(editing)
    }
    setSaving(false)
    setModal(false)
    load()
  }

  const doDelete = async () => {
    if (!deleteId) return
    const sb = createClient()
    await sb.from('clients').delete().eq('id', deleteId)
    setDeleteId(null)
    load()
  }

  return (
    <DashboardLayout>
      <PageHeader
        title="Client Registry"
        subtitle="Manage clients, KYC status, and beneficial ownership records"
        action={<Btn onClick={openNew}><Plus size={14} /> Add Client</Btn>}
      />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <SearchInput value={search} onChange={setSearch} placeholder="Search clients…" />
        <select value={kycFilter} onChange={e => setKycFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All KYC Status</option>
          <option>Verified</option><option>Pending</option><option>Expired</option><option>Incomplete</option>
        </select>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Types</option>
          <option>Individual</option><option>Corporate</option><option>Family Office</option><option>Private Equity</option>
        </select>
        <div className="ml-auto text-sm text-gray-400 self-center">{filtered.length} client{filtered.length !== 1 ? 's' : ''}</div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title="No clients found" body="Add your first client or adjust your search filters." action={<Btn onClick={openNew}><Plus size={14} /> Add Client</Btn>} />
      ) : (
        <Table head={['Name', 'Type', 'KYC Status', 'Risk', 'PEP', 'Specialist', 'Actions']}>
          {filtered.map(c => (
            <tr key={c.id} className="hover:bg-gray-50/50 transition-colors">
              <Td>
                <Link href={`/clients/${c.id}`} className="text-teal-700 hover:underline font-medium">{c.full_name}</Link>
                {c.email && <div className="text-xs text-gray-400">{c.email}</div>}
              </Td>
              <Td className="text-gray-500">{c.client_type}</Td>
              <Td><Badge status={c.kyc_status} /></Td>
              <Td><Badge status={c.risk_rating || 'Low'} /></Td>
              <Td>{c.pep_status ? <PepBadge /> : <span className="text-gray-300 text-xs">—</span>}</Td>
              <Td className="text-gray-500 text-xs">{c.assigned_specialist || '—'}</Td>
              <Td>
                <div className="flex items-center gap-1.5">
                  <Link href={`/clients/${c.id}`}><Btn size="sm" variant="ghost"><Eye size={13} /></Btn></Link>
                  <Btn size="sm" variant="ghost" onClick={() => openEdit(c)}><Pencil size={13} /></Btn>
                  <Btn size="sm" variant="ghost" onClick={() => setDeleteId(c.id)}><Trash2 size={13} className="text-red-400" /></Btn>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}

      {/* Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={editing.id ? 'Edit Client' : 'New Client'}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full Name" required>
            <input className={inputCls} value={editing.full_name || ''} onChange={e => setEditing({ ...editing, full_name: e.target.value })} />
          </Field>
          <Field label="Client Type">
            <select className={selectCls} value={editing.client_type || 'Individual'} onChange={e => setEditing({ ...editing, client_type: e.target.value as any })}>
              <option>Individual</option><option>Corporate</option><option>Family Office</option><option>Private Equity</option>
            </select>
          </Field>
          <Field label="Email">
            <input type="email" className={inputCls} value={editing.email || ''} onChange={e => setEditing({ ...editing, email: e.target.value })} />
          </Field>
          <Field label="Phone">
            <input className={inputCls} value={editing.phone || ''} onChange={e => setEditing({ ...editing, phone: e.target.value })} />
          </Field>
          <Field label="Nationality">
            <input className={inputCls} value={editing.nationality || ''} onChange={e => setEditing({ ...editing, nationality: e.target.value })} />
          </Field>
          <Field label="Country of Residence">
            <input className={inputCls} value={editing.country_of_residence || ''} onChange={e => setEditing({ ...editing, country_of_residence: e.target.value })} />
          </Field>
          <Field label="Date of Birth">
            <input type="date" className={inputCls} value={editing.date_of_birth || ''} onChange={e => setEditing({ ...editing, date_of_birth: e.target.value })} />
          </Field>
          <Field label="Passport Number">
            <input className={inputCls} value={editing.passport_number || ''} onChange={e => setEditing({ ...editing, passport_number: e.target.value })} />
          </Field>
          <Field label="KYC Status">
            <select className={selectCls} value={editing.kyc_status || 'Pending'} onChange={e => setEditing({ ...editing, kyc_status: e.target.value as any })}>
              <option>Verified</option><option>Pending</option><option>Expired</option><option>Incomplete</option>
            </select>
          </Field>
          <Field label="KYC Expiry">
            <input type="date" className={inputCls} value={editing.kyc_expiry || ''} onChange={e => setEditing({ ...editing, kyc_expiry: e.target.value })} />
          </Field>
          <Field label="Risk Rating">
            <select className={selectCls} value={editing.risk_rating || 'Low'} onChange={e => setEditing({ ...editing, risk_rating: e.target.value as any })}>
              <option>Low</option><option>Medium</option><option>High</option>
            </select>
          </Field>
          <Field label="PEP Status">
            <select className={selectCls} value={editing.pep_status ? 'true' : 'false'} onChange={e => setEditing({ ...editing, pep_status: e.target.value === 'true' })}>
              <option value="false">Not PEP</option><option value="true">PEP — Politically Exposed</option>
            </select>
          </Field>
          <Field label="Assigned Specialist">
            <input className={inputCls} value={editing.assigned_specialist || ''} onChange={e => setEditing({ ...editing, assigned_specialist: e.target.value })} />
          </Field>
          <Field label="Source">
            <input className={inputCls} value={editing.source || ''} onChange={e => setEditing({ ...editing, source: e.target.value })} placeholder="Referral, Direct, etc." />
          </Field>
          <Field label="Notes" ><textarea className={inputCls} rows={3} value={editing.notes || ''} onChange={e => setEditing({ ...editing, notes: e.target.value })} /></Field>
        </div>
        {error && <p className="text-red-600 text-xs mt-3">{error}</p>}
        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-gray-100">
          <Btn variant="secondary" onClick={() => setModal(false)}>Cancel</Btn>
          <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : editing.id ? 'Save Changes' : 'Add Client'}</Btn>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={doDelete} title="Delete Client" message="This will permanently delete the client and cannot be undone. Associated entities and compliance items will be unlinked." />
    </DashboardLayout>
  )
}
