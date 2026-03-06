'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { StatCard, Badge, JurisdictionBadge } from '@/components/ui'
import { AlertTriangle, Clock, CheckCircle2, FileWarning, Users, Building2, Landmark, Shield } from 'lucide-react'
import Link from 'next/link'

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalClients: 0, activeEntities: 0, activeTrusts: 0,
    overdueCompliance: 0, dueSoonCompliance: 0, pendingTasks: 0,
    expiredKyc: 0, pendingKyc: 0
  })
  const [overdue, setOverdue] = useState<any[]>([])
  const [recentClients, setRecentClients] = useState<any[]>([])
  const [tasksDue, setTasksDue] = useState<any[]>([])
  const [kycAlerts, setKycAlerts] = useState<any[]>([])
  const [substanceAlerts, setSubstanceAlerts] = useState<any[]>([])
  const [registryAlerts, setRegistryAlerts] = useState<any[]>([])

  useEffect(() => {
    const load = async () => {
      const sb = createClient()
      const thirtyDays = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]
      const today = new Date().toISOString().split('T')[0]

      const [clients, entities, trusts, compliance, tasks, kycExpired, kycPending, overdueItems, recentC, taskList, kycExpiryClients, substanceItems, registryUnverified] = await Promise.all([
        sb.from('clients').select('id', { count: 'exact', head: true }),
        sb.from('entities').select('id', { count: 'exact', head: true }).eq('status', 'Active'),
        sb.from('trusts').select('id', { count: 'exact', head: true }).eq('status', 'Active'),
        sb.from('compliance_items').select('id,status', { count: 'exact' }).eq('status', 'Overdue'),
        sb.from('tasks').select('id', { count: 'exact', head: true }).in('status', ['Pending', 'In Progress']),
        sb.from('clients').select('id', { count: 'exact', head: true }).eq('kyc_status', 'Expired'),
        sb.from('clients').select('id', { count: 'exact', head: true }).eq('kyc_status', 'Pending'),
        sb.from('compliance_items').select('id,title,compliance_type,due_date,status,jurisdiction').eq('status', 'Overdue').order('due_date').limit(5),
        sb.from('clients').select('id,full_name,client_type,kyc_status').order('created_at', { ascending: false }).limit(5),
        sb.from('tasks').select('id,title,priority,due_date,status').in('status', ['Pending', 'In Progress']).order('due_date').limit(5),
        // KYC expiring within 30 days
        sb.from('clients').select('id,full_name,kyc_status,kyc_expiry').not('kyc_expiry', 'is', null).lte('kyc_expiry', thirtyDays).gte('kyc_expiry', today).order('kyc_expiry').limit(5),
        // Economic substance overdue/due soon
        sb.from('entities').select('id,entity_name,jurisdiction,economic_substance_status,annual_return_due').eq('economic_substance_required', true).in('economic_substance_status', ['Overdue', 'Due Soon']).limit(5),
        // Registry persons with unverified KYC
        sb.from('registry_persons').select('id,full_name,role,entity_id,entities(entity_name)').eq('status', 'Active').eq('kyc_verified', false).limit(5),
      ])
      setStats({
        totalClients: clients.count || 0,
        activeEntities: entities.count || 0,
        activeTrusts: trusts.count || 0,
        overdueCompliance: compliance.count || 0,
        dueSoonCompliance: 0,
        pendingTasks: tasks.count || 0,
        expiredKyc: kycExpired.count || 0,
        pendingKyc: kycPending.count || 0,
      })
      setOverdue(overdueItems.data || [])
      setRecentClients(recentC.data || [])
      setTasksDue(taskList.data || [])
      setKycAlerts(kycExpiryClients.data || [])
      setSubstanceAlerts(substanceItems.data || [])
      setRegistryAlerts((registryUnverified.data || []).map((p: any) => ({ ...p, entity_name: p.entities?.entity_name })))
    }
    load()
  }, [])

  const today = new Date()
  const daysUntil = (dateStr: string) => {
    const d = new Date(dateStr)
    return Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  }

  return (
    <DashboardLayout>
      {/* Welcome */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Overview</h1>
        <p className="text-gray-500 text-sm mt-0.5">Your fiduciary intelligence at a glance</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Clients" value={stats.totalClients} sub="Registered" color="teal" />
        <StatCard label="Active Entities" value={stats.activeEntities} sub="Across all jurisdictions" color="teal" />
        <StatCard label="Active Trusts" value={stats.activeTrusts} sub="Under administration" color="gold" />
        <StatCard label="Overdue Compliance" value={stats.overdueCompliance} sub="Require immediate action" color="red" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Pending Tasks" value={stats.pendingTasks} sub="Open items" color="gold" />
        <StatCard label="KYC Expired" value={stats.expiredKyc} sub="Need renewal" color="red" />
        <StatCard label="KYC Pending" value={stats.pendingKyc} sub="Awaiting verification" color="gold" />
        <StatCard label="Jurisdictions" value="3" sub="BB · KY · BVI" color="green" />
      </div>

      {/* Alerts + Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        {/* Overdue compliance */}
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle size={15} className="text-red-500" />
              <span className="font-medium text-sm text-gray-900">Overdue Compliance</span>
            </div>
            <Link href="/compliance" className="text-teal-700 text-xs hover:underline">View all</Link>
          </div>
          {overdue.length === 0 ? (
            <div className="flex items-center justify-center py-10 text-gray-400 text-sm">
              <CheckCircle2 size={18} className="mr-2 text-emerald-500" /> All compliance items up to date
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {overdue.map((item: any) => (
                <div key={item.id} className="px-5 py-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-gray-800">{item.title}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{item.compliance_type}</div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <JurisdictionBadge jurisdiction={item.jurisdiction} />
                    <span className="text-red-600 text-xs font-medium">
                      {Math.abs(daysUntil(item.due_date))}d overdue
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming tasks */}
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={15} className="text-amber-500" />
              <span className="font-medium text-sm text-gray-900">Upcoming Tasks</span>
            </div>
            <Link href="/tasks" className="text-teal-700 text-xs hover:underline">View all</Link>
          </div>
          {tasksDue.length === 0 ? (
            <div className="flex items-center justify-center py-10 text-gray-400 text-sm">
              <CheckCircle2 size={18} className="mr-2 text-emerald-500" /> No tasks due soon
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {tasksDue.map((t: any) => (
                <div key={t.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-gray-800 truncate">{t.title}</div>
                    {t.due_date && <div className="text-xs text-gray-400 mt-0.5">{new Date(t.due_date).toLocaleDateString('en-GB')}</div>}
                  </div>
                  <Badge status={t.priority} size="xs" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* KYC + Substance + Registry alerts */}
      {(kycAlerts.length > 0 || substanceAlerts.length > 0 || registryAlerts.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
          {/* KYC expiring soon */}
          <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <span className="font-medium text-sm text-gray-900">KYC Expiring Soon</span>
              </div>
              <Link href="/clients" className="text-teal-700 text-xs hover:underline">View all</Link>
            </div>
            {kycAlerts.length === 0 ? (
              <div className="px-5 py-4 text-xs text-gray-400">No KYC expiring within 30 days</div>
            ) : (
              <div className="divide-y divide-gray-50">
                {kycAlerts.map((c: any) => (
                  <div key={c.id} className="px-5 py-2.5 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-gray-800">{c.full_name}</div>
                      <div className="text-xs text-amber-600">Expires {new Date(c.kyc_expiry).toLocaleDateString('en-GB')}</div>
                    </div>
                    <Badge status={c.kyc_status} size="xs" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Economic substance alerts */}
          <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                <span className="font-medium text-sm text-gray-900">Economic Substance</span>
              </div>
              <Link href="/entities" className="text-teal-700 text-xs hover:underline">View all</Link>
            </div>
            {substanceAlerts.length === 0 ? (
              <div className="px-5 py-4 text-xs text-gray-400">All economic substance filings up to date</div>
            ) : (
              <div className="divide-y divide-gray-50">
                {substanceAlerts.map((e: any) => (
                  <div key={e.id} className="px-5 py-2.5 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-gray-800">{e.entity_name}</div>
                      <JurisdictionBadge jurisdiction={e.jurisdiction} />
                    </div>
                    <Badge status={e.economic_substance_status} size="xs" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Registry KYC unverified */}
          <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
                <span className="font-medium text-sm text-gray-900">Registry — KYC Gaps</span>
              </div>
              <Link href="/registry" className="text-teal-700 text-xs hover:underline">View all</Link>
            </div>
            {registryAlerts.length === 0 ? (
              <div className="px-5 py-4 text-xs text-gray-400">All registry persons KYC verified</div>
            ) : (
              <div className="divide-y divide-gray-50">
                {registryAlerts.map((p: any) => (
                  <div key={p.id} className="px-5 py-2.5 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-gray-800">{p.full_name}</div>
                      <div className="text-xs text-gray-400">{p.role} · {p.entity_name || '—'}</div>
                    </div>
                    <span className="text-xs text-red-500 font-medium">Unverified</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent clients */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users size={15} className="text-teal-700" />
            <span className="font-medium text-sm text-gray-900">Recently Added Clients</span>
          </div>
          <Link href="/clients" className="text-teal-700 text-xs hover:underline">View all</Link>
        </div>
        {recentClients.length === 0 ? (
          <div className="flex items-center justify-center py-10 text-gray-400 text-sm">No clients yet</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs text-gray-400 uppercase tracking-wide">
                  <th className="px-5 py-2.5 text-left font-medium">Name</th>
                  <th className="px-5 py-2.5 text-left font-medium">Type</th>
                  <th className="px-5 py-2.5 text-left font-medium">KYC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentClients.map((c: any) => (
                  <tr key={c.id} className="hover:bg-gray-50/50">
                    <td className="px-5 py-3">
                      <Link href={`/clients/${c.id}`} className="text-teal-700 hover:underline font-medium">{c.full_name}</Link>
                    </td>
                    <td className="px-5 py-3 text-gray-500">{c.client_type}</td>
                    <td className="px-5 py-3"><Badge status={c.kyc_status} size="xs" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
