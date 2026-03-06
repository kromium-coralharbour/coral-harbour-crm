-- ============================================================
-- CORAL HARBOUR FIDUCIARY SERVICES — CRM DATABASE SCHEMA
-- Run this in your Supabase SQL editor
-- ============================================================

-- PROFILES (extends auth.users)
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  role text not null default 'Read Only' check (role in ('Admin','Fiduciary Specialist','Compliance Officer','Corporate Administrator','Read Only')),
  avatar_url text,
  jurisdiction_access text[] default array['Barbados','Cayman Islands','British Virgin Islands'],
  created_at timestamptz default now()
);
alter table profiles enable row level security;
create policy "Users can view all profiles" on profiles for select using (auth.role() = 'authenticated');
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function handle_new_user() returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', 'Fiduciary Specialist');
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure handle_new_user();

-- CLIENTS / BENEFICIAL OWNER REGISTRY
create table if not exists clients (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  full_name text not null,
  client_type text not null default 'Individual' check (client_type in ('Individual','Corporate','Family Office','Private Equity')),
  email text,
  phone text,
  nationality text,
  country_of_residence text,
  date_of_birth date,
  passport_number text,
  kyc_status text not null default 'Pending' check (kyc_status in ('Verified','Pending','Expired','Incomplete')),
  kyc_expiry date,
  risk_rating text default 'Low' check (risk_rating in ('Low','Medium','High')),
  pep_status boolean default false,
  assigned_specialist text,
  notes text,
  tags text[],
  source text
);
alter table clients enable row level security;
create policy "Authenticated users can manage clients" on clients for all using (auth.role() = 'authenticated');

-- BENEFICIAL OWNERS
create table if not exists beneficial_owners (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  client_id uuid references clients(id) on delete cascade not null,
  entity_id uuid references entities(id) on delete set null,
  full_name text not null,
  role text default 'Ultimate Beneficial Owner',
  nationality text,
  date_of_birth date,
  passport_number text,
  address text,
  ownership_percentage numeric(5,2) default 0,
  kyc_status text default 'Pending' check (kyc_status in ('Verified','Pending','Expired','Incomplete')),
  kyc_expiry date,
  pep_status boolean default false,
  source_of_wealth text,
  notes text
);
alter table beneficial_owners enable row level security;
create policy "Authenticated users can manage beneficial_owners" on beneficial_owners for all using (auth.role() = 'authenticated');

-- CORPORATE ENTITIES
create table if not exists entities (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  entity_name text not null,
  entity_type text not null check (entity_type in ('IBC','LLC','Trust','Foundation','Exempt Company','Partnership')),
  jurisdiction text not null check (jurisdiction in ('Barbados','Cayman Islands','British Virgin Islands')),
  registration_number text,
  date_of_incorporation date,
  registered_address text,
  status text not null default 'Active' check (status in ('Active','Dormant','In Liquidation','Struck Off','Pending')),
  client_id uuid references clients(id) on delete set null,
  economic_substance_required boolean default false,
  economic_substance_status text check (economic_substance_status in ('Compliant','Due Soon','Overdue','Pending Review')),
  annual_return_due date,
  renewal_fee numeric(10,2),
  currency text default 'USD',
  assigned_specialist text,
  notes text
);
alter table entities enable row level security;
create policy "Authenticated users can manage entities" on entities for all using (auth.role() = 'authenticated');

-- TRUSTS & FOUNDATIONS
create table if not exists trusts (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  trust_name text not null,
  trust_type text,
  jurisdiction text not null check (jurisdiction in ('Barbados','Cayman Islands','British Virgin Islands')),
  date_settled date,
  trustee_name text not null,
  protector_name text,
  settlor_name text not null,
  status text not null default 'Active' check (status in ('Active','Pending','Terminated','Suspended')),
  client_id uuid references clients(id) on delete set null,
  review_date date,
  notes text
);
alter table trusts enable row level security;
create policy "Authenticated users can manage trusts" on trusts for all using (auth.role() = 'authenticated');

-- COMPLIANCE ITEMS
create table if not exists compliance_items (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  title text not null,
  compliance_type text not null check (compliance_type in ('Annual Return','Economic Substance','FATCA/CRS','KYC Renewal','Licence Renewal','Beneficial Owner Filing','Registered Agent Filing','Other')),
  jurisdiction text not null check (jurisdiction in ('Barbados','Cayman Islands','British Virgin Islands')),
  entity_id uuid references entities(id) on delete set null,
  trust_id uuid references trusts(id) on delete set null,
  client_id uuid references clients(id) on delete set null,
  due_date date not null,
  completed_date date,
  status text not null default 'Pending Review' check (status in ('Compliant','Due Soon','Overdue','Pending Review')),
  assigned_to text,
  filing_reference text,
  fee numeric(10,2),
  currency text default 'USD',
  notes text,
  reminder_sent boolean default false
);
alter table compliance_items enable row level security;
create policy "Authenticated users can manage compliance_items" on compliance_items for all using (auth.role() = 'authenticated');

-- DOCUMENTS
create table if not exists documents (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  title text not null,
  document_type text not null check (document_type in ('Certificate of Incorporation','Trust Deed','KYC Document','Register of Directors','Register of Members','Annual Return','Correspondence','Agreement','Resolution','Other')),
  file_path text,
  file_size bigint,
  mime_type text,
  client_id uuid references clients(id) on delete set null,
  entity_id uuid references entities(id) on delete set null,
  trust_id uuid references trusts(id) on delete set null,
  uploaded_by text,
  expiry_date date,
  is_confidential boolean default true,
  notes text,
  tags text[]
);
alter table documents enable row level security;
create policy "Authenticated users can manage documents" on documents for all using (auth.role() = 'authenticated');

-- TASKS
create table if not exists tasks (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  title text not null,
  description text,
  status text not null default 'Pending' check (status in ('Pending','In Progress','Completed','Overdue')),
  priority text not null default 'Medium' check (priority in ('Low','Medium','High','Critical')),
  assigned_to text,
  due_date date,
  completed_at timestamptz,
  client_id uuid references clients(id) on delete set null,
  entity_id uuid references entities(id) on delete set null,
  compliance_item_id uuid references compliance_items(id) on delete set null,
  tags text[]
);
alter table tasks enable row level security;
create policy "Authenticated users can manage tasks" on tasks for all using (auth.role() = 'authenticated');

-- AUDIT LOGS
create table if not exists audit_logs (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  user_id uuid,
  user_email text,
  action text not null,
  resource_type text not null,
  resource_id text not null,
  resource_name text,
  old_values jsonb,
  new_values jsonb,
  ip_address text
);
alter table audit_logs enable row level security;
create policy "Authenticated users can view audit_logs" on audit_logs for select using (auth.role() = 'authenticated');
create policy "Authenticated users can insert audit_logs" on audit_logs for insert with check (auth.role() = 'authenticated');

-- STORAGE BUCKET for documents
insert into storage.buckets (id, name, public) values ('chfs-documents', 'chfs-documents', false) on conflict do nothing;
create policy "Authenticated users can manage documents storage" on storage.objects for all using (bucket_id = 'chfs-documents' and auth.role() = 'authenticated');

-- AUTO-UPDATE updated_at
create or replace function update_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger clients_updated_at before update on clients for each row execute procedure update_updated_at();
create trigger entities_updated_at before update on entities for each row execute procedure update_updated_at();
create trigger trusts_updated_at before update on trusts for each row execute procedure update_updated_at();
create trigger compliance_items_updated_at before update on compliance_items for each row execute procedure update_updated_at();
create trigger documents_updated_at before update on documents for each row execute procedure update_updated_at();
create trigger tasks_updated_at before update on tasks for each row execute procedure update_updated_at();

-- AUTO-UPDATE compliance status based on due_date
create or replace function refresh_compliance_status() returns void language plpgsql as $$
begin
  update compliance_items set status = 'Overdue' where due_date < current_date and status != 'Compliant';
  update compliance_items set status = 'Due Soon' where due_date between current_date and current_date + interval '30 days' and status not in ('Compliant','Overdue');
end;
$$;

-- DIRECTOR & SHAREHOLDER REGISTRY
create table if not exists registry_persons (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  entity_id uuid references entities(id) on delete cascade not null,
  full_name text not null,
  role text not null check (role in ('Director','Nominee Director','Shareholder','Nominee Shareholder','Secretary','UBO','Authorised Signatory')),
  nationality text,
  address text,
  date_of_appointment date not null,
  date_of_resignation date,
  status text not null default 'Active' check (status in ('Active','Resigned','Removed')),
  ownership_percentage numeric(6,2),
  share_class text,
  num_shares integer,
  id_document_type text,
  id_document_number text,
  id_expiry date,
  kyc_verified boolean default false,
  is_nominee boolean default false,
  notes text
);
alter table registry_persons enable row level security;
create policy "Authenticated users can manage registry_persons" on registry_persons for all using (auth.role() = 'authenticated');
create trigger registry_persons_updated_at before update on registry_persons for each row execute procedure update_updated_at();

-- Add trust_id to compliance_items for trust-linked filings
alter table compliance_items add column if not exists trust_id uuid references trusts(id) on delete set null;

-- Add updated_at trigger to beneficial_owners
create trigger beneficial_owners_updated_at before update on beneficial_owners for each row execute procedure update_updated_at();

-- Add economic substance auto-update function triggered by annual_return_due changes
create or replace function auto_update_economic_substance()
returns trigger as $$
begin
  if new.economic_substance_required = true then
    if new.annual_return_due is null then
      new.economic_substance_status := 'Pending Review';
    elsif new.economic_substance_status != 'Compliant' then
      if new.annual_return_due < current_date then
        new.economic_substance_status := 'Overdue';
      elsif new.annual_return_due <= current_date + interval '60 days' then
        new.economic_substance_status := 'Due Soon';
      else
        new.economic_substance_status := 'Compliant';
      end if;
    end if;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists entities_economic_substance_trigger on entities;
create trigger entities_economic_substance_trigger
  before insert or update of annual_return_due, economic_substance_required on entities
  for each row execute procedure auto_update_economic_substance();
