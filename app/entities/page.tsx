'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { Badge, JurisdictionBadge, PageHeader, Btn, Modal, Field, inputCls, selectCls, Table, Td, EmptyState, SearchInput, ConfirmDialog } from '@/components/ui'
import { Plus, Building2, Pencil, Trash2 } from 'lucide-react'
import type { Entity } from '@/lib/types'

const blank: Partial<Entity> = {
  entity_name: '', entity_type: 'IBC', jurisdiction: 'Barbados',
  status: 'Active', registration_number: '', registered_address: '',
  economic_substance_required: false, currency: 'USD', notes: ''
}

export default function EntitiesPage() {
  const [entities, setEntities] = useState<(Entity & { clients?: { full_name: string } })[]>([])
  const [filtered, setFiltered] = useState<typeof entities>([])
  const [clients, setClients] = useState<{ id: string; full_name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [jurisFilter, setJurisFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Partial<Entity>>(blank)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const calcSubstanceStatus = (e: any) => {
    if (!e.economic_substance_required) return e.economic_substance_status
    if (e.economic_substance_status === 'Compliant') return 'Compliant'
    if (!e.annual_return_due) return 'Pending Review'
    const today = new Date()
    const due = new Date(e.annual_return_due)
    const daysUntil = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    if (daysUntil < 0) return 'Overdue'
    if (daysUntil <= 60) return 'Due Soon'
    return 'Compliant'
  }

  const load = useCallback(async () => {
    const sb = createClient()
    const [{ data: ents }, { data: cls }] = await Promise.all([
      sb.from('entities').select('*, clients(full_name)').order('entity_name'),
      sb.from('clients').select('id,full_name').order('full_name')
    ])
    const withAutoStatus = (ents || []).map((e: any) => ({
      ...e,
      economic_substance_status: calcSubstanceStatus(e)
    }))
    setEntities(withAutoStatus)
    setClients(cls || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    let f = [...entities]
    if (search) f = f.filter(e => e.entity_name.toLowerCase().includes(search.toLowerCase()) || e.registration_number?.includes(search))
    if (jurisFilter) f = f.filter(e => e.jurisdiction === jurisFilter)
    if (statusFilter) f = f.filter(e => e.status === statusFilter)
    setFiltered(f)
  }, [entities, search, jurisFilter, statusFilter])

  const save = async () => {
    const sb = createClient()
    const { id, clients: _, ...data } = editing as any
    if (id) {
      await sb.from('entities').update({ ...data, updated_at: new Date().toISOString() }).eq('id', id)
    } else {
      await sb.from('entities').insert(data)
    }
    setSaving(false); setModal(false); load()
  }

  const doDelete = async () => {
    if (!deleteId) return
    await createClient().from('entities').delete().eq('id', deleteId)
    setDeleteId(null); load()
  }

  return (
    <DashboardLayout>
      <PageHeader
        title="Corporate Entities"
        subtitle="Manage all incorporated entities across Barbados, Cayman Islands, and BVI"
        action={<Btn onClick={() => { setEditing(blank); setModal(true) }}><Plus size={14} /> New Entity</Btn>}
      />

      <div className="flex flex-wrap gap-3 mb-5">
        <SearchInput value={search} onChange={setSearch} placeholder="Search entities…" />
        <select value={jurisFilter} onChange={e => setJurisFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Jurisdictions</option>
          <option>Barbados</option><option>Cayman Islands</option><option>British Virgin Islands</option>
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Statuses</option>
          <option>Active</option><option>Dormant</option><option>In Liquidation</option><option>Struck Off</option><option>Pending</option>
        </select>
        <div className="ml-auto text-sm text-gray-400 self-center">{filtered.length} entities</div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Building2} title="No entities found" body="Register your first corporate entity." action={<Btn onClick={() => { setEditing(blank); setModal(true) }}><Plus size={14} /> New Entity</Btn>} />
      ) : (
        <Table head={['Entity Name', 'Type', 'Jurisdiction', 'Reg. No.', 'Status', 'Econ. Substance', 'Annual Return', 'Client', 'Actions']}>
          {filtered.map(e => (
            <tr key={e.id} className="hover:bg-gray-50/50">
              <Td><span className="font-medium text-gray-900">{e.entity_name}</span></Td>
              <Td className="text-gray-500">{e.entity_type}</Td>
              <Td><JurisdictionBadge jurisdiction={e.jurisdiction} /></Td>
              <Td className="text-gray-400 text-xs font-mono">{e.registration_number || '—'}</Td>
              <Td><Badge status={e.status} /></Td>
              <Td>
                {e.economic_substance_required
                  ? <Badge status={e.economic_substance_status || 'Pending Review'} />
                  : <span className="text-gray-300 text-xs">N/A</span>}
              </Td>
              <Td className="text-xs text-gray-500">
                {e.annual_return_due ? new Date(e.annual_return_due).toLocaleDateString('en-GB') : '—'}
              </Td>
              <Td className="text-xs text-gray-500">{(e as any).clients?.full_name || '—'}</Td>
              <Td>
                <div className="flex gap-1.5">
                  <Btn size="sm" variant="ghost" onClick={() => { setEditing(e); setModal(true) }}><Pencil size={13} /></Btn>
                  <Btn size="sm" variant="ghost" onClick={() => setDeleteId(e.id)}><Trash2 size={13} className="text-red-400" /></Btn>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing.id ? 'Edit Entity' : 'New Corporate Entity'}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Entity Name" required>
            <input className={inputCls} value={editing.entity_name || ''} onChange={e => setEditing({ ...editing, entity_name: e.target.value })} />
          </Field>
          <Field label="Entity Type">
            <select className={selectCls} value={editing.entity_type || 'IBC'} onChange={e => setEditing({ ...editing, entity_type: e.target.value as any })}>
              <option>IBC</option><option>LLC</option><option>Trust</option><option>Foundation</option><option>Exempt Company</option><option>Partnership</option>
            </select>
          </Field>
          <Field label="Jurisdiction">
            <select className={selectCls} value={editing.jurisdiction || 'Barbados'} onChange={e => setEditing({ ...editing, jurisdiction: e.target.value as any })}>
              <option>Barbados</option><option>Cayman Islands</option><option>British Virgin Islands</option>
            </select>
          </Field>
          <Field label="Status">
            <select className={selectCls} value={editing.status || 'Active'} onChange={e => setEditing({ ...editing, status: e.target.value as any })}>
              <option>Active</option><option>Dormant</option><option>In Liquidation</option><option>Struck Off</option><option>Pending</option>
            </select>
          </Field>
          <Field label="Registration Number">
            <input className={inputCls} value={editing.registration_number || ''} onChange={e => setEditing({ ...editing, registration_number: e.target.value })} />
          </Field>
          <Field label="Date of Incorporation">
            <input type="date" className={inputCls} value={editing.date_of_incorporation || ''} onChange={e => setEditing({ ...editing, date_of_incorporation: e.target.value })} />
          </Field>
          <Field label="Annual Return Due">
            <input type="date" className={inputCls} value={editing.annual_return_due || ''} onChange={e => setEditing({ ...editing, annual_return_due: e.target.value })} />
          </Field>
          <Field label="Renewal Fee (USD)">
            <input type="number" className={inputCls} value={editing.renewal_fee || ''} onChange={e => setEditing({ ...editing, renewal_fee: Number(e.target.value) })} />
          </Field>
          <Field label="Economic Substance Required">
            <select className={selectCls} value={editing.economic_substance_required ? 'true' : 'false'} onChange={e => setEditing({ ...editing, economic_substance_required: e.target.value === 'true' })}>
              <option value="false">No</option><option value="true">Yes</option>
            </select>
          </Field>
          {editing.economic_substance_required && (
            <Field label="Substance Status">
              <select className={selectCls} value={editing.economic_substance_status || 'Pending Review'} onChange={e => setEditing({ ...editing, economic_substance_status: e.target.value as any })}>
                <option>Compliant</option><option>Due Soon</option><option>Overdue</option><option>Pending Review</option>
              </select>
            </Field>
          )}
          <Field label="Client">
            <select className={selectCls} value={editing.client_id || ''} onChange={e => setEditing({ ...editing, client_id: e.target.value })}>
              <option value="">— No client linked —</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </Field>
          <Field label="Assigned Specialist">
            <input className={inputCls} value={editing.assigned_specialist || ''} onChange={e => setEditing({ ...editing, assigned_specialist: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Registered Address">
              <textarea className={inputCls} rows={2} value={editing.registered_address || ''} onChange={e => setEditing({ ...editing, registered_address: e.target.value })} />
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
          <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : editing.id ? 'Save Changes' : 'Add Entity'}</Btn>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={doDelete} title="Delete Entity" message="This entity record will be permanently deleted." />
    </DashboardLayout>
  )
}
