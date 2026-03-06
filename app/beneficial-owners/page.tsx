'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { Badge, JurisdictionBadge, PageHeader, Btn, Modal, Field, inputCls, selectCls, Table, Td, EmptyState, SearchInput, ConfirmDialog } from '@/components/ui'
import { Plus, Users, Pencil, Trash2, AlertTriangle, ShieldCheck, ShieldAlert } from 'lucide-react'

interface BeneficialOwner {
  id: string
  created_at: string
  client_id: string
  entity_id?: string
  full_name: string
  nationality: string
  ownership_percentage: number
  role: string
  kyc_status: 'Verified' | 'Pending' | 'Expired' | 'Incomplete'
  kyc_expiry?: string
  date_of_birth?: string
  passport_number?: string
  address?: string
  pep_status: boolean
  source_of_wealth?: string
  notes?: string
  // joined
  client_name?: string
  entity_name?: string
  jurisdiction?: string
}

const blank: Partial<BeneficialOwner> = {
  full_name: '', nationality: '', ownership_percentage: 0,
  role: 'Ultimate Beneficial Owner', kyc_status: 'Pending', pep_status: false
}

export default function BeneficialOwnersPage() {
  const [owners, setOwners] = useState<BeneficialOwner[]>([])
  const [filtered, setFiltered] = useState<BeneficialOwner[]>([])
  const [clients, setClients] = useState<{ id: string; full_name: string }[]>([])
  const [entities, setEntities] = useState<{ id: string; entity_name: string; jurisdiction: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [kycFilter, setKycFilter] = useState('')
  const [pepFilter, setPepFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Partial<BeneficialOwner>>(blank)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const load = useCallback(async () => {
    const sb = createClient()
    const [{ data: bos }, { data: cls }, { data: ents }] = await Promise.all([
      sb.from('beneficial_owners').select('*, clients(full_name), entities(entity_name, jurisdiction)').order('full_name'),
      sb.from('clients').select('id, full_name').order('full_name'),
      sb.from('entities').select('id, entity_name, jurisdiction').order('entity_name'),
    ])
    const mapped = (bos || []).map((b: any) => ({
      ...b,
      client_name: b.clients?.full_name,
      entity_name: b.entities?.entity_name,
      jurisdiction: b.entities?.jurisdiction,
    }))
    // Auto-flag expired KYC
    const today = new Date()
    const withStatus = mapped.map((b: any) => {
      if (b.kyc_expiry && new Date(b.kyc_expiry) < today && b.kyc_status !== 'Expired') {
        return { ...b, kyc_status: 'Expired' }
      }
      return b
    })
    setOwners(withStatus)
    setClients(cls || [])
    setEntities(ents || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    let f = [...owners]
    if (search) f = f.filter(b =>
      b.full_name.toLowerCase().includes(search.toLowerCase()) ||
      b.client_name?.toLowerCase().includes(search.toLowerCase()) ||
      b.entity_name?.toLowerCase().includes(search.toLowerCase())
    )
    if (kycFilter) f = f.filter(b => b.kyc_status === kycFilter)
    if (pepFilter === 'pep') f = f.filter(b => b.pep_status)
    if (pepFilter === 'non-pep') f = f.filter(b => !b.pep_status)
    setFiltered(f)
  }, [owners, search, kycFilter, pepFilter])

  const save = async () => {
    if (!editing.full_name || !editing.client_id) return
    setSaving(true)
    const sb = createClient()
    const { id, client_name, entity_name, jurisdiction, clients: _c, entities: _e, ...data } = editing as any
    if (id) {
      await sb.from('beneficial_owners').update(data).eq('id', id)
    } else {
      await sb.from('beneficial_owners').insert(data)
    }
    setSaving(false); setModal(false); load()
  }

  const doDelete = async () => {
    if (!deleteId) return
    await createClient().from('beneficial_owners').delete().eq('id', deleteId)
    setDeleteId(null); load()
  }

  // KYC alerts: expired or expiring in 30 days
  const kycAlerts = owners.filter(b =>
    b.kyc_status === 'Expired' ||
    b.kyc_status === 'Pending' ||
    (b.kyc_expiry && new Date(b.kyc_expiry) < new Date(Date.now() + 30 * 86400000))
  )

  const totalOwnership = (entityId: string) =>
    owners.filter(b => b.entity_id === entityId).reduce((s, b) => s + (b.ownership_percentage || 0), 0)

  return (
    <DashboardLayout>
      <PageHeader
        title="Beneficial Owner Registry"
        subtitle="Track ultimate beneficial owners (UBOs), ownership percentages, and KYC verification status"
        action={<Btn onClick={() => { setEditing(blank); setModal(true) }}><Plus size={14} /> Add Beneficial Owner</Btn>}
      />

      {/* KYC Alert Banner */}
      {kycAlerts.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-3.5 mb-5 flex items-start gap-3">
          <ShieldAlert size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <div className="font-medium text-red-800 text-sm">
              {kycAlerts.length} beneficial owner{kycAlerts.length !== 1 ? 's' : ''} with KYC issues
            </div>
            <div className="text-red-600 text-xs mt-0.5">
              {owners.filter(b => b.kyc_status === 'Expired').length > 0 && `${owners.filter(b => b.kyc_status === 'Expired').length} expired · `}
              {owners.filter(b => b.kyc_status === 'Pending').length > 0 && `${owners.filter(b => b.kyc_status === 'Pending').length} pending verification · `}
              Regulatory filings may be at risk
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Total UBOs', value: owners.length, color: 'text-gray-900' },
          { label: 'KYC Verified', value: owners.filter(b => b.kyc_status === 'Verified').length, color: 'text-emerald-700' },
          { label: 'KYC Pending / Expired', value: owners.filter(b => b.kyc_status === 'Pending' || b.kyc_status === 'Expired').length, color: 'text-red-600' },
          { label: 'PEP Flagged', value: owners.filter(b => b.pep_status).length, color: 'text-amber-700' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-100 p-4 text-center">
            <div className={`text-2xl font-semibold ${color}`}>{value}</div>
            <div className="text-xs text-gray-400 mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name, client, entity…" />
        <select value={kycFilter} onChange={e => setKycFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All KYC Statuses</option>
          <option>Verified</option><option>Pending</option><option>Expired</option><option>Incomplete</option>
        </select>
        <select value={pepFilter} onChange={e => setPepFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All</option>
          <option value="pep">PEP Only</option>
          <option value="non-pep">Non-PEP Only</option>
        </select>
        <div className="ml-auto text-sm text-gray-400 self-center">{filtered.length} records</div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No beneficial owners found"
          body="Add UBOs to clients and entities to satisfy regulatory reporting requirements."
          action={<Btn onClick={() => { setEditing(blank); setModal(true) }}><Plus size={14} /> Add Beneficial Owner</Btn>}
        />
      ) : (
        <Table head={['Name', 'Role', 'Client', 'Entity', 'Jurisdiction', 'Ownership %', 'Nationality', 'KYC Status', 'KYC Expiry', 'PEP', 'Actions']}>
          {filtered.map(b => {
            const kycExpiringSoon = b.kyc_expiry && new Date(b.kyc_expiry) < new Date(Date.now() + 30 * 86400000) && b.kyc_status === 'Verified'
            return (
              <tr key={b.id} className="hover:bg-gray-50/50">
                <Td>
                  <div className="font-medium text-gray-900">{b.full_name}</div>
                  {b.pep_status && (
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-red-600 bg-red-50 border border-red-200 rounded px-1.5 py-0.5 mt-0.5">
                      PEP
                    </span>
                  )}
                </Td>
                <Td className="text-xs text-gray-600">{b.role}</Td>
                <Td className="text-sm text-gray-700">{b.client_name || '—'}</Td>
                <Td className="text-sm text-gray-700">{b.entity_name || '—'}</Td>
                <Td>{b.jurisdiction ? <JurisdictionBadge jurisdiction={b.jurisdiction} /> : <span className="text-gray-300 text-xs">—</span>}</Td>
                <Td>
                  {b.ownership_percentage > 0 ? (
                    <div>
                      <span className="font-medium text-teal-700">{b.ownership_percentage}%</span>
                      {b.entity_id && (
                        <div className="text-[10px] text-gray-400">
                          {totalOwnership(b.entity_id).toFixed(1)}% total
                        </div>
                      )}
                    </div>
                  ) : '—'}
                </Td>
                <Td className="text-xs text-gray-500">{b.nationality || '—'}</Td>
                <Td>
                  <div className="flex items-center gap-1">
                    {b.kyc_status === 'Verified'
                      ? <ShieldCheck size={12} className="text-emerald-500" />
                      : <ShieldAlert size={12} className="text-red-400" />}
                    <Badge status={b.kyc_status} size="xs" />
                  </div>
                </Td>
                <Td>
                  {b.kyc_expiry ? (
                    <span className={`text-xs ${kycExpiringSoon || b.kyc_status === 'Expired' ? 'text-red-500 font-medium' : 'text-gray-500'}`}>
                      {new Date(b.kyc_expiry).toLocaleDateString('en-GB')}
                      {kycExpiringSoon && <span className="block text-[10px] text-amber-500">Expiring soon</span>}
                    </span>
                  ) : <span className="text-gray-300 text-xs">—</span>}
                </Td>
                <Td>
                  {b.pep_status
                    ? <span className="text-xs font-bold text-red-600">YES</span>
                    : <span className="text-xs text-gray-400">No</span>}
                </Td>
                <Td>
                  <div className="flex gap-1">
                    <Btn size="sm" variant="ghost" onClick={() => { setEditing(b); setModal(true) }}><Pencil size={13} /></Btn>
                    <Btn size="sm" variant="ghost" onClick={() => setDeleteId(b.id)}><Trash2 size={13} className="text-red-400" /></Btn>
                  </div>
                </Td>
              </tr>
            )
          })}
        </Table>
      )}

      {/* Add / Edit Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={editing.id ? 'Edit Beneficial Owner' : 'Add Beneficial Owner'} width="max-w-3xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full Name" required>
            <input className={inputCls} value={editing.full_name || ''} onChange={e => setEditing({ ...editing, full_name: e.target.value })} />
          </Field>
          <Field label="Role">
            <select className={selectCls} value={editing.role || 'Ultimate Beneficial Owner'} onChange={e => setEditing({ ...editing, role: e.target.value })}>
              <option>Ultimate Beneficial Owner</option>
              <option>Controlling Person</option>
              <option>Senior Managing Official</option>
              <option>Settlor</option>
              <option>Beneficiary</option>
            </select>
          </Field>
          <Field label="Client" required>
            <select className={selectCls} value={editing.client_id || ''} onChange={e => setEditing({ ...editing, client_id: e.target.value })}>
              <option value="">— Select client —</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </Field>
          <Field label="Entity (optional)">
            <select className={selectCls} value={editing.entity_id || ''} onChange={e => setEditing({ ...editing, entity_id: e.target.value || undefined })}>
              <option value="">— Not linked to entity —</option>
              {entities.map(e => <option key={e.id} value={e.id}>{e.entity_name} ({e.jurisdiction})</option>)}
            </select>
          </Field>
          <Field label="Ownership %">
            <input type="number" step="0.01" min="0" max="100" className={inputCls}
              value={editing.ownership_percentage ?? ''} onChange={e => setEditing({ ...editing, ownership_percentage: Number(e.target.value) })} />
          </Field>
          <Field label="Nationality">
            <input className={inputCls} value={editing.nationality || ''} onChange={e => setEditing({ ...editing, nationality: e.target.value })} />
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
          <Field label="KYC Expiry Date">
            <input type="date" className={inputCls} value={editing.kyc_expiry || ''} onChange={e => setEditing({ ...editing, kyc_expiry: e.target.value })} />
          </Field>
          <Field label="PEP Status">
            <select className={selectCls} value={editing.pep_status ? 'true' : 'false'} onChange={e => setEditing({ ...editing, pep_status: e.target.value === 'true' })}>
              <option value="false">No — Not Politically Exposed</option>
              <option value="true">Yes — Politically Exposed Person</option>
            </select>
          </Field>
          <Field label="Source of Wealth">
            <select className={selectCls} value={editing.source_of_wealth || ''} onChange={e => setEditing({ ...editing, source_of_wealth: e.target.value })}>
              <option value="">— Select —</option>
              <option>Business Income</option><option>Employment</option><option>Inheritance</option>
              <option>Investment Returns</option><option>Real Estate</option><option>Other</option>
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Residential Address">
              <textarea className={inputCls} rows={2} value={editing.address || ''} onChange={e => setEditing({ ...editing, address: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Notes">
              <textarea className={inputCls} rows={2} value={editing.notes || ''} onChange={e => setEditing({ ...editing, notes: e.target.value })} />
            </Field>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-gray-100">
          <Btn variant="secondary" onClick={() => setModal(false)}>Cancel</Btn>
          <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : editing.id ? 'Save Changes' : 'Add Beneficial Owner'}</Btn>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={doDelete}
        title="Remove Beneficial Owner" message="This beneficial owner record will be permanently deleted." />
    </DashboardLayout>
  )
}
