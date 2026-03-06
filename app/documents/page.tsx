'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { Badge, PageHeader, Btn, Modal, Field, inputCls, selectCls, Table, Td, EmptyState, SearchInput, ConfirmDialog } from '@/components/ui'
import { Plus, FileText, Pencil, Trash2, Lock, Download, Upload } from 'lucide-react'
import type { Document } from '@/lib/types'

const blank: Partial<Document> = {
  title: '', document_type: 'Other', is_confidential: true, notes: ''
}

const docIcons: Record<string, string> = {
  'Certificate of Incorporation': '🏛️', 'Trust Deed': '📜', 'KYC Document': '🪪',
  'Register of Directors': '👥', 'Register of Members': '📋', 'Annual Return': '📅',
  'Correspondence': '✉️', 'Agreement': '🤝', 'Resolution': '⚖️', 'Other': '📄'
}

export default function DocumentsPage() {
  const [docs, setDocs] = useState<(Document & { clients?: { full_name: string }; entities?: { entity_name: string } })[]>([])
  const [filtered, setFiltered] = useState<typeof docs>([])
  const [clients, setClients] = useState<{ id: string; full_name: string }[]>([])
  const [entities, setEntities] = useState<{ id: string; entity_name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Partial<Document>>(blank)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)

  const load = useCallback(async () => {
    const sb = createClient()
    const [{ data: ds }, { data: cls }, { data: ents }] = await Promise.all([
      sb.from('documents').select('*, clients(full_name), entities(entity_name)').order('created_at', { ascending: false }),
      sb.from('clients').select('id,full_name').order('full_name'),
      sb.from('entities').select('id,entity_name').order('entity_name')
    ])
    setDocs(ds || [])
    setClients(cls || [])
    setEntities(ents || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    let f = [...docs]
    if (search) f = f.filter(d => d.title.toLowerCase().includes(search.toLowerCase()))
    if (typeFilter) f = f.filter(d => d.document_type === typeFilter)
    setFiltered(f)
  }, [docs, search, typeFilter])

  const save = async () => {
    setSaving(true)
    const sb = createClient()
    let filePath = editing.file_path
    // Upload file if selected
    if (file) {
      const path = `${Date.now()}-${file.name.replace(/\s/g, '_')}`
      const { data: uploadData } = await sb.storage.from('chfs-documents').upload(path, file)
      if (uploadData) {
        filePath = uploadData.path
      }
    }
    const { id, clients: _, entities: __, ...data } = { ...editing, file_path: filePath } as any
    if (id) {
      await sb.from('documents').update({ ...data, updated_at: new Date().toISOString() }).eq('id', id)
    } else {
      await sb.from('documents').insert(data)
    }
    setSaving(false); setModal(false); setFile(null); load()
  }

  const getDownloadUrl = async (path: string) => {
    const sb = createClient()
    const { data } = await sb.storage.from('chfs-documents').createSignedUrl(path, 3600)
    if (data?.signedUrl) window.open(data.signedUrl, '_blank')
  }

  const doDelete = async () => {
    if (!deleteId) return
    await createClient().from('documents').delete().eq('id', deleteId)
    setDeleteId(null); load()
  }

  return (
    <DashboardLayout>
      <PageHeader
        title="Document Vault"
        subtitle="Secure document storage with role-based access control"
        action={<Btn onClick={() => { setEditing(blank); setFile(null); setModal(true) }}><Plus size={14} /> Upload Document</Btn>}
      />

      <div className="flex flex-wrap gap-3 mb-5">
        <SearchInput value={search} onChange={setSearch} placeholder="Search documents…" />
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option value="">All Types</option>
          {['Certificate of Incorporation','Trust Deed','KYC Document','Register of Directors','Register of Members','Annual Return','Correspondence','Agreement','Resolution','Other'].map(t => <option key={t}>{t}</option>)}
        </select>
        <div className="ml-auto text-sm text-gray-400 self-center">{filtered.length} documents</div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={FileText} title="No documents found" body="Upload your first document to the vault." action={<Btn onClick={() => { setEditing(blank); setModal(true) }}><Plus size={14} /> Upload Document</Btn>} />
      ) : (
        <Table head={['Document', 'Type', 'Client / Entity', 'Uploaded', 'Expiry', 'Confidential', 'Actions']}>
          {filtered.map(doc => (
            <tr key={doc.id} className="hover:bg-gray-50/50">
              <Td>
                <div className="flex items-center gap-2">
                  <span className="text-lg">{docIcons[doc.document_type] || '📄'}</span>
                  <span className="font-medium text-gray-900">{doc.title}</span>
                </div>
              </Td>
              <Td className="text-xs text-gray-500">{doc.document_type}</Td>
              <Td className="text-xs text-gray-500">
                {(doc as any).clients?.full_name || (doc as any).entities?.entity_name || '—'}
              </Td>
              <Td className="text-xs text-gray-400">{new Date(doc.created_at).toLocaleDateString('en-GB')}</Td>
              <Td className="text-xs text-gray-500">
                {doc.expiry_date ? (
                  <span className={new Date(doc.expiry_date) < new Date() ? 'text-red-500' : ''}>
                    {new Date(doc.expiry_date).toLocaleDateString('en-GB')}
                  </span>
                ) : '—'}
              </Td>
              <Td>{doc.is_confidential ? <Lock size={13} className="text-amber-500" /> : <span className="text-gray-300 text-xs">—</span>}</Td>
              <Td>
                <div className="flex gap-1">
                  {doc.file_path && (
                    <Btn size="sm" variant="ghost" onClick={() => getDownloadUrl(doc.file_path!)}><Download size={13} /></Btn>
                  )}
                  <Btn size="sm" variant="ghost" onClick={() => { setEditing(doc); setFile(null); setModal(true) }}><Pencil size={13} /></Btn>
                  <Btn size="sm" variant="ghost" onClick={() => setDeleteId(doc.id)}><Trash2 size={13} className="text-red-400" /></Btn>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing.id ? 'Edit Document' : 'Upload Document'}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Field label="Document Title" required>
              <input className={inputCls} value={editing.title || ''} onChange={e => setEditing({ ...editing, title: e.target.value })} />
            </Field>
          </div>
          <Field label="Document Type">
            <select className={selectCls} value={editing.document_type || 'Other'} onChange={e => setEditing({ ...editing, document_type: e.target.value as any })}>
              {['Certificate of Incorporation','Trust Deed','KYC Document','Register of Directors','Register of Members','Annual Return','Correspondence','Agreement','Resolution','Other'].map(t => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Confidential">
            <select className={selectCls} value={editing.is_confidential ? 'true' : 'false'} onChange={e => setEditing({ ...editing, is_confidential: e.target.value === 'true' })}>
              <option value="true">Yes — Restricted Access</option>
              <option value="false">No — Standard Access</option>
            </select>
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
          <Field label="Expiry Date">
            <input type="date" className={inputCls} value={editing.expiry_date || ''} onChange={e => setEditing({ ...editing, expiry_date: e.target.value })} />
          </Field>
          <Field label="Uploaded By">
            <input className={inputCls} value={editing.uploaded_by || ''} onChange={e => setEditing({ ...editing, uploaded_by: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="File Upload">
              <div className="border-2 border-dashed border-gray-200 rounded-lg p-4 text-center cursor-pointer hover:border-teal-400 transition-colors">
                <input type="file" className="hidden" id="file-upload" onChange={e => setFile(e.target.files?.[0] || null)} />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <Upload size={18} className="mx-auto mb-2 text-gray-400" />
                  <p className="text-sm text-gray-500">{file ? file.name : 'Click to upload or drag and drop'}</p>
                  <p className="text-xs text-gray-400 mt-1">PDF, DOCX, JPG up to 10MB</p>
                </label>
              </div>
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
          <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : editing.id ? 'Save Changes' : 'Upload Document'}</Btn>
        </div>
      </Modal>
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={doDelete} title="Delete Document" message="This document will be permanently deleted from the vault." />
    </DashboardLayout>
  )
}
