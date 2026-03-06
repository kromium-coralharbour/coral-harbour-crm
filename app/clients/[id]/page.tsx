'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { Badge, JurisdictionBadge, PepBadge, Btn } from '@/components/ui'
import { ArrowLeft, Building2, Landmark, Shield, FileText, CheckSquare, AlertTriangle } from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'

export default function ClientDetailPage() {
  const { id } = useParams()
  const [client, setClient] = useState<any>(null)
  const [entities, setEntities] = useState<any[]>([])
  const [trusts, setTrusts] = useState<any[]>([])
  const [compliance, setCompliance] = useState<any[]>([])
  const [tasks, setTasks] = useState<any[]>([])
  const [docs, setDocs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    const load = async () => {
      const sb = createClient()
      const [{ data: c }, { data: e }, { data: t }, { data: ci }, { data: tk }, { data: d }] = await Promise.all([
        sb.from('clients').select('*').eq('id', id).single(),
        sb.from('entities').select('*').eq('client_id', id).order('entity_name'),
        sb.from('trusts').select('*').eq('client_id', id).order('trust_name'),
        sb.from('compliance_items').select('*').eq('client_id', id).order('due_date'),
        sb.from('tasks').select('*').eq('client_id', id).order('due_date'),
        sb.from('documents').select('*').eq('client_id', id).order('created_at', { ascending: false }),
      ])
      setClient(c); setEntities(e || []); setTrusts(t || [])
      setCompliance(ci || []); setTasks(tk || []); setDocs(d || [])
      setLoading(false)
    }
    load()
  }, [id])

  if (loading) return (
    <DashboardLayout>
      <div className="text-center py-20 text-gray-400 text-sm">Loading…</div>
    </DashboardLayout>
  )

  if (!client) return (
    <DashboardLayout>
      <div className="text-center py-20 text-gray-500">Client not found.</div>
    </DashboardLayout>
  )

  const Section = ({ title, icon: Icon, count, children }: any) => (
    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden mb-4">
      <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
        <Icon size={14} className="text-teal-700" />
        <span className="font-medium text-sm text-gray-900">{title}</span>
        {count > 0 && <span className="ml-auto bg-gray-100 text-gray-500 text-xs rounded-full px-2 py-0.5">{count}</span>}
      </div>
      <div className="p-5">{children}</div>
    </div>
  )

  const Field = ({ label, value }: any) => value ? (
    <div>
      <div className="text-[10px] font-medium uppercase tracking-wider text-gray-400 mb-0.5">{label}</div>
      <div className="text-sm text-gray-800">{value}</div>
    </div>
  ) : null

  return (
    <DashboardLayout>
      <div className="mb-5">
        <Link href="/clients" className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-teal-700 mb-3 transition-colors">
          <ArrowLeft size={14} /> Back to Client Registry
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-teal-700 flex items-center justify-center">
              <span className="text-white font-semibold text-lg">{client.full_name.charAt(0)}</span>
            </div>
            <div>
              <h1 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                {client.full_name}
                {client.pep_status && <PepBadge />}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge status={client.kyc_status} />
                <Badge status={client.risk_rating || 'Low'} />
                <span className="text-gray-400 text-xs">{client.client_type}</span>
              </div>
            </div>
          </div>
          <Link href="/clients"><Btn variant="secondary" size="sm">Edit Profile</Btn></Link>
        </div>
      </div>

      {/* Profile */}
      <Section title="Client Profile" icon={AlertTriangle} count={0}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          <Field label="Email" value={client.email} />
          <Field label="Phone" value={client.phone} />
          <Field label="Nationality" value={client.nationality} />
          <Field label="Country of Residence" value={client.country_of_residence} />
          <Field label="Date of Birth" value={client.date_of_birth ? new Date(client.date_of_birth).toLocaleDateString('en-GB') : null} />
          <Field label="Passport Number" value={client.passport_number} />
          <Field label="KYC Expiry" value={client.kyc_expiry ? new Date(client.kyc_expiry).toLocaleDateString('en-GB') : null} />
          <Field label="Assigned Specialist" value={client.assigned_specialist} />
          <Field label="Source" value={client.source} />
        </div>
        {client.notes && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="text-[10px] font-medium uppercase tracking-wider text-gray-400 mb-1">Notes</div>
            <p className="text-sm text-gray-600">{client.notes}</p>
          </div>
        )}
      </Section>

      {/* Entities */}
      <Section title="Corporate Entities" icon={Building2} count={entities.length}>
        {entities.length === 0 ? <p className="text-sm text-gray-400">No entities linked.</p> : (
          <div className="space-y-2">
            {entities.map((e: any) => (
              <div key={e.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-sm text-gray-900">{e.entity_name}</div>
                  <div className="text-xs text-gray-400">{e.entity_type} · {e.registration_number || 'No reg. no.'}</div>
                </div>
                <div className="flex items-center gap-2">
                  <JurisdictionBadge jurisdiction={e.jurisdiction} />
                  <Badge status={e.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Trusts */}
      <Section title="Trusts & Foundations" icon={Landmark} count={trusts.length}>
        {trusts.length === 0 ? <p className="text-sm text-gray-400">No trusts linked.</p> : (
          <div className="space-y-2">
            {trusts.map((t: any) => (
              <div key={t.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-sm text-gray-900">{t.trust_name}</div>
                  <div className="text-xs text-gray-400">Settlor: {t.settlor_name} · Trustee: {t.trustee_name}</div>
                </div>
                <div className="flex items-center gap-2">
                  <JurisdictionBadge jurisdiction={t.jurisdiction} />
                  <Badge status={t.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Compliance */}
      <Section title="Compliance Items" icon={Shield} count={compliance.length}>
        {compliance.length === 0 ? <p className="text-sm text-gray-400">No compliance items.</p> : (
          <div className="space-y-2">
            {compliance.map((ci: any) => (
              <div key={ci.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-sm text-gray-900">{ci.title}</div>
                  <div className="text-xs text-gray-400">{ci.compliance_type} · Due: {new Date(ci.due_date).toLocaleDateString('en-GB')}</div>
                </div>
                <Badge status={ci.status} />
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Documents */}
      <Section title="Documents" icon={FileText} count={docs.length}>
        {docs.length === 0 ? <p className="text-sm text-gray-400">No documents.</p> : (
          <div className="space-y-2">
            {docs.map((d: any) => (
              <div key={d.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="font-medium text-sm text-gray-900">{d.title}</div>
                <div className="text-xs text-gray-400">{d.document_type}</div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Tasks */}
      <Section title="Tasks" icon={CheckSquare} count={tasks.filter((t: any) => t.status !== 'Completed').length}>
        {tasks.length === 0 ? <p className="text-sm text-gray-400">No tasks.</p> : (
          <div className="space-y-2">
            {tasks.map((t: any) => (
              <div key={t.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="font-medium text-sm text-gray-900">{t.title}</div>
                <div className="flex items-center gap-2">
                  <Badge status={t.priority} />
                  <Badge status={t.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>
    </DashboardLayout>
  )
}
