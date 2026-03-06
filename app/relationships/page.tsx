'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { PageHeader, JurisdictionBadge, Badge } from '@/components/ui'
import { Network, ChevronDown, ChevronRight, Building2, Users, Landmark, Users2 } from 'lucide-react'

interface RelationshipNode {
  client: { id: string; full_name: string; client_type: string; kyc_status: string }
  entities: {
    id: string; entity_name: string; entity_type: string; jurisdiction: string; status: string
    directors: { id: string; full_name: string; role: string; is_nominee: boolean; nationality: string }[]
    shareholders: { id: string; full_name: string; role: string; ownership_percentage: number; is_nominee: boolean }[]
  }[]
  trusts: { id: string; trust_name: string; jurisdiction: string; status: string; settlor_name: string; trustee_name: string }[]
}

const jurisColor: Record<string, string> = {
  'Barbados': 'border-l-blue-500',
  'Cayman Islands': 'border-l-teal-500',
  'British Virgin Islands': 'border-l-purple-500',
}

function EntityCard({ entity, expanded, onToggle }: { entity: RelationshipNode['entities'][0]; expanded: boolean; onToggle: () => void }) {
  const allPersons = [...entity.directors, ...entity.shareholders]
  const unique = allPersons.filter((p, i, arr) => arr.findIndex(x => x.id === p.id) === i)

  return (
    <div className={`bg-white rounded-xl border-l-4 ${jurisColor[entity.jurisdiction] || 'border-l-gray-300'} border border-gray-100 overflow-hidden mb-3`}>
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-gray-50/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
            <Building2 size={15} className="text-gray-500" />
          </div>
          <div className="text-left">
            <div className="font-medium text-gray-900 text-sm">{entity.entity_name}</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-gray-400">{entity.entity_type}</span>
              <JurisdictionBadge jurisdiction={entity.jurisdiction} />
              <Badge status={entity.status} size="xs" />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="text-xs text-gray-400 hidden sm:flex gap-3">
            <span className="flex items-center gap-1"><Users2 size={11} /> {entity.directors.length} dir{entity.directors.length !== 1 ? 's' : ''}</span>
            <span className="flex items-center gap-1"><Users size={11} /> {entity.shareholders.length} share</span>
          </div>
          {expanded ? <ChevronDown size={15} className="text-gray-400" /> : <ChevronRight size={15} className="text-gray-400" />}
        </div>
      </button>

      {expanded && unique.length > 0 && (
        <div className="border-t border-gray-100 px-5 py-3">
          <div className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">Officers & Owners</div>
          <div className="space-y-2">
            {unique.map(p => (
              <div key={p.id} className="flex items-center justify-between py-1.5 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                    p.role === 'Director' || p.role === 'Nominee Director' ? 'bg-blue-400' :
                    p.role === 'Shareholder' || p.role === 'Nominee Shareholder' ? 'bg-teal-400' :
                    p.role === 'UBO' ? 'bg-amber-400' : 'bg-gray-300'
                  }`} />
                  <span className="text-sm text-gray-700">{p.full_name}</span>
                  {(p as any).is_nominee && <span className="text-[9px] bg-purple-100 text-purple-600 rounded px-1.5 py-0.5 font-medium">NOMINEE</span>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">{p.role}</span>
                  {(p as any).ownership_percentage > 0 && (
                    <span className="text-xs font-medium text-teal-700 bg-teal-50 rounded px-1.5 py-0.5">{(p as any).ownership_percentage}%</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {expanded && unique.length === 0 && (
        <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-400 text-center">
          No directors or shareholders registered
        </div>
      )}
    </div>
  )
}

export default function RelationshipsPage() {
  const [nodes, setNodes] = useState<RelationshipNode[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [clientExpanded, setClientExpanded] = useState<Record<string, boolean>>({})
  const [search, setSearch] = useState('')

  useEffect(() => {
    const load = async () => {
      const sb = createClient()
      const [{ data: clients }, { data: entities }, { data: trusts }, { data: persons }] = await Promise.all([
        sb.from('clients').select('id, full_name, client_type, kyc_status').order('full_name'),
        sb.from('entities').select('id, entity_name, entity_type, jurisdiction, status, client_id'),
        sb.from('trusts').select('id, trust_name, jurisdiction, status, settlor_name, trustee_name, client_id'),
        sb.from('registry_persons').select('id, entity_id, full_name, role, is_nominee, nationality, ownership_percentage, status').eq('status', 'Active'),
      ])

      const tree: RelationshipNode[] = (clients || []).map(c => {
        const clientEntities = (entities || []).filter(e => e.client_id === c.id).map(e => ({
          ...e,
          directors: (persons || []).filter(p => p.entity_id === e.id && (p.role === 'Director' || p.role === 'Nominee Director' || p.role === 'Secretary' || p.role === 'Authorised Signatory')),
          shareholders: (persons || []).filter(p => p.entity_id === e.id && (p.role === 'Shareholder' || p.role === 'Nominee Shareholder' || p.role === 'UBO')),
        }))
        const clientTrusts = (trusts || []).filter(t => t.client_id === c.id)
        return { client: c, entities: clientEntities, trusts: clientTrusts }
      })

      setNodes(tree)
      setLoading(false)
    }
    load()
  }, [])

  const toggleClient = (id: string) => setClientExpanded(p => ({ ...p, [id]: !p[id] }))
  const toggleEntity = (id: string) => setExpanded(p => ({ ...p, [id]: !p[id] }))

  const filtered = nodes.filter(n =>
    !search ||
    n.client.full_name.toLowerCase().includes(search.toLowerCase()) ||
    n.entities.some(e => e.entity_name.toLowerCase().includes(search.toLowerCase())) ||
    n.trusts.some(t => t.trust_name.toLowerCase().includes(search.toLowerCase()))
  )

  const totalEntities = nodes.reduce((s, n) => s + n.entities.length, 0)
  const totalTrusts = nodes.reduce((s, n) => s + n.trusts.length, 0)

  return (
    <DashboardLayout>
      <PageHeader
        title="Entity Relationship Map"
        subtitle="Multi-entity relationship visualization — clients, entities, trusts, directors, and beneficial owners"
      />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center"><Users size={16} className="text-teal-700" /></div>
          <div><div className="text-xl font-semibold text-gray-900">{nodes.length}</div><div className="text-xs text-gray-400">Clients</div></div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center"><Building2 size={16} className="text-blue-700" /></div>
          <div><div className="text-xl font-semibold text-gray-900">{totalEntities}</div><div className="text-xs text-gray-400">Entities</div></div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center"><Landmark size={16} className="text-amber-600" /></div>
          <div><div className="text-xl font-semibold text-gray-900">{totalTrusts}</div><div className="text-xs text-gray-400">Trusts</div></div>
        </div>
      </div>

      {/* Search */}
      <div className="mb-5">
        <input
          type="search" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search clients, entities, trusts…"
          className="rounded-lg border border-gray-200 px-3 py-2 text-sm w-full max-w-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 text-sm">Loading relationship map…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400 text-sm">No results found.</div>
      ) : (
        <div className="space-y-4">
          {filtered.map(node => (
            <div key={node.client.id} className="bg-white rounded-xl border border-gray-100 overflow-hidden">
              {/* Client header */}
              <button
                onClick={() => toggleClient(node.client.id)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-teal-700 flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-sm font-medium">{node.client.full_name.charAt(0)}</span>
                  </div>
                  <div className="text-left">
                    <div className="font-semibold text-gray-900">{node.client.full_name}</div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-gray-400">{node.client.client_type}</span>
                      <Badge status={node.client.kyc_status} size="xs" />
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 flex-shrink-0">
                  <div className="text-xs text-gray-400 hidden sm:flex gap-4">
                    <span>{node.entities.length} entit{node.entities.length !== 1 ? 'ies' : 'y'}</span>
                    <span>{node.trusts.length} trust{node.trusts.length !== 1 ? 's' : ''}</span>
                  </div>
                  {clientExpanded[node.client.id] ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
                </div>
              </button>

              {/* Expanded content */}
              {clientExpanded[node.client.id] && (
                <div className="border-t border-gray-100 px-5 py-4">
                  {node.entities.length === 0 && node.trusts.length === 0 && (
                    <p className="text-sm text-gray-400 text-center py-4">No entities or trusts linked to this client.</p>
                  )}

                  {node.entities.length > 0 && (
                    <div className="mb-4">
                      <div className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                        <Building2 size={11} /> Corporate Entities ({node.entities.length})
                      </div>
                      {node.entities.map(e => (
                        <EntityCard
                          key={e.id}
                          entity={e}
                          expanded={!!expanded[e.id]}
                          onToggle={() => toggleEntity(e.id)}
                        />
                      ))}
                    </div>
                  )}

                  {node.trusts.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                        <Landmark size={11} /> Trusts & Foundations ({node.trusts.length})
                      </div>
                      {node.trusts.map(t => (
                        <div key={t.id} className={`bg-white rounded-xl border-l-4 ${jurisColor[t.jurisdiction] || 'border-l-gray-300'} border border-gray-100 px-5 py-3.5 mb-3`}>
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-medium text-gray-900 text-sm">{t.trust_name}</div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <JurisdictionBadge jurisdiction={t.jurisdiction} />
                                <Badge status={t.status} size="xs" />
                              </div>
                            </div>
                            <div className="text-xs text-gray-400 text-right">
                              <div>Settlor: {t.settlor_name}</div>
                              <div>Trustee: {t.trustee_name}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  )
}
