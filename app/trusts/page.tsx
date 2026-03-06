'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { Badge, JurisdictionBadge, PageHeader, Btn, Modal, Field, inputCls, selectCls, Table, Td, EmptyState, SearchInput, ConfirmDialog } from '@/components/ui'
import { Plus, Landmark, Pencil, Trash2 } from 'lucide-react'
import type { Trust } from '@/lib/types'

const blank: Partial<Trust> = {
  trust_name: '', trust_type: 'Discretionary', jurisdiction: 'Barbados',
  trustee_name: '', settlor_name: '', status: 'Active', notes: ''
}

export default function TrustsPage() {
  const [trusts, setTrusts] = useState<(Trust & { clients?: { full_name: string } })[]>([])
  const [filtered, setFiltered] = useState<typeof trusts>([])
  const [clients, setClients] = useState<{ id: string; full_name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [jurisFilter, setJurisFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Partial<Trust>>(blank)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const load = useCallback(async () => {
    const sb = createClient()
    const [{ data: ts }, { data: cls }] = await Promise.all([
      sb.from('trusts').select('*, clients(full_name)').order('trust_name'),
      sb.from('clients').select('id,full_name').order('full_name')
    ])
    setTrusts(ts || [])
    setClients(cls || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    let f = [...trusts]
    if (search) f = f.filter(t => t.trust_name.toLowerCase().includes(search.toLowerCase()) || t.settlor_name?.toLowerCase().includes(search.toLowerCase()))
    if (jurisFilter) f = f.filter(t => t.jurisdiction === jurisFilter)
    setFiltered(f)
  }, [trusts, search, jurisFilter])

  const save = async () => {
    setSaving(true)
    const sb = createClient()
    const { id, clients: _, ...data } = editing as any
    if (id) {
      await sb.from('trusts').update({ ...data, updated_at: new Date().toISOString() }).eq('id', id)
    } else {
      await sb.from('trusts').insert(data)
    }
    setSaving(false); setModal(false); load()
  }

  const doDelete = async () => {
    if (!deleteId) return
    await createClient().from('trusts').delete().eq('id', deleteId)
    setDeleteId(null); load()
  }

  return (
    <DashboardLayout>
      <PageHeader
        title="Trusts & Foundations"
        subtitle="Administer trust structures, track trustees, protectors, and settlors"
        action={<Btn onClick={() => { setEditing(blank); setModal(true) }}><Plus size={14} /> New Trust</Btn>}
      />

      <div className="flex flex-wrap gap-3 mb-5">
        <SearchInput value={search} onChange={setSearch} placeholder="Search trusts…" />
        <select value={jurisFilter} onChange={e => setJurisFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Jurisdictions</option>
          <option>Barbados</option><option>Cayman Islands</option><option>British Virgin Islands</option>
        </select>
        <div className="ml-auto text-sm text-gray-400 self-center">{filtered.length} trust{filtered.length !== 1 ? 's' : ''}</div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Landmark} title="No trusts found" body="Register your first trust or foundation." action={<Btn onClick={() => { setEditing(blank); setModal(true) }}><Plus size={14} /> New Trust</Btn>} />
      ) : (
        <Table head={['Trust Name', 'Type', 'Jurisdiction', 'Settlor', 'Trustee', 'Protector', 'Review Date', 'Status', 'Client', 'Actions']}>
          {filtered.map(t => (
            <tr key={t.id} className="hover:bg-gray-50/50">
              <Td><span className="font-medium text-gray-900">{t.trust_name}</span></Td>
              <Td className="text-gray-500 text-xs">{t.trust_type}</Td>
              <Td><JurisdictionBadge jurisdiction={t.jurisdiction} /></Td>
              <Td className="text-xs text-gray-600">{t.settlor_name}</Td>
              <Td className="text-xs text-gray-600">{t.trustee_name}</Td>
              <Td className="text-xs text-gray-400">{t.protector_name || '—'}</Td>
              <Td className="text-xs text-gray-500">{t.review_date ? new Date(t.review_date).toLocaleDateString('en-GB') : '—'}</Td>
              <Td><Badge status={t.status} /></Td>
              <Td className="text-xs text-gray-500">{(t as any).clients?.full_name || '—'}</Td>
              <Td>
                <div className="flex gap-1.5">
                  <Btn size="sm" variant="ghost" onClick={() => { setEditing(t); setModal(true) }}><Pencil size={13} /></Btn>
                  <Btn size="sm" variant="ghost" onClick={() => setDeleteId(t.id)}><Trash2 size={13} className="text-red-400" /></Btn>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing.id ? 'Edit Trust' : 'New Trust / Foundation'}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Trust Name" required>
            <input className={inputCls} value={editing.trust_name || ''} onChange={e => setEditing({ ...editing, trust_name: e.target.value })} />
          </Field>
          <Field label="Trust Type">
            <select className={selectCls} value={editing.trust_type || 'Discretionary'} onChange={e => setEditing({ ...editing, trust_type: e.target.value })}>
              <option>Discretionary</option><option>Fixed</option><option>Charitable</option><option>Purpose</option><option>Foundation</option><option>STAR Trust</option>
            </select>
          </Field>
          <Field label="Jurisdiction">
            <select className={selectCls} value={editing.jurisdiction || 'Barbados'} onChange={e => setEditing({ ...editing, jurisdiction: e.target.value as any })}>
              <option>Barbados</option><option>Cayman Islands</option><option>British Virgin Islands</option>
            </select>
          </Field>
          <Field label="Status">
            <select className={selectCls} value={editing.status || 'Active'} onChange={e => setEditing({ ...editing, status: e.target.value as any })}>
              <option>Active</option><option>Pending</option><option>Terminated</option><option>Suspended</option>
            </select>
          </Field>
          <Field label="Settlor Name" required>
            <input className={inputCls} value={editing.settlor_name || ''} onChange={e => setEditing({ ...editing, settlor_name: e.target.value })} />
          </Field>
          <Field label="Trustee Name" required>
            <input className={inputCls} value={editing.trustee_name || ''} onChange={e => setEditing({ ...editing, trustee_name: e.target.value })} />
          </Field>
          <Field label="Protector Name">
            <input className={inputCls} value={editing.protector_name || ''} onChange={e => setEditing({ ...editing, protector_name: e.target.value })} />
          </Field>
          <Field label="Date Settled">
            <input type="date" className={inputCls} value={editing.date_settled || ''} onChange={e => setEditing({ ...editing, date_settled: e.target.value })} />
          </Field>
          <Field label="Review Date">
            <input type="date" className={inputCls} value={editing.review_date || ''} onChange={e => setEditing({ ...editing, review_date: e.target.value })} />
          </Field>
          <Field label="Client">
            <select className={selectCls} value={editing.client_id || ''} onChange={e => setEditing({ ...editing, client_id: e.target.value })}>
              <option value="">— No client linked —</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Notes">
              <textarea className={inputCls} rows={3} value={editing.notes || ''} onChange={e => setEditing({ ...editing, notes: e.target.value })} />
            </Field>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-gray-100">
          <Btn variant="secondary" onClick={() => setModal(false)}>Cancel</Btn>
          <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : editing.id ? 'Save Changes' : 'Add Trust'}</Btn>
        </div>
      </Modal>
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={doDelete} title="Delete Trust" message="This trust record will be permanently deleted." />
    </DashboardLayout>
  )
}
