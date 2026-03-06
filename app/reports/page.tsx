'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { PageHeader } from '@/components/ui'
import { BarChart3, Globe, Users, Shield, Building2, Landmark, FileText, TrendingUp } from 'lucide-react'

function Bar({ label, value, max, color = 'bg-teal-600' }: { label: string; value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div className="flex items-center gap-3">
      <div className="w-28 text-xs text-gray-500 truncate text-right">{label}</div>
      <div className="flex-1 bg-gray-100 rounded-full h-2">
        <div className={`${color} h-2 rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
      <div className="w-8 text-xs text-gray-700 font-medium text-right">{value}</div>
    </div>
  )
}

function StatBox({ label, value, sub, icon: Icon }: { label: string; value: string | number; sub?: string; icon: any }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center">
          <Icon size={15} className="text-teal-700" />
        </div>
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</span>
      </div>
      <div className="text-3xl font-semibold text-gray-900">{value}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
    </div>
  )
}

export default function ReportsPage() {
  const [data, setData] = useState<any>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const sb = createClient()
      const [
        { data: clients }, { data: entities }, { data: trusts },
        { data: compliance }, { data: tasks }, { data: docs }
      ] = await Promise.all([
        sb.from('clients').select('client_type,kyc_status,risk_rating,pep_status,nationality'),
        sb.from('entities').select('jurisdiction,entity_type,status,economic_substance_required'),
        sb.from('trusts').select('jurisdiction,status,trust_type'),
        sb.from('compliance_items').select('compliance_type,jurisdiction,status,fee'),
        sb.from('tasks').select('status,priority'),
        sb.from('documents').select('document_type,is_confidential'),
      ])

      const count = (arr: any[], key: string) => arr?.reduce((acc: any, item: any) => {
        acc[item[key]] = (acc[item[key]] || 0) + 1; return acc
      }, {}) || {}

      setData({
        clients: clients || [],
        entities: entities || [],
        trusts: trusts || [],
        compliance: compliance || [],
        tasks: tasks || [],
        docs: docs || [],
        // aggregates
        clientsByType: count(clients || [], 'client_type'),
        clientsByKyc: count(clients || [], 'kyc_status'),
        clientsByRisk: count(clients || [], 'risk_rating'),
        entitiesByJuris: count(entities || [], 'jurisdiction'),
        entitiesByType: count(entities || [], 'entity_type'),
        entitiesByStatus: count(entities || [], 'status'),
        trustsByJuris: count(trusts || [], 'jurisdiction'),
        complianceByType: count(compliance || [], 'compliance_type'),
        complianceByStatus: count(compliance || [], 'status'),
        complianceByJuris: count(compliance || [], 'jurisdiction'),
        tasksByStatus: count(tasks || [], 'status'),
        tasksByPriority: count(tasks || [], 'priority'),
        totalFees: (compliance || []).reduce((s: number, i: any) => s + (Number(i.fee) || 0), 0),
        pepCount: (clients || []).filter((c: any) => c.pep_status).length,
      })
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <DashboardLayout><div className="text-center py-20 text-gray-400 text-sm">Loading reports…</div></DashboardLayout>

  const maxEnt = Math.max(...Object.values(data.entitiesByJuris || {}) as number[], 1)
  const maxType = Math.max(...Object.values(data.entitiesByType || {}) as number[], 1)
  const maxComp = Math.max(...Object.values(data.complianceByType || {}) as number[], 1)

  return (
    <DashboardLayout>
      <PageHeader title="Reports & Analytics" subtitle="Portfolio overview and regulatory intelligence across all jurisdictions" />

      {/* Top KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <StatBox label="Total Clients" value={data.clients.length} sub={`${data.pepCount} PEP(s)`} icon={Users} />
        <StatBox label="Corporate Entities" value={data.entities.length} sub={`${data.entities.filter((e: any) => e.status === 'Active').length} active`} icon={Building2} />
        <StatBox label="Trusts & Foundations" value={data.trusts.length} sub={`${data.trusts.filter((t: any) => t.status === 'Active').length} active`} icon={Landmark} />
        <StatBox label="Compliance Items" value={data.compliance.length} sub={`$${data.totalFees.toLocaleString()} total fees`} icon={Shield} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        {/* Entities by Jurisdiction */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center gap-2 mb-5">
            <Globe size={15} className="text-teal-700" />
            <h3 className="font-medium text-sm text-gray-900">Entities by Jurisdiction</h3>
          </div>
          <div className="space-y-3">
            {[['Barbados', 'bg-blue-500'], ['Cayman Islands', 'bg-teal-500'], ['British Virgin Islands', 'bg-purple-500']].map(([j, c]) => (
              <Bar key={j} label={j === 'British Virgin Islands' ? 'BVI' : j} value={data.entitiesByJuris[j] || 0} max={maxEnt} color={c} />
            ))}
          </div>
          {/* Donut-style legend */}
          <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-gray-100">
            {[['Barbados', 'bg-blue-500'], ['Cayman', 'bg-teal-500'], ['BVI', 'bg-purple-500']].map(([j, c]) => (
              <div key={j} className="text-center">
                <div className={`w-2 h-2 ${c} rounded-full mx-auto mb-1`} />
                <div className="text-lg font-semibold text-gray-900">{data.entitiesByJuris[j === 'Cayman' ? 'Cayman Islands' : j === 'BVI' ? 'British Virgin Islands' : j] || 0}</div>
                <div className="text-[10px] text-gray-400">{j}</div>
              </div>
            ))}
          </div>
        </div>

        {/* KYC Status */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center gap-2 mb-5">
            <Users size={15} className="text-teal-700" />
            <h3 className="font-medium text-sm text-gray-900">Client KYC Status</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Verified', key: 'Verified', color: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
              { label: 'Pending', key: 'Pending', color: 'bg-amber-50 border-amber-200 text-amber-700' },
              { label: 'Expired', key: 'Expired', color: 'bg-red-50 border-red-200 text-red-700' },
              { label: 'Incomplete', key: 'Incomplete', color: 'bg-gray-50 border-gray-200 text-gray-600' },
            ].map(({ label, key, color }) => (
              <div key={key} className={`rounded-lg border p-3 ${color}`}>
                <div className="text-2xl font-semibold">{data.clientsByKyc[key] || 0}</div>
                <div className="text-xs mt-0.5 opacity-80">{label}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="text-xs text-gray-500 mb-2">Risk Distribution</div>
            <div className="flex gap-2">
              {['Low', 'Medium', 'High'].map(r => {
                const colors: any = { Low: 'bg-emerald-500', Medium: 'bg-amber-500', High: 'bg-red-500' }
                const total = data.clients.length || 1
                const cnt = data.clientsByRisk[r] || 0
                return (
                  <div key={r} className="flex-1">
                    <div className="flex justify-between text-xs text-gray-500 mb-1"><span>{r}</span><span>{cnt}</span></div>
                    <div className="h-1.5 bg-gray-100 rounded-full">
                      <div className={`${colors[r]} h-1.5 rounded-full`} style={{ width: `${(cnt / total) * 100}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Compliance by Type */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center gap-2 mb-5">
            <Shield size={15} className="text-teal-700" />
            <h3 className="font-medium text-sm text-gray-900">Compliance by Type</h3>
          </div>
          <div className="space-y-3">
            {Object.entries(data.complianceByType).sort(([, a]: any, [, b]: any) => b - a).map(([type, count]: any) => (
              <Bar key={type} label={type} value={count} max={maxComp} color="bg-teal-600" />
            ))}
            {Object.keys(data.complianceByType).length === 0 && (
              <p className="text-gray-400 text-sm text-center py-4">No compliance data</p>
            )}
          </div>
        </div>

        {/* Entity Types */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center gap-2 mb-5">
            <Building2 size={15} className="text-teal-700" />
            <h3 className="font-medium text-sm text-gray-900">Entity Types</h3>
          </div>
          <div className="space-y-3">
            {Object.entries(data.entitiesByType).sort(([, a]: any, [, b]: any) => b - a).map(([type, count]: any) => (
              <Bar key={type} label={type} value={count} max={maxType} color="bg-amber-500" />
            ))}
            {Object.keys(data.entitiesByType).length === 0 && (
              <p className="text-gray-400 text-sm text-center py-4">No entity data</p>
            )}
          </div>
          <div className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-2 gap-3">
            {[
              { label: 'Econ. Substance Required', value: data.entities.filter((e: any) => e.economic_substance_required).length },
              { label: 'Dormant Entities', value: data.entities.filter((e: any) => e.status === 'Dormant').length },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-50 rounded-lg p-3">
                <div className="text-xl font-semibold text-gray-900">{value}</div>
                <div className="text-xs text-gray-400 mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Compliance Status Summary + Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center gap-2 mb-5">
            <TrendingUp size={15} className="text-teal-700" />
            <h3 className="font-medium text-sm text-gray-900">Compliance Health</h3>
          </div>
          <div className="space-y-3">
            {[
              { label: 'Compliant', key: 'Compliant', color: 'bg-emerald-500' },
              { label: 'Due Soon', key: 'Due Soon', color: 'bg-amber-500' },
              { label: 'Overdue', key: 'Overdue', color: 'bg-red-500' },
              { label: 'Pending Review', key: 'Pending Review', color: 'bg-blue-400' },
            ].map(({ label, key, color }) => {
              const total = data.compliance.length || 1
              const cnt = data.complianceByStatus[key] || 0
              return (
                <div key={key} className="flex items-center gap-3">
                  <div className="w-28 text-xs text-gray-500 text-right">{label}</div>
                  <div className="flex-1 bg-gray-100 rounded-full h-2">
                    <div className={`${color} h-2 rounded-full`} style={{ width: `${(cnt / total) * 100}%` }} />
                  </div>
                  <div className="w-8 text-xs font-medium text-gray-700 text-right">{cnt}</div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center gap-2 mb-5">
            <BarChart3 size={15} className="text-teal-700" />
            <h3 className="font-medium text-sm text-gray-900">Task Summary</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Pending', key: 'Pending', c: 'text-gray-700' },
              { label: 'In Progress', key: 'In Progress', c: 'text-blue-700' },
              { label: 'Completed', key: 'Completed', c: 'text-emerald-700' },
              { label: 'Overdue', key: 'Overdue', c: 'text-red-700' },
            ].map(({ label, key, c }) => (
              <div key={key} className="bg-gray-50 rounded-lg p-3">
                <div className={`text-2xl font-semibold ${c}`}>{data.tasksByStatus[key] || 0}</div>
                <div className="text-xs text-gray-400 mt-0.5">{label}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="text-xs text-gray-500 mb-2">Priority Breakdown</div>
            <div className="flex gap-2">
              {['Critical', 'High', 'Medium', 'Low'].map(p => {
                const colors: any = { Critical: 'bg-red-600', High: 'bg-orange-500', Medium: 'bg-amber-400', Low: 'bg-gray-300' }
                return (
                  <div key={p} className="flex-1 text-center">
                    <div className={`w-full ${colors[p]} h-1.5 rounded-full mb-1`} style={{ opacity: (data.tasksByPriority[p] || 0) > 0 ? 1 : 0.2 }} />
                    <div className="text-xs font-medium text-gray-700">{data.tasksByPriority[p] || 0}</div>
                    <div className="text-[9px] text-gray-400">{p}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Documents */}
      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <div className="flex items-center gap-2 mb-4">
          <FileText size={15} className="text-teal-700" />
          <h3 className="font-medium text-sm text-gray-900">Document Vault Summary</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <div className="text-2xl font-semibold text-gray-900">{data.docs.length}</div>
            <div className="text-xs text-gray-400">Total Documents</div>
          </div>
          <div className="bg-amber-50 rounded-lg p-3 text-center">
            <div className="text-2xl font-semibold text-amber-700">{data.docs.filter((d: any) => d.is_confidential).length}</div>
            <div className="text-xs text-amber-600">Confidential</div>
          </div>
          {['KYC Document', 'Certificate of Incorporation', 'Trust Deed', 'Annual Return'].map(type => (
            <div key={type} className="bg-gray-50 rounded-lg p-3 text-center">
              <div className="text-2xl font-semibold text-gray-900">{data.docs.filter((d: any) => d.document_type === type).length}</div>
              <div className="text-[10px] text-gray-400 leading-tight">{type}</div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  )
}
