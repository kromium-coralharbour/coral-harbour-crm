export type Jurisdiction = 'Barbados' | 'Cayman Islands' | 'British Virgin Islands'
export type EntityType = 'IBC' | 'LLC' | 'Trust' | 'Foundation' | 'Exempt Company' | 'Partnership'
export type EntityStatus = 'Active' | 'Dormant' | 'In Liquidation' | 'Struck Off' | 'Pending'
export type ClientType = 'Individual' | 'Corporate' | 'Family Office' | 'Private Equity'
export type KYCStatus = 'Verified' | 'Pending' | 'Expired' | 'Incomplete'
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed' | 'Overdue'
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical'
export type TrustStatus = 'Active' | 'Pending' | 'Terminated' | 'Suspended'
export type DocumentType = 'Certificate of Incorporation' | 'Trust Deed' | 'KYC Document' | 'Register of Directors' | 'Register of Members' | 'Annual Return' | 'Correspondence' | 'Agreement' | 'Resolution' | 'Other'
export type ComplianceType = 'Annual Return' | 'Economic Substance' | 'FATCA/CRS' | 'KYC Renewal' | 'Licence Renewal' | 'Beneficial Owner Filing' | 'Registered Agent Filing' | 'Other'
export type ComplianceStatus = 'Compliant' | 'Due Soon' | 'Overdue' | 'Pending Review'
export type UserRole = 'Admin' | 'Fiduciary Specialist' | 'Compliance Officer' | 'Corporate Administrator' | 'Read Only'

export interface Client {
  id: string
  created_at: string
  updated_at: string
  full_name: string
  client_type: ClientType
  email: string
  phone?: string
  nationality?: string
  country_of_residence?: string
  date_of_birth?: string
  passport_number?: string
  kyc_status: KYCStatus
  kyc_expiry?: string
  risk_rating?: 'Low' | 'Medium' | 'High'
  pep_status: boolean
  assigned_specialist?: string
  notes?: string
  tags?: string[]
  source?: string
}

export interface BeneficialOwner {
  id: string
  created_at: string
  client_id: string
  entity_id?: string
  full_name: string
  nationality: string
  ownership_percentage?: number
  role: string
  kyc_status: KYCStatus
  kyc_expiry?: string
  notes?: string
}

export interface Entity {
  id: string
  created_at: string
  updated_at: string
  entity_name: string
  entity_type: EntityType
  jurisdiction: Jurisdiction
  registration_number?: string
  date_of_incorporation?: string
  registered_address?: string
  status: EntityStatus
  client_id: string
  client?: Client
  economic_substance_required: boolean
  economic_substance_status?: ComplianceStatus
  annual_return_due?: string
  renewal_fee?: number
  currency?: string
  assigned_specialist?: string
  notes?: string
}

export interface Trust {
  id: string
  created_at: string
  updated_at: string
  trust_name: string
  trust_type: string
  jurisdiction: Jurisdiction
  date_settled?: string
  trustee_name: string
  protector_name?: string
  settlor_name: string
  status: TrustStatus
  client_id: string
  client?: Client
  review_date?: string
  notes?: string
}

export interface Document {
  id: string
  created_at: string
  updated_at: string
  title: string
  document_type: DocumentType
  file_path?: string
  file_size?: number
  mime_type?: string
  client_id?: string
  entity_id?: string
  trust_id?: string
  uploaded_by?: string
  expiry_date?: string
  is_confidential: boolean
  notes?: string
  tags?: string[]
}

export interface ComplianceItem {
  id: string
  created_at: string
  updated_at: string
  title: string
  compliance_type: ComplianceType
  jurisdiction: Jurisdiction
  entity_id?: string
  trust_id?: string
  client_id?: string
  entity?: Entity
  due_date: string
  completed_date?: string
  status: ComplianceStatus
  assigned_to?: string
  filing_reference?: string
  fee?: number
  currency?: string
  notes?: string
  reminder_sent: boolean
}

export interface Task {
  id: string
  created_at: string
  updated_at: string
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  assigned_to?: string
  due_date?: string
  completed_at?: string
  client_id?: string
  entity_id?: string
  compliance_item_id?: string
  client?: Client
  entity?: Entity
  tags?: string[]
}

export interface AuditLog {
  id: string
  created_at: string
  user_id?: string
  user_email?: string
  action: string
  resource_type: string
  resource_id: string
  resource_name?: string
  old_values?: Record<string, unknown>
  new_values?: Record<string, unknown>
  ip_address?: string
}

export interface Profile {
  id: string
  email: string
  full_name?: string
  role: UserRole
  avatar_url?: string
  jurisdiction_access?: Jurisdiction[]
}
