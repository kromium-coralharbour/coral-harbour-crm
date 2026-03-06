'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { Badge, PageHeader, Btn, Modal, Field, inputCls, selectCls, Table, Td, EmptyState, SearchInput, ConfirmDialog } from '@/components/ui'
import { Plus, CheckSquare, Pencil, Trash2, CheckCircle2 } from 'lucide-react'
import type { Task } from '@/lib/types'

const blank: Partial<Task> = { title: '', status: 'Pending', priority: 'Medium', description: '' }

export default function TasksPage() {
  const [tasks, setTasks] = useState<(Task & { clients?: { full_name: string }; entities?: { entity_name: string } })[]>([])
  const [filtered, setFiltered] = useState<typeof tasks>([])
  const [clients, setClients] = useState<{ id: string; full_name: string }[]>([])
  const [entities, setEntities] = useState<{ id: string; entity_name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Partial<Task>>(blank)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const load = useCallback(async () => {
    const sb = createClient()
    const [{ data: ts }, { data: cls }, { data: ents }] = await Promise.all([
      sb.from('tasks').select('*, clients(full_name), entities(entity_name)').order('due_date', { nullsFirst: false }),
      sb.from('clients').select('id,full_name').order('full_name'),
      sb.from('entities').select('id,entity_name').order('entity_name')
    ])
    setTasks(ts || [])
    setClients(cls || [])
    setEntities(ents || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    let f = [...tasks]
    if (search) f = f.filter(t => t.title.toLowerCase().includes(search.toLowerCase()))
    if (statusFilter) f = f.filter(t => t.status === statusFilter)
    if (priorityFilter) f = f.filter(t => t.priority === priorityFilter)
    setFiltered(f)
  }, [tasks, search, statusFilter, priorityFilter])

  const markComplete = async (id: string) => {
    await createClient().from('tasks').update({ status: 'Completed', completed_at: new Date().toISOString() }).eq('id', id)
    load()
  }

  const save = async () => {
    setSaving(true)
    const sb = createClient()
    const { id, clients: _, entities: __, ...data } = editing as any
    if (id) {
      await sb.from('tasks').update({ ...data, updated_at: new Date().toISOString() }).eq('id', id)
    } else {
      await sb.from('tasks').insert(data)
    }
    setSaving(false); setModal(false); load()
  }

  const doDelete = async () => {
    if (!deleteId) return
    await createClient().from('tasks').delete().eq('id', deleteId)
    setDeleteId(null); load()
  }

  const pending = tasks.filter(t => t.status === 'Pending').length
  const inProgress = tasks.filter(t => t.status === 'In Progress').length
  const overdue = tasks.filter(t => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'Completed').length

  return (
    <DashboardLayout>
      <PageHeader
        title="Tasks"
        subtitle="Manage secretarial tasks, follow-ups, and team assignments"
        action={<Btn onClick={() => { setEditing(blank); setModal(true) }}><Plus size={14} /> New Task</Btn>}
      />

      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-white border border-gray-100 rounded-xl p-4 text-center">
          <div className="text-2xl font-semibold text-gray-900">{pending}</div>
          <div className="text-xs text-gray-400 mt-0.5">Pending</div>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 text-center">
          <div className="text-2xl font-semibold text-blue-700">{inProgress}</div>
          <div className="text-xs text-gray-400 mt-0.5">In Progress</div>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 text-center">
          <div className="text-2xl font-semibold text-red-600">{overdue}</div>
          <div className="text-xs text-gray-400 mt-0.5">Overdue</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-5">
        <SearchInput value={search} onChange={setSearch} placeholder="Search tasks…" />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Statuses</option>
          <option>Pending</option><option>In Progress</option><option>Completed</option><option>Overdue</option>
        </select>
        <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Priorities</option>
          <option>Critical</option><option>High</option><option>Medium</option><option>Low</option>
        </select>
        <div className="ml-auto text-sm text-gray-400 self-center">{filtered.length} tasks</div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={CheckSquare} title="No tasks found" body="Create a task to track work items." action={<Btn onClick={() => { setEditing(blank); setModal(true) }}><Plus size={14} /> New Task</Btn>} />
      ) : (
        <Table head={['Task', 'Priority', 'Status', 'Due', 'Assigned', 'Linked To', 'Actions']}>
          {filtered.map(t => {
            const isOverdue = t.due_date && new Date(t.due_date) < new Date() && t.status !== 'Completed'
            return (
              <tr key={t.id} className={`hover:bg-gray-50/50 ${isOverdue ? 'bg-red-50/20' : ''}`}>
                <Td>
                  <div className="font-medium text-gray-900">{t.title}</div>
                  {t.description && <div className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{t.description}</div>}
                </Td>
                <Td><Badge status={t.priority} /></Td>
                <Td><Badge status={t.status} /></Td>
                <Td className={`text-xs ${isOverdue ? 'text-red-500 font-medium' : 'text-gray-500'}`}>
                  {t.due_date ? new Date(t.due_date).toLocaleDateString('en-GB') : '—'}
                </Td>
                <Td className="text-xs text-gray-500">{t.assigned_to || '—'}</Td>
                <Td className="text-xs text-gray-500">
                  {(t as any).clients?.full_name || (t as any).entities?.entity_name || '—'}
                </Td>
                <Td>
                  <div className="flex gap-1">
                    {t.status !== 'Completed' && (
                      <Btn size="sm" variant="ghost" onClick={() => markComplete(t.id)}>
                        <CheckCircle2 size={13} className="text-emerald-500" />
                      </Btn>
                    )}
                    <Btn size="sm" variant="ghost" onClick={() => { setEditing(t); setModal(true) }}><Pencil size={13} /></Btn>
                    <Btn size="sm" variant="ghost" onClick={() => setDeleteId(t.id)}><Trash2 size={13} className="text-red-400" /></Btn>
                  </div>
                </Td>
              </tr>
            )
          })}
        </Table>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing.id ? 'Edit Task' : 'New Task'}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Field label="Task Title" required>
              <input className={inputCls} value={editing.title || ''} onChange={e => setEditing({ ...editing, title: e.target.value })} />
            </Field>
          </div>
          <Field label="Priority">
            <select className={selectCls} value={editing.priority || 'Medium'} onChange={e => setEditing({ ...editing, priority: e.target.value as any })}>
              <option>Critical</option><option>High</option><option>Medium</option><option>Low</option>
            </select>
          </Field>
          <Field label="Status">
            <select className={selectCls} value={editing.status || 'Pending'} onChange={e => setEditing({ ...editing, status: e.target.value as any })}>
              <option>Pending</option><option>In Progress</option><option>Completed</option><option>Overdue</option>
            </select>
          </Field>
          <Field label="Due Date">
            <input type="date" className={inputCls} value={editing.due_date || ''} onChange={e => setEditing({ ...editing, due_date: e.target.value })} />
          </Field>
          <Field label="Assigned To">
            <input className={inputCls} value={editing.assigned_to || ''} onChange={e => setEditing({ ...editing, assigned_to: e.target.value })} />
          </Field>
          <Field label="Client">
            <select className={selectCls} value={editing.client_id || ''} onChange={e => setEditing({ ...editing, client_id: e.target.value })}>
              <option value="">— None —</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </Field>
          <Field label="Entity">
            <select className={selectCls} value={editing.entity_id || ''} onChange={e => setEditing({ ...editing, entity_id: e.target.value })}>
              <option value="">— None —</option>
              {entities.map(e => <option key={e.id} value={e.id}>{e.entity_name}</option>)}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description">
              <textarea className={inputCls} rows={3} value={editing.description || ''} onChange={e => setEditing({ ...editing, description: e.target.value })} />
            </Field>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-gray-100">
          <Btn variant="secondary" onClick={() => setModal(false)}>Cancel</Btn>
          <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : editing.id ? 'Save Changes' : 'Create Task'}</Btn>
        </div>
      </Modal>
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={doDelete} title="Delete Task" message="This task will be permanently deleted." />
    </DashboardLayout>
  )
}
