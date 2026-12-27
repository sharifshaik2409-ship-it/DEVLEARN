-- DEVPATH: Engineering Career & Placement Hub Migration (Additive Only)
-- Safe to run on top of existing schema.sql; does NOT drop or alter existing tables.

-- 1. Engineering Branches
create table if not exists public.engineering_branches (
  id text primary key,
  slug text unique not null,
  short_name text not null,
  name text not null,
  tagline text not null,
  overview text not null,
  high_demand_2026 text[] not null default '{}',
  languages_and_tools text[] not null default '{}',
  major_industries text[] not null default '{}',
  private_opportunities text[] not null default '{}',
  govt_opportunities text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- 2. Industries
create table if not exists public.industries (
  id text primary key,
  name text unique not null,
  sector_group text not null,
  description text not null,
  key_roles text[] not null default '{}',
  relevant_branches text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- 3. Recruiters (informational exploration only, not guaranteed hiring)
create table if not exists public.recruiters (
  id text primary key,
  name text unique not null,
  sector text not null,
  company_type text not null check (company_type in ('Product', 'Service', 'Core / Manufacturing', 'PSU / Government', 'Semiconductor')),
  branches text[] not null default '{}',
  industries text[] not null default '{}',
  careers_url text not null default '',
  note text not null default 'Listed for career exploration only; verify active roles on official career pages.'
);

-- 4. Branch ↔ Career Mappings
create table if not exists public.branch_career_mappings (
  branch_id text not null references public.engineering_branches(id) on delete cascade,
  career_id text not null,
  relevance text not null default 'Core' check (relevance in ('Core', 'Adjacent', 'Emerging')),
  primary key (branch_id, career_id)
);

-- 5. Technical Skills Library
create table if not exists public.career_skills (
  id text primary key,
  name text unique not null,
  domain text not null,
  summary text not null,
  related_careers text[] not null default '{}',
  related_branches text[] not null default '{}',
  roadmap_url text not null default '',
  official_doc_url text not null default '',
  official_doc_label text not null default 'Official Docs'
);

-- 6. Skill Learning Resources (English, Hindi, Telugu YouTube search & docs)
create table if not exists public.skill_learning_resources (
  id text primary key,
  skill_id text not null references public.career_skills(id) on delete cascade,
  language text not null check (language in ('English', 'Hindi', 'Telugu', 'Documentation')),
  title text not null,
  url text not null,
  resource_type text not null default 'youtube_search' check (resource_type in ('youtube_search', 'official_doc', 'roadmap'))
);

-- 7. Trending Careers & Indicative Salary Data
create table if not exists public.career_salary_data (
  id text primary key,
  career_id text unique not null,
  career_title text not null,
  min_lpa numeric(5,2) not null,
  max_lpa numeric(5,2) not null,
  display_range text not null,
  experience_level text not null default 'Fresher to Mid-Level (indicative)',
  location text not null default 'India (major tech hubs)',
  source_note text not null,
  publication_date text not null,
  is_indicative boolean not null default true
);

-- 8. Government Organizations
create table if not exists public.government_organizations (
  id text primary key,
  name text unique not null,
  short_name text not null,
  category text not null,
  official_website text not null,
  notification_url text not null,
  salary_note text not null default 'Pay Level per official recruitment notification (verify latest advt).',
  preparation_resources text[] not null default '{}'
);

-- 9. Government Recruitment Exams
create table if not exists public.government_exams (
  id text primary key,
  organization_id text not null references public.government_organizations(id) on delete cascade,
  exam_name text not null,
  frequency text not null default 'Annual / Notification-based',
  official_url text not null
);

-- 10. Government Job Roles
create table if not exists public.government_job_roles (
  id text primary key,
  organization_id text not null references public.government_organizations(id) on delete cascade,
  role_title text not null,
  pay_scale_note text not null default 'As per latest official notification'
);

-- 11. Government Eligibility
create table if not exists public.government_eligibility (
  id text primary key,
  organization_id text not null references public.government_organizations(id) on delete cascade,
  eligible_branches text[] not null default '{}',
  degree_requirement text not null,
  age_limit_note text not null,
  verification_note text not null default 'Always verify current eligibility, vacancies, and deadlines on the official portal.'
);

-- Indexes for fast filtering & lookups
create index if not exists idx_branch_career_branch on public.branch_career_mappings(branch_id);
create index if not exists idx_career_skills_domain on public.career_skills(domain);
create index if not exists idx_skill_resources_skill on public.skill_learning_resources(skill_id);
create index if not exists idx_govt_exams_org on public.government_exams(organization_id);
create index if not exists idx_govt_roles_org on public.government_job_roles(organization_id);
create index if not exists idx_govt_elig_org on public.government_eligibility(organization_id);

-- Row Level Security: Public read-only access for reference catalog tables
alter table public.engineering_branches enable row level security;
alter table public.industries enable row level security;
alter table public.recruiters enable row level security;
alter table public.branch_career_mappings enable row level security;
alter table public.career_skills enable row level security;
alter table public.skill_learning_resources enable row level security;
alter table public.career_salary_data enable row level security;
alter table public.government_organizations enable row level security;
alter table public.government_exams enable row level security;
alter table public.government_job_roles enable row level security;
alter table public.government_eligibility enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'engineering_branches' and policyname = 'Public read engineering_branches') then
    create policy "Public read engineering_branches" on public.engineering_branches for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'industries' and policyname = 'Public read industries') then
    create policy "Public read industries" on public.industries for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'recruiters' and policyname = 'Public read recruiters') then
    create policy "Public read recruiters" on public.recruiters for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'branch_career_mappings' and policyname = 'Public read branch_career_mappings') then
    create policy "Public read branch_career_mappings" on public.branch_career_mappings for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'career_skills' and policyname = 'Public read career_skills') then
    create policy "Public read career_skills" on public.career_skills for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'skill_learning_resources' and policyname = 'Public read skill_learning_resources') then
    create policy "Public read skill_learning_resources" on public.skill_learning_resources for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'career_salary_data' and policyname = 'Public read career_salary_data') then
    create policy "Public read career_salary_data" on public.career_salary_data for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'government_organizations' and policyname = 'Public read government_organizations') then
    create policy "Public read government_organizations" on public.government_organizations for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'government_exams' and policyname = 'Public read government_exams') then
    create policy "Public read government_exams" on public.government_exams for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'government_job_roles' and policyname = 'Public read government_job_roles') then
    create policy "Public read government_job_roles" on public.government_job_roles for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'government_eligibility' and policyname = 'Public read government_eligibility') then
    create policy "Public read government_eligibility" on public.government_eligibility for select using (true);
  end if;
end $$;

-- Idempotent Seed Data: Engineering Branches
insert into public.engineering_branches (id, slug, short_name, name, tagline, overview, high_demand_2026, languages_and_tools, major_industries, private_opportunities, govt_opportunities)
values
  ('cse', 'cse', 'CSE', 'Computer Science Engineering', 'Software systems, AI, cloud architecture, and core computing.', 'Core branch covering algorithms, operating systems, databases, AI/ML, cybersecurity, and scalable web/cloud engineering.', array['Generative AI & LLMs','Cloud Native & Kubernetes','Cybersecurity','System Design','MLOps'], array['Python','Java','C++','TypeScript','SQL','Docker','AWS'], array['IT and Software','Artificial Intelligence','Cloud & SaaS','Semiconductor Manufacturing'], array['Software Engineer','AI/ML Engineer','Cloud Architect','Cybersecurity Analyst'], array['ISRO Scientist/Engineer SC','DRDO Scientist B','PSU CS Roles via GATE','NIC & Banking IT']),
  ('it', 'it', 'IT', 'Information Technology', 'Enterprise software, web platforms, cloud infrastructure, and data systems.', 'Focuses on applying computing systems, networks, web development, databases, DevOps, and enterprise IT delivery.', array['Cloud Solutions','Site Reliability (SRE)','Data Engineering','DevSecOps','Full Stack Web'], array['JavaScript','TypeScript','Python','Java','SQL','Azure','Git'], array['IT and Software','Artificial Intelligence','Smart Cities','Fintech'], array['Full Stack Developer','Data Engineer','SRE','Business Analyst'], array['GATE PSU IT','Railways & Banking IT','NIC Technical Officer','State e-Governance']),
  ('me', 'me', 'ME', 'Mechanical Engineering', 'Design, robotics, EV manufacturing, automation, and aerospace systems.', 'Bridges CAD/CAM design, thermodynamics, manufacturing, robotics, industrial automation, and electric mobility.', array['EV Powertrain & Thermal','Robotics & ROS','Industry 4.0 Automation','CAD/CAE Simulation','Additive Manufacturing'], array['AutoCAD','SolidWorks','CATIA','ANSYS','MATLAB','Python','PLC'], array['Automobile','Aerospace','EV Manufacturing','Defence Manufacturing','Energy and Power'], array['Design Engineer','Robotics Engineer','Industrial Automation Engineer','Aerospace Engineer'], array['UPSC ESE Mechanical','NTPC/BHEL/IOCL via GATE','ISRO & DRDO','Indian Railways & Defence']),
  ('ce', 'ce', 'CE', 'Civil Engineering', 'Structural engineering, smart cities, metro rail, and sustainable infrastructure.', 'Encompasses structural design, construction management, BIM, urban planning, highways, and metro infrastructure.', array['BIM & Digital Twins','Green Building Design','Metro & Smart City Infra','Structural Audit','GIS Planning'], array['AutoCAD','STAAD Pro','Revit','BIM','Primavera P6','ETABS'], array['Construction','Real Estate','Infrastructure','Smart Cities','Metro Rail'], array['Structural Engineer','Construction Project Manager','Urban Planner','Highway Engineer'], array['UPSC ESE Civil','NHAI Deputy Manager','CPWD & State PWD','Metro Rail Corporations']),
  ('ee', 'ee', 'EE', 'Electrical Engineering', 'Power grids, renewable energy, EV drives, and industrial control systems.', 'Covers power generation, transmission, power electronics, smart grids, solar/wind energy, and PLC/SCADA automation.', array['Smart Grid Technologies','Power Electronics for EVs','Solar & Wind Integration','Battery Storage','SCADA Automation'], array['MATLAB','Simulink','PLC','SCADA','ETAP','AutoCAD Electrical'], array['Energy and Power','Renewable Energy','EV Manufacturing','Metro Rail','Automobile'], array['Power Systems Engineer','Renewable Energy Engineer','Power Electronics Engineer','Automation Engineer'], array['UPSC ESE Electrical','NTPC/PowerGrid/BHEL via GATE','NPCIL','State Electricity Boards']),
  ('ece', 'ece', 'ECE', 'Electronics and Communication Engineering', 'VLSI chips, embedded firmware, FPGA design, and next-gen telecom.', 'Integrates digital/analog electronics, microprocessors, VLSI, embedded systems, signal processing, and 5G/6G communications.', array['VLSI & RTL Design','Embedded AI (Edge)','FPGA Prototyping','Semiconductor Verification','5G/DSP Systems'], array['Verilog','SystemVerilog','Embedded C','Python','MATLAB','Vivado','KiCad'], array['Semiconductor Manufacturing','Aerospace','Defence Manufacturing','EV Manufacturing','IT and Software'], array['VLSI Engineer','Embedded Systems Engineer','Semiconductor Engineer','FPGA Engineer'], array['ISRO & DRDO Electronics','BEL/HAL/ECIL PSUs','UPSC ESE E&T','BARC Scientific Officer'])
on conflict (id) do nothing;

-- Idempotent Seed Data: Indicative Salary Data
insert into public.career_salary_data (id, career_id, career_title, min_lpa, max_lpa, display_range, experience_level, location, source_note, publication_date, is_indicative)
values
  ('sal-ai', 'ai-engineer', 'AI Engineer', 10, 30, '₹10–30 LPA', 'Fresher to Mid-Level (indicative)', 'India (Bengaluru, Hyderabad, Pune, NCR)', 'Supplied project research baseline — indicative only, not guaranteed.', '2026-12', true),
  ('sal-ml', 'machine-learning-engineer', 'Machine Learning Engineer', 8, 25, '₹8–25 LPA', 'Fresher to Mid-Level (indicative)', 'India (major tech hubs)', 'Supplied project research baseline — indicative only, not guaranteed.', '2026-12', true),
  ('sal-cyber', 'cybersecurity-engineer', 'Cybersecurity Engineer', 8, 20, '₹8–20 LPA', 'Fresher to Mid-Level (indicative)', 'India (major tech hubs)', 'Supplied project research baseline — indicative only, not guaranteed.', '2026-12', true),
  ('sal-cloud', 'cloud-engineer', 'Cloud Engineer', 8, 18, '₹8–18 LPA', 'Fresher to Mid-Level (indicative)', 'India (major tech hubs)', 'Supplied project research baseline — indicative only, not guaranteed.', '2026-12', true),
  ('sal-devops', 'devops-engineer', 'DevOps Engineer', 8, 20, '₹8–20 LPA', 'Fresher to Mid-Level (indicative)', 'India (major tech hubs)', 'Supplied project research baseline — indicative only, not guaranteed.', '2026-12', true),
  ('sal-ds', 'data-scientist', 'Data Scientist', 8, 20, '₹8–20 LPA', 'Fresher to Mid-Level (indicative)', 'India (major tech hubs)', 'Supplied project research baseline — indicative only, not guaranteed.', '2026-12', true),
  ('sal-block', 'blockchain-developer', 'Blockchain Developer', 8, 30, '₹8–30 LPA', 'Fresher to Mid-Level (indicative)', 'India / Remote', 'Supplied project research baseline — indicative only, not guaranteed.', '2026-12', true),
  ('sal-robot', 'robotics-engineer', 'Robotics Engineer', 6, 18, '₹6–18 LPA', 'Fresher to Mid-Level (indicative)', 'India (Bengaluru, Pune, Chennai)', 'Supplied project research baseline — indicative only, not guaranteed.', '2026-12', true),
  ('sal-iot', 'iot-engineer', 'IoT Engineer', 6, 15, '₹6–15 LPA', 'Fresher to Mid-Level (indicative)', 'India (major hubs)', 'Supplied project research baseline — indicative only, not guaranteed.', '2026-12', true),
  ('sal-arvr', 'ar-vr-developer', 'AR/VR Developer', 8, 20, '₹8–20 LPA', 'Fresher to Mid-Level (indicative)', 'India (major tech hubs)', 'Supplied project research baseline — indicative only, not guaranteed.', '2026-12', true)
on conflict (id) do nothing;

-- Idempotent Seed Data: Industries
insert into public.industries (id, name, sector_group, description, key_roles, relevant_branches)
values
  ('ind-auto', 'Automobile', 'Mobility & Core', 'Vehicle design, chassis, powertrain, and manufacturing automation.', array['Design Engineer','Industrial Automation Engineer','Embedded Systems Engineer'], array['ME','EE','ECE']),
  ('ind-aero', 'Aerospace', 'Mobility & Core', 'Aircraft structures, propulsion, avionics, and space launch vehicles.', array['Aerospace Engineer','Design Engineer','Embedded Systems Engineer'], array['ME','ECE','EE','CE']),
  ('ind-def', 'Defence Manufacturing', 'Strategic & Core', 'Radar, missiles, autonomous systems, and strategic defence equipment.', array['Aerospace Engineer','VLSI Engineer','Cybersecurity Analyst'], array['ME','ECE','EE','CSE']),
  ('ind-ev', 'EV Manufacturing', 'Mobility & Core', 'Battery packs, traction inverters, motors, BMS, and charging networks.', array['Power Electronics Engineer','Embedded Systems Engineer','Robotics Engineer'], array['EE','ME','ECE']),
  ('ind-energy', 'Energy and Power', 'Infrastructure & Energy', 'Thermal, hydro, nuclear generation, and national transmission grids.', array['Power Systems Engineer','Power Electronics Engineer'], array['EE','ME','CE']),
  ('ind-const', 'Construction', 'Infrastructure & Energy', 'Commercial, residential, and industrial civil execution and planning.', array['Structural Engineer','Construction Project Manager'], array['CE']),
  ('ind-real', 'Real Estate', 'Infrastructure & Energy', 'Sustainable urban townships, structural audits, and project scheduling.', array['Construction Project Manager','Urban Planner'], array['CE']),
  ('ind-infra', 'Infrastructure', 'Infrastructure & Energy', 'Bridges, ports, airports, highways, and national logistics corridors.', array['Highway Engineer','Structural Engineer','Construction Project Manager'], array['CE','EE']),
  ('ind-smart', 'Smart Cities', 'Infrastructure & Energy', 'IoT-enabled utilities, urban mobility, water systems, and civic tech.', array['Urban Planner','Cloud Solutions Architect','Data Engineer'], array['CE','IT','CSE','ECE']),
  ('ind-metro', 'Metro Rail', 'Infrastructure & Energy', 'Urban rail civil works, traction electrification, and signaling automation.', array['Structural Engineer','Power Systems Engineer','Industrial Automation Engineer'], array['CE','EE','ME','ECE']),
  ('ind-renew', 'Renewable Energy', 'Infrastructure & Energy', 'Utility-scale solar, wind farms, green hydrogen, and grid storage.', array['Renewable Energy Engineer','Power Systems Engineer'], array['EE','ME','CE']),
  ('ind-it', 'IT and Software', 'Digital & AI', 'Product engineering, SaaS, cloud platforms, and global IT consulting.', array['Software Engineer','Cloud Solutions Architect','Site Reliability Engineer (SRE)','Data Engineer'], array['CSE','IT','ECE']),
  ('ind-ai', 'Artificial Intelligence', 'Digital & AI', 'Foundation models, applied ML, robotics perception, and agentic platforms.', array['AI Engineer','Machine Learning Engineer','Data Scientist','Robotics Engineer'], array['CSE','IT','ECE','ME']),
  ('ind-semi', 'Semiconductor Manufacturing', 'Digital & AI', 'Chip architecture, RTL design, verification, fabrication, and packaging.', array['VLSI Engineer','Semiconductor Engineer','FPGA Engineer','Embedded Systems Engineer'], array['ECE','EE','CSE'])
on conflict (id) do nothing;

-- Idempotent Seed Data: Recruiters
insert into public.recruiters (id, name, sector, company_type, branches, industries, careers_url)
values
  ('rec-tata', 'Tata Motors', 'Automotive & EV', 'Core / Manufacturing', array['ME','EE','ECE'], array['Automobile','EV Manufacturing'], 'https://www.tatamotors.com/careers/'),
  ('rec-bosch', 'Bosch', 'Mobility & Embedded', 'Core / Manufacturing', array['ME','EE','ECE','CSE'], array['Automobile','EV Manufacturing','Semiconductor Manufacturing'], 'https://www.bosch.in/careers/'),
  ('rec-siemens', 'Siemens', 'Automation & Energy', 'Core / Manufacturing', array['EE','ME','ECE','IT'], array['Energy and Power','Smart Cities','Metro Rail'], 'https://www.siemens.com/in/en/company/jobs.html'),
  ('rec-lt', 'L&T', 'Engineering & Construction', 'Core / Manufacturing', array['CE','ME','EE','ECE'], array['Construction','Infrastructure','Metro Rail','Defence Manufacturing'], 'https://www.larsentoubro.com/corporate/careers/'),
  ('rec-isro', 'ISRO', 'Space & Aerospace', 'PSU / Government', array['ME','ECE','CSE','EE'], array['Aerospace'], 'https://www.isro.gov.in/Careers.html'),
  ('rec-drdo', 'DRDO', 'Defence R&D', 'PSU / Government', array['ME','ECE','CSE','EE'], array['Defence Manufacturing','Aerospace'], 'https://www.drdo.gov.in/drdo/careers'),
  ('rec-ntpc', 'NTPC', 'Power Generation', 'PSU / Government', array['EE','ME','CE','ECE'], array['Energy and Power','Renewable Energy'], 'https://careers.ntpc.co.in/'),
  ('rec-bhel', 'BHEL', 'Power Equipment', 'PSU / Government', array['EE','ME','CE','ECE'], array['Energy and Power'], 'https://careers.bhel.in/'),
  ('rec-abb', 'ABB', 'Electrification & Robotics', 'Core / Manufacturing', array['EE','ME','ECE'], array['Energy and Power','Automobile','EV Manufacturing'], 'https://careers.abb/'),
  ('rec-schneider', 'Schneider Electric', 'Energy Management', 'Core / Manufacturing', array['EE','ME','IT'], array['Energy and Power','Smart Cities','Renewable Energy'], 'https://www.se.com/in/en/about-us/careers/'),
  ('rec-qualcomm', 'Qualcomm', 'Semiconductor & 5G', 'Semiconductor', array['ECE','CSE','EE'], array['Semiconductor Manufacturing','Artificial Intelligence'], 'https://www.qualcomm.com/company/careers'),
  ('rec-intel', 'Intel', 'Semiconductor', 'Semiconductor', array['ECE','CSE','EE'], array['Semiconductor Manufacturing','Artificial Intelligence'], 'https://jobs.intel.com/'),
  ('rec-nvidia', 'NVIDIA', 'AI & Semiconductors', 'Semiconductor', array['CSE','ECE','IT'], array['Artificial Intelligence','Semiconductor Manufacturing'], 'https://www.nvidia.com/en-us/about-nvidia/careers/'),
  ('rec-ti', 'Texas Instruments', 'Analog & Embedded Chips', 'Semiconductor', array['ECE','EE'], array['Semiconductor Manufacturing','EV Manufacturing'], 'https://careers.ti.com/'),
  ('rec-samsung', 'Samsung', 'Consumer Tech & Silicon', 'Product', array['CSE','ECE','IT'], array['Semiconductor Manufacturing','Artificial Intelligence','IT and Software'], 'https://www.samsung.com/in/about-us/careers/'),
  ('rec-cisco', 'Cisco', 'Networking & Security', 'Product', array['CSE','IT','ECE'], array['IT and Software'], 'https://jobs.cisco.com/'),
  ('rec-tcs', 'TCS', 'IT Services', 'Service', array['CSE','IT','ECE','EE','ME','CE'], array['IT and Software','Smart Cities'], 'https://www.tcs.com/careers'),
  ('rec-infosys', 'Infosys', 'IT Services', 'Service', array['CSE','IT','ECE','EE','ME'], array['IT and Software'], 'https://www.infosys.com/careers/'),
  ('rec-accenture', 'Accenture', 'Consulting & IT', 'Service', array['CSE','IT','ECE','EE','ME'], array['IT and Software','Artificial Intelligence'], 'https://www.accenture.com/in-en/careers'),
  ('rec-ibm', 'IBM', 'Cloud & Enterprise AI', 'Product', array['CSE','IT','ECE'], array['IT and Software','Artificial Intelligence'], 'https://www.ibm.com/in-en/employment/'),
  ('rec-oracle', 'Oracle', 'Database & Cloud', 'Product', array['CSE','IT','ECE'], array['IT and Software'], 'https://www.oracle.com/in/careers/'),
  ('rec-deloitte', 'Deloitte', 'Consulting & Cyber', 'Service', array['CSE','IT','CE','EE','ME'], array['IT and Software','Infrastructure'], 'https://www2.deloitte.com/in/en/careers.html'),
  ('rec-google', 'Google', 'Software & AI', 'Product', array['CSE','IT','ECE'], array['IT and Software','Artificial Intelligence'], 'https://careers.google.com/'),
  ('rec-microsoft', 'Microsoft', 'Cloud & AI', 'Product', array['CSE','IT','ECE'], array['IT and Software','Artificial Intelligence'], 'https://careers.microsoft.com/'),
  ('rec-amazon', 'Amazon', 'Cloud & E-Commerce', 'Product', array['CSE','IT','ECE','ME'], array['IT and Software','Artificial Intelligence'], 'https://www.amazon.jobs/'),
  ('rec-openai', 'OpenAI', 'Frontier AI', 'Product', array['CSE','IT'], array['Artificial Intelligence'], 'https://openai.com/careers/'),
  ('rec-meta', 'Meta', 'Social & AI Platforms', 'Product', array['CSE','IT','ECE'], array['IT and Software','Artificial Intelligence'], 'https://www.metacareers.com/')
on conflict (id) do nothing;

-- Idempotent Seed Data: Government Organizations
insert into public.government_organizations (id, name, short_name, category, official_website, notification_url, salary_note, preparation_resources)
values
  ('gov-psu', 'PSU Recruitment (Maharatna & Navratna)', 'PSUs', 'PSU', 'https://gate2026.iitg.ac.in/', 'https://www.ncs.gov.in/', 'Verify Pay Scale (E1/E2) in each PSU official advertisement.', array['GATE Syllabus & PYQs','Core Branch Technical Notes','HR & Group Discussion Prep']),
  ('gov-ese', 'UPSC Engineering Services (ESE/IES)', 'UPSC ESE', 'Civil Services', 'https://upsc.gov.in/', 'https://upsc.gov.in/examinations/active-exams', 'Group A Engineering Services per 7th CPC (verify official notification).', array['UPSC Official Notification','Previous Year Papers','General Studies & Ethics']),
  ('gov-isro', 'Indian Space Research Organisation', 'ISRO', 'Space & R&D', 'https://www.isro.gov.in/', 'https://www.isro.gov.in/Careers.html', 'Scientist/Engineer SC pay level per official ISRO/ICRB advt.', array['ICRB Written Exam PYQs','Core Engineering Fundamentals','Technical Interview Prep']),
  ('gov-drdo', 'Defence Research & Development Organisation', 'DRDO', 'Defence R&D', 'https://www.drdo.gov.in/', 'https://rac.gov.in/', 'Scientist B per 7th CPC (verify official RAC notification).', array['GATE Score Prep','RAC Interview Prep','Applied Engineering Projects']),
  ('gov-rail', 'Indian Railways (RRB / IRMS)', 'Railways', 'Railways', 'https://indianrailways.gov.in/', 'https://www.rrbcdg.gov.in/', 'Pay Level per official RRB JE / SSE / UPSC notification.', array['RRB Official Notifications','Aptitude & General Science','Branch Technical MCQs']),
  ('gov-barc', 'Bhabha Atomic Research Centre', 'BARC', 'Nuclear R&D', 'https://www.barc.gov.in/', 'https://www.barcocesexam.in/', 'Scientific Officer (Group A) per official OCES/DGFS notification.', array['BARC Online Exam Mock Tests','GATE Core Syllabus','Deep Technical Viva Prep']),
  ('gov-army', 'Indian Army Technical Branch (TGC / SSC Tech)', 'Indian Army', 'Defence Forces', 'https://joinindianarmy.nic.in/', 'https://joinindianarmy.nic.in/', 'Lieutenant rank pay & allowances per official notification.', array['SSB Interview Prep','OIR & PPDT Practice','Core Technical Basics']),
  ('gov-navy', 'Indian Navy Technical Branch', 'Indian Navy', 'Defence Forces', 'https://www.joinindiannavy.gov.in/', 'https://www.joinindiannavy.gov.in/', 'Sub Lieutenant rank pay & allowances per official notification.', array['SSB Interview Prep','Engineering Degree Marks Check','Physical Fitness Readiness']),
  ('gov-iaf', 'Indian Air Force Technical Branch (AFCAT)', 'Air Force', 'Defence Forces', 'https://afcat.cdac.in/', 'https://afcat.cdac.in/', 'Flying Officer rank pay & allowances per official AFCAT notification.', array['AFCAT & EKT Syllabus','SSB AFSB Prep','Previous Year Papers']),
  ('gov-state', 'State Govt Engineering Departments (PWD/Irrigation)', 'State PWD', 'State Govt', 'https://www.india.gov.in/', 'https://www.ncs.gov.in/', 'AE/JE pay scale varies by state PSC official notification.', array['State PSC Syllabus','State-Specific GK','Core Civil/EE/ME MCQs']),
  ('gov-npcil', 'Nuclear Power Corporation of India Limited', 'NPCIL', 'PSU / Nuclear', 'https://www.npcil.nic.in/', 'https://www.npcilcareers.co.in/', 'Executive Trainee pay scale per official NPCIL notification.', array['GATE Core Score','NPCIL Interview Notes','Thermodynamics & Power Basics']),
  ('gov-nhai', 'National Highways Authority of India', 'NHAI', 'Infrastructure', 'https://nhai.gov.in/', 'https://nhai.gov.in/vacancies.htm', 'Deputy Manager (Technical) per official NHAI notification.', array['GATE Civil Prep','Highway & Transportation Engineering','IS Codes Basics'])
on conflict (id) do nothing;
