'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { Badge, JurisdictionBadge, PageHeader, Btn, Modal, Field, inputCls, selectCls, Table, Td, EmptyState, SearchInput, ConfirmDialog } from '@/components/ui'
import { Plus, Users2, Pencil, Trash2, UserCheck, UserMinus, AlertTriangle } from 'lucide-react'

type PersonRole = 'Director' | 'Shareholder' | 'Nominee Director' | 'Nominee Shareholder' | 'Secretary' | 'UBO' | 'Authorised Signatory'
type PersonStatus = 'Active' | 'Resigned' | 'Removed'

interface RegistryPerson {
  id: string
  created_at: string
  updated_at: string
  entity_id: string
  full_name: string
  role: PersonRole
  nationality: string
  address?: string
  date_of_appointment: string
  date_of_resignation?: string
  status: PersonStatus
  ownership_percentage?: number
  share_class?: string
  num_shares?: number
  id_document_type?: string
  id_document_number?: string
  id_expiry?: string
  kyc_verified: boolean
  is_nominee: boolean
  notes?: string
  // joined
  entity_name?: string
  jurisdiction?: string
}

const blank: Partial<RegistryPerson> = {
  full_name: '', role: 'Director', nationality: '', status: 'Active',
  date_of_appointment: new Date().toISOString().split('T')[0],
  kyc_verified: false, is_nominee: false, ownership_percentage: 0
}

export default function RegistryPage() {
  const [persons, setPersons] = useState<RegistryPerson[]>([])
  const [filtered, setFiltered] = useState<RegistryPerson[]>([])
  const [entities, setEntities] = useState<{ id: string; entity_name: string; jurisdiction: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [entityFilter, setEntityFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Partial<RegistryPerson>>(blank)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const load = useCallback(async () => {
    const sb = createClient()
    const [{ data: ps }, { data: ents }] = await Promise.all([
      sb.from('registry_persons').select('*, entities(entity_name, jurisdiction)').order('full_name'),
      sb.from('entities').select('id, entity_name, jurisdiction').order('entity_name'),
    ])
    const mapped = (ps || []).map((p: any) => ({
      ...p,
      entity_name: p.entities?.entity_name,
      jurisdiction: p.entities?.jurisdiction,
    }))
    setPersons(mapped)
    setEntities(ents || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    let f = [...persons]
    if (search) f = f.filter(p => p.full_name.toLowerCase().includes(search.toLowerCase()) || p.entity_name?.toLowerCase().includes(search.toLowerCase()))
    if (roleFilter) f = f.filter(p => p.role === roleFilter)
    if (statusFilter) f = f.filter(p => p.status === statusFilter)
    if (entityFilter) f = f.filter(p => p.entity_id === entityFilter)
    setFiltered(f)
  }, [persons, search, roleFilter, statusFilter, entityFilter])

  const save = async () => {
    if (!editing.full_name || !editing.entity_id) return
    setSaving(true)
    const sb = createClient()
    const { id, entity_name, jurisdiction, entities: _, ...data } = editing as any
    if (id) {
      await sb.from('registry_persons').update({ ...data, updated_at: new Date().toISOString() }).eq('id', id)
    } else {
      await sb.from('registry_persons').insert(data)
    }
    setSaving(false); setModal(false); load()
  }

  const resign = async (person: RegistryPerson) => {
    await createClient().from('registry_persons').update({
      status: 'Resigned',
      date_of_resignation: new Date().toISOString().split('T')[0],
      updated_at: new Date().toISOString()
    }).eq('id', person.id)
    load()
  }

  const doDelete = async () => {
    if (!deleteId) return
    await createClient().from('registry_persons').delete().eq('id', deleteId)
    setDeleteId(null); load()
  }

  // Alerts: KYC not verified or ID expiring soon
  const alerts = persons.filter(p => p.status === 'Active' && (!p.kyc_verified || (p.id_expiry && new Date(p.id_expiry) < new Date(Date.now() + 30 * 86400000))))

  const roleColors: Record<string, string> = {
    'Director': 'bg-blue-50 text-blue-700 border border-blue-200',
    'Nominee Director': 'bg-indigo-50 text-indigo-700 border border-indigo-200',
    'Shareholder': 'bg-teal-50 text-teal-700 border border-teal-200',
    'Nominee Shareholder': 'bg-cyan-50 text-cyan-700 border border-cyan-200',
    'Secretary': 'bg-purple-50 text-purple-700 border border-purple-200',
    'UBO': 'bg-amber-50 text-amber-700 border border-amber-200',
    'Authorised Signatory': 'bg-gray-50 text-gray-600 border border-gray-200',
  }

  return (
    <DashboardLayout>
      <PageHeader
        title="Director & Shareholder Registry"
        subtitle="Automated registry of directors, shareholders, nominees, and UBOs across all entities"
        action={<Btn onClick={() => { setEditing(blank); setModal(true) }}><Plus size={14} /> Add Person</Btn>}
      />

      {/* Alerts banner */}
      {alerts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3.5 mb-5 flex items-start gap-3">
          <AlertTriangle size={16} className="text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <div className="font-medium text-amber-800 text-sm">{alerts.length} registry record{alerts.length !== 1 ? 's' : ''} require attention</div>
            <div className="text-amber-600 text-xs mt-0.5">
              {alerts.filter(a => !a.kyc_verified).length > 0 && `${alerts.filter(a => !a.kyc_verified).length} unverified KYC · `}
              {alerts.filter(a => a.id_expiry && new Date(a.id_expiry) < new Date(Date.now() + 30 * 86400000)).length > 0 && `${alerts.filter(a => a.id_expiry && new Date(a.id_expiry) < new Date(Date.now() + 30 * 86400000)).length} ID expiring within 30 days`}
            </div>
          </div>
        </div>
      )}

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Active Directors', value: persons.filter(p => p.status === 'Active' && (p.role === 'Director' || p.role === 'Nominee Director')).length, color: 'text-blue-700' },
          { label: 'Active Shareholders', value: persons.filter(p => p.status === 'Active' && (p.role === 'Shareholder' || p.role === 'Nominee Shareholder')).length, color: 'text-teal-700' },
          { label: 'UBOs Registered', value: persons.filter(p => p.status === 'Active' && p.role === 'UBO').length, color: 'text-amber-700' },
          { label: 'KYC Unverified', value: persons.filter(p => p.status === 'Active' && !p.kyc_verified).length, color: 'text-red-600' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-100 p-4 text-center">
            <div className={`text-2xl font-semibold ${color}`}>{value}</div>
            <div className="text-xs text-gray-400 mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name or entity…" />
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Roles</option>
          <option>Director</option><option>Nominee Director</option><option>Shareholder</option>
          <option>Nominee Shareholder</option><option>Secretary</option><option>UBO</option><option>Authorised Signatory</option>
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Statuses</option>
          <option>Active</option><option>Resigned</option><option>Removed</option>
        </select>
        <select value={entityFilter} onChange={e => setEntityFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Entities</option>
          {entities.map(e => <option key={e.id} value={e.id}>{e.entity_name}</option>)}
        </select>
        <div className="ml-auto text-sm text-gray-400 self-center">{filtered.length} records</div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users2} title="No registry records found" body="Add directors and shareholders to entities to populate the registry." action={<Btn onClick={() => { setEditing(blank); setModal(true) }}><Plus size={14} /> Add Person</Btn>} />
      ) : (
        <Table head={['Name', 'Role', 'Entity', 'Jurisdiction', 'Nationality', 'Appointed', 'Ownership', 'KYC', 'Status', 'Actions']}>
          {filtered.map(p => (
            <tr key={p.id} className={`hover:bg-gray-50/50 ${p.status !== 'Active' ? 'opacity-60' : ''}`}>
              <Td>
                <div className="font-medium text-gray-900">{p.full_name}</div>
                {p.is_nominee && <span className="text-[10px] text-purple-600 font-medium">NOMINEE</span>}
              </Td>
              <Td>
                <span className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-medium ${roleColors[p.role] || 'bg-gray-100 text-gray-600'}`}>
                  {p.role}
                </span>
              </Td>
              <Td className="text-sm text-gray-700">{p.entity_name || '—'}</Td>
              <Td>{p.jurisdiction ? <JurisdictionBadge jurisdiction={p.jurisdiction} /> : <span className="text-gray-300">—</span>}</Td>
              <Td className="text-xs text-gray-500">{p.nationality || '—'}</Td>
              <Td className="text-xs text-gray-500">{p.date_of_appointment ? new Date(p.date_of_appointment).toLocaleDateString('en-GB') : '—'}</Td>
              <Td className="text-xs text-gray-500">
                {p.ownership_percentage ? `${p.ownership_percentage}%` : '—'}
                {p.share_class && <div className="text-gray-400">{p.share_class}</div>}
              </Td>
              <Td>
                {p.kyc_verified
                  ? <span className="inline-flex items-center gap-1 text-xs text-emerald-700"><UserCheck size={11} /> Verified</span>
                  : <span className="inline-flex items-center gap-1 text-xs text-red-500"><AlertTriangle size={11} /> Unverified</span>}
                {p.id_expiry && (
                  <div className={`text-[10px] mt-0.5 ${new Date(p.id_expiry) < new Date(Date.now() + 30 * 86400000) ? 'text-red-500' : 'text-gray-400'}`}>
                    Exp: {new Date(p.id_expiry).toLocaleDateString('en-GB')}
                  </div>
                )}
              </Td>
              <Td><Badge status={p.status} /></Td>
              <Td>
                <div className="flex gap-1">
                  {p.status === 'Active' && (
                    <Btn size="sm" variant="ghost" onClick={() => resign(p)} title="Record resignation">
                      <UserMinus size={13} className="text-amber-500" />
                    </Btn>
                  )}
                  <Btn size="sm" variant="ghost" onClick={() => { setEditing(p); setModal(true) }}><Pencil size={13} /></Btn>
                  <Btn size="sm" variant="ghost" onClick={() => setDeleteId(p.id)}><Trash2 size={13} className="text-red-400" /></Btn>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}

      {/* Add/Edit Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={editing.id ? 'Edit Registry Record' : 'Add Director / Shareholder'} width="max-w-3xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full Name" required>
            <input className={inputCls} value={editing.full_name || ''} onChange={e => setEditing({ ...editing, full_name: e.target.value })} />
          </Field>
          <Field label="Role" required>
            <select className={selectCls} value={editing.role || 'Director'} onChange={e => setEditing({ ...editing, role: e.target.value as any })}>
              <option>Director</option><option>Nominee Director</option><option>Shareholder</option>
              <option>Nominee Shareholder</option><option>Secretary</option><option>UBO</option><option>Authorised Signatory</option>
            </select>
          </Field>
          <Field label="Entity" required>
            <select className={selectCls} value={editing.entity_id || ''} onChange={e => setEditing({ ...editing, entity_id: e.target.value })}>
              <option value="">— Select entity —</option>
              {entities.map(e => <option key={e.id} value={e.id}>{e.entity_name} ({e.jurisdiction})</option>)}
            </select>
          </Field>
          <Field label="Status">
            <select className={selectCls} value={editing.status || 'Active'} onChange={e => setEditing({ ...editing, status: e.target.value as any })}>
              <option>Active</option><option>Resigned</option><option>Removed</option>
            </select>
          </Field>
          <Field label="Nationality">
            <input className={inputCls} value={editing.nationality || ''} onChange={e => setEditing({ ...editing, nationality: e.target.value })} />
          </Field>
          <Field label="Nominee">
            <select className={selectCls} value={editing.is_nominee ? 'true' : 'false'} onChange={e => setEditing({ ...editing, is_nominee: e.target.value === 'true' })}>
              <option value="false">No</option><option value="true">Yes — Nominee</option>
            </select>
          </Field>
          <Field label="Date of Appointment">
            <input type="date" className={inputCls} value={editing.date_of_appointment || ''} onChange={e => setEditing({ ...editing, date_of_appointment: e.target.value })} />
          </Field>
          <Field label="Date of Resignation">
            <input type="date" className={inputCls} value={editing.date_of_resignation || ''} onChange={e => setEditing({ ...editing, date_of_resignation: e.target.value })} />
          </Field>
          {(editing.role === 'Shareholder' || editing.role === 'Nominee Shareholder' || editing.role === 'UBO') && <>
            <Field label="Ownership %">
              <input type="number" step="0.01" min="0" max="100" className={inputCls} value={editing.ownership_percentage || ''} onChange={e => setEditing({ ...editing, ownership_percentage: Number(e.target.value) })} />
            </Field>
            <Field label="Share Class">
              <input className={inputCls} value={editing.share_class || ''} onChange={e => setEditing({ ...editing, share_class: e.target.value })} placeholder="e.g. Ordinary, Class A" />
            </Field>
            <Field label="Number of Shares">
              <input type="number" className={inputCls} value={editing.num_shares || ''} onChange={e => setEditing({ ...editing, num_shares: Number(e.target.value) })} />
            </Field>
          </>}
          <Field label="ID Document Type">
            <select className={selectCls} value={editing.id_document_type || ''} onChange={e => setEditing({ ...editing, id_document_type: e.target.value })}>
              <option value="">— Select —</option>
              <option>Passport</option><option>National ID</option><option>Driver's Licence</option>
            </select>
          </Field>
          <Field label="ID Document Number">
            <input className={inputCls} value={editing.id_document_number || ''} onChange={e => setEditing({ ...editing, id_document_number: e.target.value })} />
          </Field>
          <Field label="ID Expiry Date">
            <input type="date" className={inputCls} value={editing.id_expiry || ''} onChange={e => setEditing({ ...editing, id_expiry: e.target.value })} />
          </Field>
          <Field label="KYC Verified">
            <select className={selectCls} value={editing.kyc_verified ? 'true' : 'false'} onChange={e => setEditing({ ...editing, kyc_verified: e.target.value === 'true' })}>
              <option value="false">No — Pending Verification</option>
              <option value="true">Yes — KYC Verified</option>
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
          <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : editing.id ? 'Save Changes' : 'Add to Registry'}</Btn>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={doDelete} title="Delete Registry Record" message="This registry record will be permanently deleted." />
    </DashboardLayout>
  )
}
