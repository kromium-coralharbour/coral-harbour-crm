'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { Badge, JurisdictionBadge, PageHeader, Btn, Modal, Field, inputCls, selectCls, Table, Td, EmptyState, SearchInput, ConfirmDialog } from '@/components/ui'
import { Plus, Shield, Pencil, Trash2, CheckCircle2, AlertTriangle, Clock, Landmark } from 'lucide-react'
import type { ComplianceItem } from '@/lib/types'

const blank: Partial<ComplianceItem> = {
  title: '', compliance_type: 'Annual Return', jurisdiction: 'Barbados',
  due_date: '', status: 'Pending Review', currency: 'USD', reminder_sent: false
}

export default function CompliancePage() {
  const [items, setItems] = useState<(ComplianceItem & { entities?: { entity_name: string }; clients?: { full_name: string } })[]>([])
  const [filtered, setFiltered] = useState<typeof items>([])
  const [entities, setEntities] = useState<{ id: string; entity_name: string }[]>([])
  const [clients, setClients] = useState<{ id: string; full_name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [jurisFilter, setJurisFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Partial<ComplianceItem>>(blank)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [view, setView] = useState<'all' | 'trust'>('all')
  const [trusts, setTrusts] = useState<{ id: string; trust_name: string; jurisdiction: string; status: string }[]>([])

  const load = useCallback(async () => {
    const sb = createClient()
    const [{ data: ci }, { data: ents }, { data: cls }, { data: trusts_data }] = await Promise.all([
      sb.from('compliance_items').select('*, entities(entity_name), clients(full_name)').order('due_date'),
      sb.from('entities').select('id,entity_name').order('entity_name'),
      sb.from('clients').select('id,full_name').order('full_name'),
      sb.from('trusts').select('id,trust_name,jurisdiction,status').order('trust_name')
    ])
    // Auto-update statuses client-side
    const today = new Date()
    const withStatus = (ci || []).map((item: any) => {
      if (item.status === 'Compliant') return item
      const due = new Date(item.due_date)
      const daysUntil = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
      if (daysUntil < 0) return { ...item, status: 'Overdue' }
      if (daysUntil <= 30) return { ...item, status: 'Due Soon' }
      return item
    })
    setItems(withStatus)
    setEntities(ents || [])
    setClients(cls || [])
    setTrusts((trusts_data as any) || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    let f = [...items]
    if (search) f = f.filter(i => i.title.toLowerCase().includes(search.toLowerCase()))
    if (statusFilter) f = f.filter(i => i.status === statusFilter)
    if (typeFilter) f = f.filter(i => i.compliance_type === typeFilter)
    if (jurisFilter) f = f.filter(i => i.jurisdiction === jurisFilter)
    setFiltered(f)
  }, [items, search, statusFilter, typeFilter, jurisFilter])

  const markComplete = async (id: string) => {
    await createClient().from('compliance_items').update({ status: 'Compliant', completed_date: new Date().toISOString().split('T')[0] }).eq('id', id)
    load()
  }

  const save = async () => {
    setSaving(true)
    const sb = createClient()
    const { id, entities: _, clients: __, ...data } = editing as any
    if (id) {
      await sb.from('compliance_items').update({ ...data, updated_at: new Date().toISOString() }).eq('id', id)
    } else {
      await sb.from('compliance_items').insert(data)
    }
    setSaving(false); setModal(false); load()
  }

  const doDelete = async () => {
    if (!deleteId) return
    await createClient().from('compliance_items').delete().eq('id', deleteId)
    setDeleteId(null); load()
  }

  const overdueCnt = items.filter(i => i.status === 'Overdue').length
  const dueSoonCnt = items.filter(i => i.status === 'Due Soon').length
  const compliantCnt = items.filter(i => i.status === 'Compliant').length

  return (
    <DashboardLayout>
      <PageHeader
        title="Compliance"
        subtitle="Track all regulatory deadlines, filings, and KYC renewals across jurisdictions"
        action={<Btn onClick={() => { setEditing(blank); setModal(true) }}><Plus size={14} /> New Item</Btn>}
      />

      {/* View switcher */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-6 w-fit">
        {([['all', 'All Filings', Shield], ['trust', 'Trust Company View', Landmark]] as const).map(([v, label, Icon]) => (
          <button key={v} onClick={() => setView(v)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${view === v ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            <Icon size={13} />{label}
          </button>
        ))}
      </div>

      {/* Trust Company View */}
      {view === 'trust' && (
        <div className="mb-6 space-y-4">
          {/* Trust-specific filing types highlight */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3.5">
            <div className="font-medium text-amber-800 text-sm mb-1 flex items-center gap-2">
              <Landmark size={14} /> Trust Company Regulatory Obligations
            </div>
            <div className="text-amber-700 text-xs">
              The following filing types are specific to trust company administration: FATCA/CRS reporting, Beneficial Owner filings, 
              Trust deed execution compliance, and Registered Agent filings. Items below are filtered to trust-relevant types.
            </div>
          </div>

          {/* Trust-specific filings grouped by category */}
          {(['FATCA/CRS', 'Beneficial Owner Filing', 'KYC Renewal', 'Licence Renewal', 'Registered Agent Filing'] as const).map(type => {
            const typeItems = items.filter(i => i.compliance_type === type)
            const overdueCount = typeItems.filter(i => i.status === 'Overdue').length
            const dueSoonCount = typeItems.filter(i => i.status === 'Due Soon').length
            return (
              <div key={type} className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="font-medium text-sm text-gray-900">{type}</span>
                    <span className="text-gray-400 text-xs ml-2">{typeItems.length} item{typeItems.length !== 1 ? 's' : ''}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {overdueCount > 0 && <span className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded px-2 py-0.5">{overdueCount} overdue</span>}
                    {dueSoonCount > 0 && <span className="text-xs font-medium text-amber-600 bg-amber-50 border border-amber-200 rounded px-2 py-0.5">{dueSoonCount} due soon</span>}
                    {typeItems.length === 0 && <span className="text-xs text-gray-400">No items</span>}
                  </div>
                </div>
                {typeItems.length > 0 && (
                  <div className="divide-y divide-gray-50">
                    {typeItems.slice(0, 5).map(item => {
                      const due = new Date(item.due_date)
                      const daysUntil = Math.ceil((due.getTime() - Date.now()) / 86400000)
                      return (
                        <div key={item.id} className="px-5 py-3 flex items-center justify-between">
                          <div>
                            <div className="text-sm font-medium text-gray-800">{item.title}</div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <JurisdictionBadge jurisdiction={item.jurisdiction} />
                              <span className="text-xs text-gray-400">{(item as any).entities?.entity_name || (item as any).clients?.full_name || '—'}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <div className="text-right">
                              <div className={`text-xs font-medium ${daysUntil < 0 ? 'text-red-500' : daysUntil <= 30 ? 'text-amber-500' : 'text-gray-500'}`}>
                                {daysUntil < 0 ? `${Math.abs(daysUntil)}d overdue` : `${daysUntil}d`}
                              </div>
                              <div className="text-[10px] text-gray-400">{due.toLocaleDateString('en-GB')}</div>
                            </div>
                            <Badge status={item.status} size="xs" />
                            {item.status !== 'Compliant' && (
                              <Btn size="sm" variant="ghost" onClick={() => markComplete(item.id)}>
                                <CheckCircle2 size={12} className="text-emerald-500" />
                              </Btn>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Summary cards — only shown in All Filings view */}
      {view === 'all' && (
      <>{/* Summary cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-red-50 border border-red-100 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle size={18} className="text-red-500 flex-shrink-0" />
          <div>
            <div className="text-2xl font-semibold text-red-700">{overdueCnt}</div>
            <div className="text-xs text-red-500">Overdue</div>
          </div>
        </div>
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 flex items-center gap-3">
          <Clock size={18} className="text-amber-500 flex-shrink-0" />
          <div>
            <div className="text-2xl font-semibold text-amber-700">{dueSoonCnt}</div>
            <div className="text-xs text-amber-500">Due within 30 days</div>
          </div>
        </div>
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle2 size={18} className="text-emerald-500 flex-shrink-0" />
          <div>
            <div className="text-2xl font-semibold text-emerald-700">{compliantCnt}</div>
            <div className="text-xs text-emerald-500">Compliant</div>
          </div>
        </div>
      </div>
      </>) }

      <div className="flex flex-wrap gap-3 mb-5">
        <SearchInput value={search} onChange={setSearch} placeholder="Search compliance items…" />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Statuses</option>
          <option>Overdue</option><option>Due Soon</option><option>Pending Review</option><option>Compliant</option>
        </select>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Types</option>
          <option>Annual Return</option><option>Economic Substance</option><option>FATCA/CRS</option>
          <option>KYC Renewal</option><option>Licence Renewal</option><option>Beneficial Owner Filing</option>
          <option>Registered Agent Filing</option><option>Other</option>
        </select>
        <select value={jurisFilter} onChange={e => setJurisFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Jurisdictions</option>
          <option>Barbados</option><option>Cayman Islands</option><option>British Virgin Islands</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Shield} title="No compliance items" body="Add a compliance deadline or regulatory filing to track." action={<Btn onClick={() => { setEditing(blank); setModal(true) }}><Plus size={14} /> New Item</Btn>} />
      ) : (
        <Table head={['Title', 'Type', 'Jurisdiction', 'Due Date', 'Status', 'Entity / Client', 'Assigned', 'Fee', 'Actions']}>
          {filtered.map(item => {
            const due = new Date(item.due_date)
            const daysUntil = Math.ceil((due.getTime() - Date.now()) / 86400000)
            return (
              <tr key={item.id} className={`hover:bg-gray-50/50 ${item.status === 'Overdue' ? 'bg-red-50/30' : ''}`}>
                <Td><span className="font-medium text-gray-900">{item.title}</span></Td>
                <Td className="text-xs text-gray-500">{item.compliance_type}</Td>
                <Td><JurisdictionBadge jurisdiction={item.jurisdiction} /></Td>
                <Td>
                  <div className="text-sm">{due.toLocaleDateString('en-GB')}</div>
                  {item.status !== 'Compliant' && (
                    <div className={`text-xs ${daysUntil < 0 ? 'text-red-500' : daysUntil <= 30 ? 'text-amber-500' : 'text-gray-400'}`}>
                      {daysUntil < 0 ? `${Math.abs(daysUntil)}d overdue` : `${daysUntil}d remaining`}
                    </div>
                  )}
                </Td>
                <Td><Badge status={item.status} /></Td>
                <Td className="text-xs text-gray-500">
                  {(item as any).entities?.entity_name || (item as any).clients?.full_name || '—'}
                </Td>
                <Td className="text-xs text-gray-400">{item.assigned_to || '—'}</Td>
                <Td className="text-xs text-gray-500">{item.fee ? `$${Number(item.fee).toLocaleString()}` : '—'}</Td>
                <Td>
                  <div className="flex gap-1">
                    {item.status !== 'Compliant' && (
                      <Btn size="sm" variant="ghost" onClick={() => markComplete(item.id)}>
                        <CheckCircle2 size={13} className="text-emerald-500" />
                      </Btn>
                    )}
                    <Btn size="sm" variant="ghost" onClick={() => { setEditing(item); setModal(true) }}><Pencil size={13} /></Btn>
                    <Btn size="sm" variant="ghost" onClick={() => setDeleteId(item.id)}><Trash2 size={13} className="text-red-400" /></Btn>
                  </div>
                </Td>
              </tr>
            )
          })}
        </Table>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing.id ? 'Edit Compliance Item' : 'New Compliance Item'}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Field label="Title" required>
              <input className={inputCls} value={editing.title || ''} onChange={e => setEditing({ ...editing, title: e.target.value })} placeholder="e.g. Barbados IBC Annual Return 2025" />
            </Field>
          </div>
          <Field label="Compliance Type">
            <select className={selectCls} value={editing.compliance_type || 'Annual Return'} onChange={e => setEditing({ ...editing, compliance_type: e.target.value as any })}>
              <option>Annual Return</option><option>Economic Substance</option><option>FATCA/CRS</option>
              <option>KYC Renewal</option><option>Licence Renewal</option><option>Beneficial Owner Filing</option>
              <option>Registered Agent Filing</option><option>Other</option>
            </select>
          </Field>
          <Field label="Jurisdiction">
            <select className={selectCls} value={editing.jurisdiction || 'Barbados'} onChange={e => setEditing({ ...editing, jurisdiction: e.target.value as any })}>
              <option>Barbados</option><option>Cayman Islands</option><option>British Virgin Islands</option>
            </select>
          </Field>
          <Field label="Due Date" required>
            <input type="date" className={inputCls} value={editing.due_date || ''} onChange={e => setEditing({ ...editing, due_date: e.target.value })} />
          </Field>
          <Field label="Status">
            <select className={selectCls} value={editing.status || 'Pending Review'} onChange={e => setEditing({ ...editing, status: e.target.value as any })}>
              <option>Compliant</option><option>Due Soon</option><option>Overdue</option><option>Pending Review</option>
            </select>
          </Field>
          <Field label="Entity">
            <select className={selectCls} value={editing.entity_id || ''} onChange={e => setEditing({ ...editing, entity_id: e.target.value })}>
              <option value="">— None —</option>
              {entities.map(e => <option key={e.id} value={e.id}>{e.entity_name}</option>)}
            </select>
          </Field>
          <Field label="Client">
            <select className={selectCls} value={editing.client_id || ''} onChange={e => setEditing({ ...editing, client_id: e.target.value })}>
              <option value="">— None —</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </Field>
          <Field label="Trust (optional)">
            <select className={selectCls} value={editing.trust_id || ''} onChange={e => setEditing({ ...editing, trust_id: e.target.value || undefined })}>
              <option value="">— Not linked to trust —</option>
              {trusts.map(t => <option key={t.id} value={t.id}>{t.trust_name} ({t.jurisdiction})</option>)}
            </select>
          </Field>
          <Field label="Assigned To">
            <input className={inputCls} value={editing.assigned_to || ''} onChange={e => setEditing({ ...editing, assigned_to: e.target.value })} />
          </Field>
          <Field label="Filing Reference">
            <input className={inputCls} value={editing.filing_reference || ''} onChange={e => setEditing({ ...editing, filing_reference: e.target.value })} />
          </Field>
          <Field label="Fee (USD)">
            <input type="number" className={inputCls} value={editing.fee || ''} onChange={e => setEditing({ ...editing, fee: Number(e.target.value) })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Notes">
              <textarea className={inputCls} rows={2} value={editing.notes || ''} onChange={e => setEditing({ ...editing, notes: e.target.value })} />
            </Field>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-gray-100">
          <Btn variant="secondary" onClick={() => setModal(false)}>Cancel</Btn>
          <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : editing.id ? 'Save Changes' : 'Add Item'}</Btn>
        </div>
      </Modal>
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={doDelete} title="Delete Compliance Item" message="This compliance record will be permanently deleted." />
    </DashboardLayout>
  )
}
