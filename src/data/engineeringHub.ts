export interface EngineeringBranch {
  id: string;
  slug: string;
  shortName: string;
  name: string;
  tagline: string;
  overview: string;
  accentColor: string;
  careerOpportunities: string[];
  popularRoles: { title: string; careerId?: string }[];
  requiredSkills: string[];
  languagesAndTools: string[];
  majorIndustries: string[];
  recruiters: string[];
  highDemand2026: string[];
  privateOpportunities: string[];
  govtOpportunities: string[];
  youtubeQuery: string;
}

export interface IndustryItem {
  id: string;
  name: string;
  sectorGroup: 'Mobility & Core' | 'Infrastructure & Energy' | 'Digital & AI';
  description: string;
  keyRoles: string[];
  relevantBranches: string[];
  recruiters: string[];
}

export interface RecruiterItem {
  id: string;
  name: string;
  sector: string;
  companyType: 'Product' | 'Service' | 'Core / Manufacturing' | 'PSU / Government' | 'Semiconductor';
  branches: string[];
  industries: string[];
  careersUrl: string;
}

export interface TechnicalSkillItem {
  id: string;
  name: string;
  domain:
    | 'Mechanical and Manufacturing'
    | 'Civil'
    | 'Electrical'
    | 'ECE'
    | 'IT and Software'
    | 'AI and Machine Learning';
  summary: string;
  relatedCareers: { title: string; careerId: string }[];
  relatedBranches: string[];
  roadmapUrl: string;
  officialDocUrl: string;
  officialDocLabel: string;
  youtubeQuery: string;
}

export interface GovtOpportunityItem {
  id: string;
  organization: string;
  shortName: string;
  category: string;
  exam: string;
  eligibleBranches: string[];
  jobRoles: string[];
  eligibility: string;
  officialWebsite: string;
  notificationUrl: string;
  salaryNote: string;
  preparationResources: string[];
}

export interface IndicativeSalaryItem {
  id: string;
  careerId: string;
  career: string;
  minLpa: number;
  maxLpa: number;
  displayRange: string;
  experienceLevel: string;
  location: string;
  sourceNote: string;
  publicationDate: string;
}

export const ENGINEERING_BRANCHES: EngineeringBranch[] = [
  {
    id: 'cse',
    slug: 'cse',
    shortName: 'CSE',
    name: 'Computer Science Engineering',
    tagline: 'Software architecture, AI systems, cloud computing, and cybersecurity.',
    overview:
      'CSE builds foundations in data structures, algorithms, operating systems, databases, networks, machine learning, and distributed cloud systems for product and research careers.',
    accentColor: 'text-violet-300 border-violet-400/50',
    careerOpportunities: ['Product Engineering', 'AI/ML Research & Applied LLMs', 'Cloud & DevOps', 'Cybersecurity & FinTech'],
    popularRoles: [
      { title: 'Software Engineer', careerId: 'software-engineer' },
      { title: 'AI Engineer', careerId: 'ai-engineer' },
      { title: 'Cybersecurity Analyst', careerId: 'cybersecurity-analyst' },
      { title: 'Cloud Solutions Architect', careerId: 'cloud-solutions-architect' },
      { title: 'Data Engineer', careerId: 'data-engineer' },
    ],
    requiredSkills: ['DSA & Problem Solving', 'System Design', 'SQL & NoSQL', 'Cloud Platforms', 'Git & CI/CD', 'LLMs & ML'],
    languagesAndTools: ['Python', 'Java', 'C++', 'TypeScript', 'Docker', 'Kubernetes', 'AWS'],
    majorIndustries: ['IT and Software', 'Artificial Intelligence', 'Semiconductor Manufacturing', 'Smart Cities'],
    recruiters: ['Google', 'Microsoft', 'Amazon', 'OpenAI', 'Meta', 'NVIDIA', 'Oracle', 'TCS', 'Infosys', 'Accenture'],
    highDemand2026: ['Generative AI & RAG', 'Agentic Workflows', 'Platform Engineering', 'Zero-Trust Security', 'MLOps'],
    privateOpportunities: ['Product-based tech giants', 'AI startups & SaaS', 'Global IT consulting', 'R&D labs'],
    govtOpportunities: ['ISRO Scientist/Engineer SC', 'DRDO Scientist B', 'PSU CS Officers (GATE)', 'NIC & Banking IT'],
    youtubeQuery: 'Computer science engineering full roadmap course',
  },
  {
    id: 'it',
    slug: 'it',
    shortName: 'IT',
    name: 'Information Technology',
    tagline: 'Web platforms, enterprise software, cloud reliability, and analytics.',
    overview:
      'IT focuses on applying computing infrastructure, full-stack development, databases, cloud deployment, security operations, and enterprise analytics to deliver reliable digital products.',
    accentColor: 'text-cyan-300 border-cyan-400/50',
    careerOpportunities: ['Full Stack Web & Mobile', 'Cloud & SRE Operations', 'Data Engineering & BI', 'Enterprise Consulting'],
    popularRoles: [
      { title: 'Full Stack Developer', careerId: 'full-stack-developer' },
      { title: 'Site Reliability Engineer (SRE)', careerId: 'site-reliability-engineer' },
      { title: 'Data Analyst', careerId: 'data-analyst' },
      { title: 'Business Analyst', careerId: 'business-analyst' },
      { title: 'DevOps Engineer', careerId: 'devops-engineer' },
    ],
    requiredSkills: ['Web APIs', 'Cloud Services', 'Databases & SQL', 'Linux & Networking', 'DevOps Pipelines'],
    languagesAndTools: ['JavaScript', 'TypeScript', 'Python', 'Java', 'Azure', 'AWS', 'Docker'],
    majorIndustries: ['IT and Software', 'Artificial Intelligence', 'Smart Cities'],
    recruiters: ['Microsoft', 'Amazon', 'IBM', 'Cisco', 'TCS', 'Infosys', 'Accenture', 'Deloitte', 'Oracle'],
    highDemand2026: ['Cloud FinOps & SRE', 'Full Stack AI Apps', 'Data Engineering', 'DevSecOps', 'Enterprise Automation'],
    privateOpportunities: ['SaaS & enterprise product firms', 'Global system integrators', 'Fintech & e-commerce platforms'],
    govtOpportunities: ['GATE PSU IT roles', 'State e-Governance departments', 'NIC & Public Sector Banks'],
    youtubeQuery: 'Information technology full stack cloud course',
  },
  {
    id: 'me',
    slug: 'me',
    shortName: 'ME',
    name: 'Mechanical Engineering',
    tagline: 'CAD/CAM design, EV mobility, robotics, automation, and aerospace.',
    overview:
      'Mechanical Engineering blends solid mechanics, thermodynamics, manufacturing, CAD/CAE simulation, industrial automation, and robotics across core mobility and aerospace sectors.',
    accentColor: 'text-amber-300 border-amber-400/50',
    careerOpportunities: ['Automotive & EV R&D', 'Robotics & Smart Factories', 'Aerospace & Defence', 'HVAC & Thermal Systems'],
    popularRoles: [
      { title: 'Design Engineer', careerId: 'design-engineer' },
      { title: 'Robotics Engineer', careerId: 'robotics-engineer' },
      { title: 'Industrial Automation Engineer', careerId: 'industrial-automation-engineer' },
      { title: 'Aerospace Engineer', careerId: 'aerospace-engineer' },
    ],
    requiredSkills: ['GD&T & Drafting', '3D CAD Modeling', 'FEA / CFD Simulation', 'PLC Automation', 'Manufacturing Processes'],
    languagesAndTools: ['AutoCAD', 'SolidWorks', 'CATIA', 'ANSYS', 'MATLAB', 'PLC', 'Python'],
    majorIndustries: ['Automobile', 'Aerospace', 'EV Manufacturing', 'Defence Manufacturing', 'Energy and Power'],
    recruiters: ['Tata Motors', 'Bosch', 'Siemens', 'L&T', 'ISRO', 'DRDO', 'BHEL', 'NTPC', 'ABB'],
    highDemand2026: ['EV Battery Thermal Design', 'ROS 2 & Cobots', 'Industry 4.0 Digital Twins', 'Additive Manufacturing (3D Printing)'],
    privateOpportunities: ['OEM automotive & EV firms', 'Aerospace suppliers', 'Heavy engineering EPCs', 'Automation integrators'],
    govtOpportunities: ['UPSC ESE (Mechanical)', 'NTPC / BHEL / IOCL via GATE', 'ISRO & DRDO', 'Indian Railways & Defence'],
    youtubeQuery: 'Mechanical engineering CAD SolidWorks robotics full course',
  },
  {
    id: 'ce',
    slug: 'ce',
    shortName: 'CE',
    name: 'Civil Engineering',
    tagline: 'Structural engineering, smart cities, highways, BIM, and metro rail.',
    overview:
      'Civil Engineering covers structural analysis, geotechnical design, construction project management, urban planning, highways, and sustainable infrastructure delivery.',
    accentColor: 'text-emerald-300 border-emerald-400/50',
    careerOpportunities: ['Structural & Bridge Design', 'Construction Planning', 'Metro Rail & Highways', 'Smart Cities & Green Buildings'],
    popularRoles: [
      { title: 'Structural Engineer', careerId: 'structural-engineer' },
      { title: 'Construction Project Manager', careerId: 'construction-project-manager' },
      { title: 'Urban Planner', careerId: 'urban-planner' },
      { title: 'Highway Engineer', careerId: 'highway-engineer' },
    ],
    requiredSkills: ['RCC & Steel Design', 'IS Codes', 'BIM Modeling', 'BOQ & Estimation', 'Project Scheduling', 'Surveying'],
    languagesAndTools: ['AutoCAD', 'STAAD Pro', 'Revit', 'BIM', 'ETABS', 'Primavera P6', 'QGIS'],
    majorIndustries: ['Construction', 'Real Estate', 'Infrastructure', 'Smart Cities', 'Metro Rail'],
    recruiters: ['L&T', 'Tata Projects', 'Shapoorji Pallonji', 'Deloitte', 'NHAI', 'NTPC', 'State PWD'],
    highDemand2026: ['4D/5D BIM & Digital Twins', 'Earthquake-Resistant Retrofitting', 'Sustainable Green Cities', 'Highway Asset Management'],
    privateOpportunities: ['Infrastructure EPC leaders', 'Real estate developers', 'Structural & BIM consultancies'],
    govtOpportunities: ['UPSC ESE (Civil)', 'NHAI Deputy Manager', 'CPWD / State PWD', 'Metro Rail Corporations', 'Indian Railways'],
    youtubeQuery: 'Civil engineering STAAD Pro Revit BIM full course',
  },
  {
    id: 'ee',
    slug: 'ee',
    shortName: 'EE',
    name: 'Electrical Engineering',
    tagline: 'Power systems, renewable energy, EV powertrains, and smart grids.',
    overview:
      'Electrical Engineering spans power generation, high-voltage transmission, protection systems, power electronics, motor drives, renewable integration, and industrial SCADA automation.',
    accentColor: 'text-sky-300 border-sky-400/50',
    careerOpportunities: ['Grid & Substation Engineering', 'Solar/Wind & Storage', 'EV Power Electronics', 'Industrial Automation'],
    popularRoles: [
      { title: 'Power Systems Engineer', careerId: 'power-systems-engineer' },
      { title: 'Renewable Energy Engineer', careerId: 'renewable-energy-engineer' },
      { title: 'Power Electronics Engineer', careerId: 'power-electronics-engineer' },
      { title: 'Industrial Automation Engineer', careerId: 'industrial-automation-engineer' },
    ],
    requiredSkills: ['Load Flow & Fault Analysis', 'Power Electronics', 'PLC & SCADA', 'Renewable Integration', 'Control Systems'],
    languagesAndTools: ['MATLAB', 'Simulink', 'PLC', 'SCADA', 'ETAP', 'PVsyst', 'KiCad'],
    majorIndustries: ['Energy and Power', 'Renewable Energy', 'EV Manufacturing', 'Metro Rail', 'Automobile'],
    recruiters: ['NTPC', 'BHEL', 'ABB', 'Siemens', 'Schneider Electric', 'Tata Power', 'Bosch', 'NPCIL'],
    highDemand2026: ['Smart Grid & Microgrids', 'EV Inverters & BMS', 'Battery Energy Storage (BESS)', 'Green Hydrogen Plants'],
    privateOpportunities: ['Power & switchgear OEMs', 'Renewable EPC developers', 'EV drivetrain R&D', 'Metro electrification'],
    govtOpportunities: ['UPSC ESE (Electrical)', 'NTPC / PowerGrid / BHEL via GATE', 'NPCIL', 'State Electricity Boards'],
    youtubeQuery: 'Electrical engineering MATLAB power electronics PLC full course',
  },
  {
    id: 'ece',
    slug: 'ece',
    shortName: 'ECE',
    name: 'Electronics and Communication Engineering',
    tagline: 'VLSI chip design, embedded firmware, FPGA systems, and 5G telecom.',
    overview:
      'ECE connects semiconductor physics, RTL/VLSI design, embedded microcontrollers, FPGA acceleration, digital signal processing, and modern wireless communication.',
    accentColor: 'text-fuchsia-300 border-fuchsia-400/50',
    careerOpportunities: ['Semiconductor & VLSI', 'Embedded & Automotive Firmware', 'FPGA & Radar DSP', 'Telecom & IoT'],
    popularRoles: [
      { title: 'VLSI Engineer', careerId: 'vlsi-engineer' },
      { title: 'Embedded Systems Engineer', careerId: 'embedded-systems-engineer' },
      { title: 'Semiconductor Engineer', careerId: 'semiconductor-engineer' },
      { title: 'FPGA Engineer', careerId: 'fpga-engineer' },
    ],
    requiredSkills: ['Digital Electronics', 'Verilog / SystemVerilog', 'Embedded C & RTOS', 'Signal Processing', 'PCB Debugging'],
    languagesAndTools: ['Verilog', 'Embedded C', 'C++', 'Python', 'MATLAB', 'Vivado', 'FreeRTOS'],
    majorIndustries: ['Semiconductor Manufacturing', 'Aerospace', 'Defence Manufacturing', 'EV Manufacturing', 'IT and Software'],
    recruiters: ['Qualcomm', 'Intel', 'NVIDIA', 'Texas Instruments', 'Samsung', 'Cisco', 'Bosch', 'ISRO', 'DRDO'],
    highDemand2026: ['AI Accelerator Chip Design', 'SystemVerilog / UVM Verification', 'Edge AI Embedded Firmware', '5G/6G DSP on FPGA'],
    privateOpportunities: ['Global semiconductor R&D centers', 'Automotive ECU teams', 'Telecom & networking OEMs', 'Hardware startups'],
    govtOpportunities: ['ISRO & DRDO Electronics', 'BEL / HAL / ECIL PSUs', 'UPSC ESE (E&T)', 'BARC Scientific Officer'],
    youtubeQuery: 'ECE VLSI Verilog embedded systems full course',
  },
];

export const INDUSTRIES: IndustryItem[] = [
  { id: 'auto', name: 'Automobile', sectorGroup: 'Mobility & Core', description: 'Vehicle engineering, chassis, powertrain, safety, and automated assembly plants.', keyRoles: ['Design Engineer', 'Embedded Systems Engineer', 'Industrial Automation Engineer'], relevantBranches: ['ME', 'EE', 'ECE'], recruiters: ['Tata Motors', 'Bosch', 'ABB'] },
  { id: 'aero', name: 'Aerospace', sectorGroup: 'Mobility & Core', description: 'Aircraft structures, propulsion, flight dynamics, satellites, and launch systems.', keyRoles: ['Aerospace Engineer', 'Design Engineer', 'Embedded Systems Engineer'], relevantBranches: ['ME', 'ECE', 'EE'], recruiters: ['ISRO', 'DRDO', 'L&T'] },
  { id: 'defence', name: 'Defence Manufacturing', sectorGroup: 'Mobility & Core', description: 'Strategic radar, avionics, autonomous systems, and indigenous defence platforms.', keyRoles: ['Aerospace Engineer', 'VLSI Engineer', 'Cybersecurity Analyst'], relevantBranches: ['ME', 'ECE', 'EE', 'CSE'], recruiters: ['DRDO', 'L&T', 'BHEL'] },
  { id: 'ev', name: 'EV Manufacturing', sectorGroup: 'Mobility & Core', description: 'Electric powertrains, battery management (BMS), charging stations, and inverters.', keyRoles: ['Power Electronics Engineer', 'Embedded Systems Engineer', 'Robotics Engineer'], relevantBranches: ['EE', 'ME', 'ECE'], recruiters: ['Tata Motors', 'Bosch', 'Texas Instruments', 'ABB'] },
  { id: 'energy', name: 'Energy and Power', sectorGroup: 'Infrastructure & Energy', description: 'Power generation plants, substations, switchgear, and grid reliability engineering.', keyRoles: ['Power Systems Engineer', 'Power Electronics Engineer'], relevantBranches: ['EE', 'ME', 'CE'], recruiters: ['NTPC', 'BHEL', 'Siemens', 'ABB', 'Schneider Electric'] },
  { id: 'construction', name: 'Construction', sectorGroup: 'Infrastructure & Energy', description: 'Civil execution, structural safety, site QA/QC, and commercial contracting.', keyRoles: ['Structural Engineer', 'Construction Project Manager'], relevantBranches: ['CE'], recruiters: ['L&T', 'Deloitte'] },
  { id: 'realestate', name: 'Real Estate', sectorGroup: 'Infrastructure & Energy', description: 'Urban residential/commercial developments, green buildings, and lifecycle planning.', keyRoles: ['Construction Project Manager', 'Urban Planner'], relevantBranches: ['CE'], recruiters: ['L&T', 'Deloitte'] },
  { id: 'infra', name: 'Infrastructure', sectorGroup: 'Infrastructure & Energy', description: 'Expressways, bridges, airports, ports, and industrial logistics corridors.', keyRoles: ['Highway Engineer', 'Structural Engineer', 'Construction Project Manager'], relevantBranches: ['CE', 'EE'], recruiters: ['L&T', 'NHAI', 'Siemens'] },
  { id: 'smartcities', name: 'Smart Cities', sectorGroup: 'Infrastructure & Energy', description: 'IoT utilities, intelligent traffic, water networks, and sustainable civic platforms.', keyRoles: ['Urban Planner', 'Cloud Solutions Architect', 'Data Engineer'], relevantBranches: ['CE', 'IT', 'CSE', 'ECE'], recruiters: ['Siemens', 'Schneider Electric', 'TCS', 'Cisco'] },
  { id: 'metro', name: 'Metro Rail', sectorGroup: 'Infrastructure & Energy', description: 'Urban rail civil works, traction power, signaling, and station automation.', keyRoles: ['Structural Engineer', 'Power Systems Engineer', 'Industrial Automation Engineer'], relevantBranches: ['CE', 'EE', 'ME', 'ECE'], recruiters: ['L&T', 'Siemens', 'ABB'] },
  { id: 'renewable', name: 'Renewable Energy', sectorGroup: 'Infrastructure & Energy', description: 'Solar PV parks, wind energy, battery storage, and green grid integration.', keyRoles: ['Renewable Energy Engineer', 'Power Systems Engineer'], relevantBranches: ['EE', 'ME', 'CE'], recruiters: ['NTPC', 'Schneider Electric', 'ABB', 'Siemens'] },
  { id: 'it', name: 'IT and Software', sectorGroup: 'Digital & AI', description: 'Cloud platforms, SaaS applications, cybersecurity, networking, and enterprise services.', keyRoles: ['Software Engineer', 'Cloud Solutions Architect', 'Site Reliability Engineer (SRE)', 'Data Engineer'], relevantBranches: ['CSE', 'IT', 'ECE'], recruiters: ['Google', 'Microsoft', 'Amazon', 'Meta', 'Oracle', 'IBM', 'Cisco', 'TCS', 'Infosys', 'Accenture', 'Deloitte'] },
  { id: 'ai', name: 'Artificial Intelligence', sectorGroup: 'Digital & AI', description: 'Foundation models, applied ML, robotics perception, and enterprise AI copilots.', keyRoles: ['AI Engineer', 'Machine Learning Engineer', 'Data Scientist', 'Robotics Engineer'], relevantBranches: ['CSE', 'IT', 'ECE', 'ME'], recruiters: ['OpenAI', 'Google', 'Microsoft', 'NVIDIA', 'Amazon', 'Meta', 'IBM'] },
  { id: 'semi', name: 'Semiconductor Manufacturing', sectorGroup: 'Digital & AI', description: 'SoC architecture, RTL verification, fabrication, testing, and chip packaging.', keyRoles: ['VLSI Engineer', 'Semiconductor Engineer', 'FPGA Engineer', 'Embedded Systems Engineer'], relevantBranches: ['ECE', 'EE', 'CSE'], recruiters: ['Qualcomm', 'Intel', 'NVIDIA', 'Texas Instruments', 'Samsung'] },
];

export const RECRUITERS: RecruiterItem[] = [
  { id: 'tata-motors', name: 'Tata Motors', sector: 'Automotive & EV', companyType: 'Core / Manufacturing', branches: ['ME', 'EE', 'ECE'], industries: ['Automobile', 'EV Manufacturing'], careersUrl: 'https://www.tatamotors.com/careers/' },
  { id: 'bosch', name: 'Bosch', sector: 'Mobility & Embedded', companyType: 'Core / Manufacturing', branches: ['ME', 'EE', 'ECE', 'CSE'], industries: ['Automobile', 'EV Manufacturing', 'Semiconductor Manufacturing'], careersUrl: 'https://www.bosch.in/careers/' },
  { id: 'siemens', name: 'Siemens', sector: 'Automation & Energy', companyType: 'Core / Manufacturing', branches: ['EE', 'ME', 'ECE', 'IT'], industries: ['Energy and Power', 'Smart Cities', 'Metro Rail'], careersUrl: 'https://www.siemens.com/in/en/company/jobs.html' },
  { id: 'lt', name: 'L&T', sector: 'Engineering & Construction', companyType: 'Core / Manufacturing', branches: ['CE', 'ME', 'EE', 'ECE'], industries: ['Construction', 'Infrastructure', 'Metro Rail', 'Defence Manufacturing'], careersUrl: 'https://www.larsentoubro.com/corporate/careers/' },
  { id: 'isro', name: 'ISRO', sector: 'Space & Aerospace', companyType: 'PSU / Government', branches: ['ME', 'ECE', 'CSE', 'EE'], industries: ['Aerospace'], careersUrl: 'https://www.isro.gov.in/Careers.html' },
  { id: 'drdo', name: 'DRDO', sector: 'Defence R&D', companyType: 'PSU / Government', branches: ['ME', 'ECE', 'CSE', 'EE'], industries: ['Defence Manufacturing', 'Aerospace'], careersUrl: 'https://rac.gov.in/' },
  { id: 'ntpc', name: 'NTPC', sector: 'Power Generation', companyType: 'PSU / Government', branches: ['EE', 'ME', 'CE', 'ECE'], industries: ['Energy and Power', 'Renewable Energy'], careersUrl: 'https://careers.ntpc.co.in/' },
  { id: 'bhel', name: 'BHEL', sector: 'Power Equipment', companyType: 'PSU / Government', branches: ['EE', 'ME', 'CE', 'ECE'], industries: ['Energy and Power'], careersUrl: 'https://careers.bhel.in/' },
  { id: 'abb', name: 'ABB', sector: 'Electrification & Robotics', companyType: 'Core / Manufacturing', branches: ['EE', 'ME', 'ECE'], industries: ['Energy and Power', 'Automobile', 'EV Manufacturing'], careersUrl: 'https://careers.abb/' },
  { id: 'schneider', name: 'Schneider Electric', sector: 'Energy Management', companyType: 'Core / Manufacturing', branches: ['EE', 'ME', 'IT'], industries: ['Energy and Power', 'Smart Cities', 'Renewable Energy'], careersUrl: 'https://www.se.com/in/en/about-us/careers/' },
  { id: 'qualcomm', name: 'Qualcomm', sector: 'Semiconductor & 5G', companyType: 'Semiconductor', branches: ['ECE', 'CSE', 'EE'], industries: ['Semiconductor Manufacturing', 'Artificial Intelligence'], careersUrl: 'https://www.qualcomm.com/company/careers' },
  { id: 'intel', name: 'Intel', sector: 'Semiconductor', companyType: 'Semiconductor', branches: ['ECE', 'CSE', 'EE'], industries: ['Semiconductor Manufacturing', 'Artificial Intelligence'], careersUrl: 'https://jobs.intel.com/' },
  { id: 'nvidia', name: 'NVIDIA', sector: 'AI & Semiconductors', companyType: 'Semiconductor', branches: ['CSE', 'ECE', 'IT'], industries: ['Artificial Intelligence', 'Semiconductor Manufacturing'], careersUrl: 'https://www.nvidia.com/en-us/about-nvidia/careers/' },
  { id: 'ti', name: 'Texas Instruments', sector: 'Analog & Embedded Chips', companyType: 'Semiconductor', branches: ['ECE', 'EE'], industries: ['Semiconductor Manufacturing', 'EV Manufacturing'], careersUrl: 'https://careers.ti.com/' },
  { id: 'samsung', name: 'Samsung', sector: 'Consumer Tech & Silicon', companyType: 'Product', branches: ['CSE', 'ECE', 'IT'], industries: ['Semiconductor Manufacturing', 'Artificial Intelligence', 'IT and Software'], careersUrl: 'https://www.samsung.com/in/about-us/careers/' },
  { id: 'cisco', name: 'Cisco', sector: 'Networking & Security', companyType: 'Product', branches: ['CSE', 'IT', 'ECE'], industries: ['IT and Software', 'Smart Cities'], careersUrl: 'https://jobs.cisco.com/' },
  { id: 'tcs', name: 'TCS', sector: 'IT Services', companyType: 'Service', branches: ['CSE', 'IT', 'ECE', 'EE', 'ME', 'CE'], industries: ['IT and Software', 'Smart Cities'], careersUrl: 'https://www.tcs.com/careers' },
  { id: 'infosys', name: 'Infosys', sector: 'IT Services', companyType: 'Service', branches: ['CSE', 'IT', 'ECE', 'EE', 'ME'], industries: ['IT and Software'], careersUrl: 'https://www.infosys.com/careers/' },
  { id: 'accenture', name: 'Accenture', sector: 'Consulting & IT', companyType: 'Service', branches: ['CSE', 'IT', 'ECE', 'EE', 'ME'], industries: ['IT and Software', 'Artificial Intelligence'], careersUrl: 'https://www.accenture.com/in-en/careers' },
  { id: 'ibm', name: 'IBM', sector: 'Cloud & Enterprise AI', companyType: 'Product', branches: ['CSE', 'IT', 'ECE'], industries: ['IT and Software', 'Artificial Intelligence'], careersUrl: 'https://www.ibm.com/in-en/employment/' },
  { id: 'oracle', name: 'Oracle', sector: 'Database & Cloud', companyType: 'Product', branches: ['CSE', 'IT', 'ECE'], industries: ['IT and Software'], careersUrl: 'https://www.oracle.com/in/careers/' },
  { id: 'deloitte', name: 'Deloitte', sector: 'Consulting & Cyber', companyType: 'Service', branches: ['CSE', 'IT', 'CE', 'EE', 'ME'], industries: ['IT and Software', 'Infrastructure'], careersUrl: 'https://www2.deloitte.com/in/en/careers.html' },
  { id: 'google', name: 'Google', sector: 'Software & AI', companyType: 'Product', branches: ['CSE', 'IT', 'ECE'], industries: ['IT and Software', 'Artificial Intelligence'], careersUrl: 'https://careers.google.com/' },
  { id: 'microsoft', name: 'Microsoft', sector: 'Cloud & AI', companyType: 'Product', branches: ['CSE', 'IT', 'ECE'], industries: ['IT and Software', 'Artificial Intelligence'], careersUrl: 'https://careers.microsoft.com/' },
  { id: 'amazon', name: 'Amazon', sector: 'Cloud & E-Commerce', companyType: 'Product', branches: ['CSE', 'IT', 'ECE', 'ME'], industries: ['IT and Software', 'Artificial Intelligence'], careersUrl: 'https://www.amazon.jobs/' },
  { id: 'openai', name: 'OpenAI', sector: 'Frontier AI', companyType: 'Product', branches: ['CSE', 'IT'], industries: ['Artificial Intelligence'], careersUrl: 'https://openai.com/careers/' },
  { id: 'meta', name: 'Meta', sector: 'Social & AI Platforms', companyType: 'Product', branches: ['CSE', 'IT', 'ECE'], industries: ['IT and Software', 'Artificial Intelligence'], careersUrl: 'https://www.metacareers.com/' },
];

export const TECHNICAL_SKILLS: TechnicalSkillItem[] = [
  // Mechanical & Manufacturing
  { id: 'sk-me-autocad', name: 'AutoCAD', domain: 'Mechanical and Manufacturing', summary: 'Industry-standard 2D/3D engineering drafting and GD&T documentation.', relatedCareers: [{ title: 'Design Engineer', careerId: 'design-engineer' }], relatedBranches: ['ME', 'CE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://help.autodesk.com/', officialDocLabel: 'Autodesk Help', youtubeQuery: 'AutoCAD mechanical full course' },
  { id: 'sk-me-solidworks', name: 'SolidWorks', domain: 'Mechanical and Manufacturing', summary: 'Parametric 3D CAD assembly, sheet metal, and simulation tool.', relatedCareers: [{ title: 'Design Engineer', careerId: 'design-engineer' }, { title: 'Robotics Engineer', careerId: 'robotics-engineer' }], relatedBranches: ['ME'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://www.solidworks.com/', officialDocLabel: 'SolidWorks', youtubeQuery: 'SolidWorks full course' },
  { id: 'sk-me-catia', name: 'CATIA', domain: 'Mechanical and Manufacturing', summary: 'Surface modeling and digital mock-up platform used in automotive and aerospace.', relatedCareers: [{ title: 'Aerospace Engineer', careerId: 'aerospace-engineer' }, { title: 'Design Engineer', careerId: 'design-engineer' }], relatedBranches: ['ME'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://www.3ds.com/products/catia', officialDocLabel: 'CATIA Docs', youtubeQuery: 'CATIA V5 full course' },
  { id: 'sk-me-robotics', name: 'Robotics', domain: 'Mechanical and Manufacturing', summary: 'Kinematics, actuators, sensors, ROS 2, and autonomous motion planning.', relatedCareers: [{ title: 'Robotics Engineer', careerId: 'robotics-engineer' }], relatedBranches: ['ME', 'ECE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://docs.ros.org/', officialDocLabel: 'ROS 2 Docs', youtubeQuery: 'Robotics ROS 2 full course' },
  { id: 'sk-me-plc', name: 'PLC Programming', domain: 'Mechanical and Manufacturing', summary: 'Ladder logic and structured text control for industrial machinery.', relatedCareers: [{ title: 'Industrial Automation Engineer', careerId: 'industrial-automation-engineer' }], relatedBranches: ['ME', 'EE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://support.industry.siemens.com/', officialDocLabel: 'Siemens Docs', youtubeQuery: 'PLC programming full course' },
  { id: 'sk-me-ind4', name: 'Industry 4.0', domain: 'Mechanical and Manufacturing', summary: 'Smart manufacturing with IIoT telemetry, digital twins, and analytics.', relatedCareers: [{ title: 'Industrial Automation Engineer', careerId: 'industrial-automation-engineer' }], relatedBranches: ['ME', 'EE', 'IT'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://www.isa.org/', officialDocLabel: 'ISA Standards', youtubeQuery: 'Industry 4.0 IIoT full course' },
  { id: 'sk-me-3dp', name: '3D Printing', domain: 'Mechanical and Manufacturing', summary: 'Additive manufacturing workflows, slicing, polymers, and metal prototyping.', relatedCareers: [{ title: 'Design Engineer', careerId: 'design-engineer' }, { title: 'Aerospace Engineer', careerId: 'aerospace-engineer' }], relatedBranches: ['ME'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://help.prusa3d.com/', officialDocLabel: '3D Printing Guide', youtubeQuery: '3D printing additive manufacturing full course' },

  // Civil
  { id: 'sk-ce-autocad', name: 'AutoCAD (Civil)', domain: 'Civil', summary: 'Site plans, floor plans, structural detailing, and road layouts.', relatedCareers: [{ title: 'Structural Engineer', careerId: 'structural-engineer' }, { title: 'Highway Engineer', careerId: 'highway-engineer' }], relatedBranches: ['CE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://help.autodesk.com/', officialDocLabel: 'AutoCAD Docs', youtubeQuery: 'AutoCAD civil engineering full course' },
  { id: 'sk-ce-staad', name: 'STAAD Pro', domain: 'Civil', summary: 'Structural analysis and RCC/steel frame design under IS codes.', relatedCareers: [{ title: 'Structural Engineer', careerId: 'structural-engineer' }], relatedBranches: ['CE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://docs.bentley.com/', officialDocLabel: 'Bentley Docs', youtubeQuery: 'STAAD Pro full course' },
  { id: 'sk-ce-revit', name: 'Revit', domain: 'Civil', summary: '3D architectural, structural, and MEP modeling software.', relatedCareers: [{ title: 'Structural Engineer', careerId: 'structural-engineer' }, { title: 'Construction Project Manager', careerId: 'construction-project-manager' }], relatedBranches: ['CE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://help.autodesk.com/', officialDocLabel: 'Revit Help', youtubeQuery: 'Autodesk Revit full course' },
  { id: 'sk-ce-bim', name: 'BIM', domain: 'Civil', summary: 'Building Information Modeling for clash detection, 4D schedules, and 5D costing.', relatedCareers: [{ title: 'Construction Project Manager', careerId: 'construction-project-manager' }], relatedBranches: ['CE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://www.buildingsmart.org/', officialDocLabel: 'buildingSMART', youtubeQuery: 'BIM civil engineering full course' },
  { id: 'sk-ce-pm', name: 'Project Management', domain: 'Civil', summary: 'WBS, BOQ, contracts, risk control, and stakeholder delivery.', relatedCareers: [{ title: 'Construction Project Manager', careerId: 'construction-project-manager' }], relatedBranches: ['CE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://www.pmi.org/', officialDocLabel: 'PMI Guide', youtubeQuery: 'Construction project management full course' },
  { id: 'sk-ce-plan', name: 'Construction Planning', domain: 'Civil', summary: 'Primavera P6 critical path scheduling, S-curves, and resource leveling.', relatedCareers: [{ title: 'Construction Project Manager', careerId: 'construction-project-manager' }, { title: 'Highway Engineer', careerId: 'highway-engineer' }], relatedBranches: ['CE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://docs.oracle.com/en/industries/construction-engineering/', officialDocLabel: 'Primavera Docs', youtubeQuery: 'Primavera P6 construction planning full course' },

  // Electrical
  { id: 'sk-ee-matlab', name: 'MATLAB', domain: 'Electrical', summary: 'Numerical simulation, Simulink power modeling, and control loops.', relatedCareers: [{ title: 'Power Systems Engineer', careerId: 'power-systems-engineer' }, { title: 'Power Electronics Engineer', careerId: 'power-electronics-engineer' }], relatedBranches: ['EE', 'ECE', 'ME'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://www.mathworks.com/help/', officialDocLabel: 'MathWorks Docs', youtubeQuery: 'MATLAB Simulink full course' },
  { id: 'sk-ee-plc', name: 'PLC', domain: 'Electrical', summary: 'Programmable logic controllers for substations and factory automation.', relatedCareers: [{ title: 'Industrial Automation Engineer', careerId: 'industrial-automation-engineer' }], relatedBranches: ['EE', 'ME'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://support.industry.siemens.com/', officialDocLabel: 'Siemens Support', youtubeQuery: 'PLC electrical automation full course' },
  { id: 'sk-ee-scada', name: 'SCADA', domain: 'Electrical', summary: 'Supervisory control and telemetry for grids, plants, and metro systems.', relatedCareers: [{ title: 'Power Systems Engineer', careerId: 'power-systems-engineer' }, { title: 'Industrial Automation Engineer', careerId: 'industrial-automation-engineer' }], relatedBranches: ['EE', 'ME'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://www.isa.org/', officialDocLabel: 'ISA Portal', youtubeQuery: 'SCADA full course' },
  { id: 'sk-ee-pe', name: 'Power Electronics', domain: 'Electrical', summary: 'Converters, EV inverters, PWM control, and motor drive design.', relatedCareers: [{ title: 'Power Electronics Engineer', careerId: 'power-electronics-engineer' }], relatedBranches: ['EE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://www.ti.com/power-management/overview.html', officialDocLabel: 'TI Power Docs', youtubeQuery: 'Power electronics full course' },
  { id: 'sk-ee-grid', name: 'Smart Grid Technologies', domain: 'Electrical', summary: 'Microgrids, PMUs, renewable integration, and automated load balancing.', relatedCareers: [{ title: 'Power Systems Engineer', careerId: 'power-systems-engineer' }, { title: 'Renewable Energy Engineer', careerId: 'renewable-energy-engineer' }], relatedBranches: ['EE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://cea.nic.in/', officialDocLabel: 'CEA India', youtubeQuery: 'Smart grid technologies full course' },

  // ECE
  { id: 'sk-ece-verilog', name: 'Verilog', domain: 'ECE', summary: 'Hardware description language for RTL modeling and chip verification.', relatedCareers: [{ title: 'VLSI Engineer', careerId: 'vlsi-engineer' }, { title: 'FPGA Engineer', careerId: 'fpga-engineer' }], relatedBranches: ['ECE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://verilator.org/guide/latest/', officialDocLabel: 'Verilator Docs', youtubeQuery: 'Verilog HDL full course' },
  { id: 'sk-ece-c', name: 'Embedded C', domain: 'ECE', summary: 'Low-level C firmware for microcontrollers, drivers, and RTOS devices.', relatedCareers: [{ title: 'Embedded Systems Engineer', careerId: 'embedded-systems-engineer' }], relatedBranches: ['ECE', 'EE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://www.freertos.org/Documentation/00-Overview', officialDocLabel: 'FreeRTOS Docs', youtubeQuery: 'Embedded C programming full course' },
  { id: 'sk-ece-fpga', name: 'FPGA Programming', domain: 'ECE', summary: 'Synthesis, AXI pipelines, and timing closure on programmable silicon.', relatedCareers: [{ title: 'FPGA Engineer', careerId: 'fpga-engineer' }], relatedBranches: ['ECE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://docs.amd.com/', officialDocLabel: 'AMD Xilinx Docs', youtubeQuery: 'FPGA Vivado full course' },
  { id: 'sk-ece-vlsi', name: 'VLSI Design', domain: 'ECE', summary: 'CMOS logic, RTL-to-GDSII physical design, STA, and verification.', relatedCareers: [{ title: 'VLSI Engineer', careerId: 'vlsi-engineer' }, { title: 'Semiconductor Engineer', careerId: 'semiconductor-engineer' }], relatedBranches: ['ECE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://openlane.readthedocs.io/', officialDocLabel: 'OpenLane Docs', youtubeQuery: 'VLSI design full course' },
  { id: 'sk-ece-dsp', name: 'Signal Processing', domain: 'ECE', summary: 'Filters, FFT, sampling, radar, and wireless DSP algorithms.', relatedCareers: [{ title: 'FPGA Engineer', careerId: 'fpga-engineer' }, { title: 'Semiconductor Engineer', careerId: 'semiconductor-engineer' }], relatedBranches: ['ECE', 'EE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://www.mathworks.com/help/signal/', officialDocLabel: 'Signal Processing Docs', youtubeQuery: 'Digital signal processing full course' },

  // IT & Software
  { id: 'sk-it-python', name: 'Python', domain: 'IT and Software', summary: 'Versatile language for backend APIs, automation, data, and AI.', relatedCareers: [{ title: 'Software Engineer', careerId: 'software-engineer' }, { title: 'Data Engineer', careerId: 'data-engineer' }], relatedBranches: ['CSE', 'IT', 'ECE', 'ME'], roadmapUrl: '/languages/python', officialDocUrl: 'https://docs.python.org/3/', officialDocLabel: 'Python Docs', youtubeQuery: 'Python programming full course' },
  { id: 'sk-it-java', name: 'Java', domain: 'IT and Software', summary: 'Enterprise backend language for Spring Boot microservices and Android.', relatedCareers: [{ title: 'Software Engineer', careerId: 'software-engineer' }, { title: 'Backend Developer', careerId: 'backend-developer' }], relatedBranches: ['CSE', 'IT'], roadmapUrl: '/languages/java', officialDocUrl: 'https://docs.oracle.com/en/java/', officialDocLabel: 'Java Docs', youtubeQuery: 'Java programming full course' },
  { id: 'sk-it-aws', name: 'AWS', domain: 'IT and Software', summary: 'Cloud compute, storage, IAM, networking, and managed AI services.', relatedCareers: [{ title: 'Cloud Solutions Architect', careerId: 'cloud-solutions-architect' }, { title: 'Cloud Engineer', careerId: 'cloud-engineer' }], relatedBranches: ['CSE', 'IT'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://docs.aws.amazon.com/', officialDocLabel: 'AWS Docs', youtubeQuery: 'AWS cloud full course' },
  { id: 'sk-it-azure', name: 'Azure', domain: 'IT and Software', summary: 'Enterprise cloud platform for hybrid apps, identity, and data platforms.', relatedCareers: [{ title: 'Cloud Solutions Architect', careerId: 'cloud-solutions-architect' }, { title: 'Site Reliability Engineer (SRE)', careerId: 'site-reliability-engineer' }], relatedBranches: ['CSE', 'IT'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://learn.microsoft.com/en-us/azure/', officialDocLabel: 'Azure Docs', youtubeQuery: 'Microsoft Azure full course' },
  { id: 'sk-it-docker', name: 'Docker', domain: 'IT and Software', summary: 'Containerization for consistent builds across dev, staging, and cloud.', relatedCareers: [{ title: 'DevOps Engineer', careerId: 'devops-engineer' }, { title: 'Site Reliability Engineer (SRE)', careerId: 'site-reliability-engineer' }], relatedBranches: ['CSE', 'IT'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://docs.docker.com/', officialDocLabel: 'Docker Docs', youtubeQuery: 'Docker full course' },
  { id: 'sk-it-k8s', name: 'Kubernetes', domain: 'IT and Software', summary: 'Container orchestration for auto-scaling and resilient cloud workloads.', relatedCareers: [{ title: 'DevOps Engineer', careerId: 'devops-engineer' }, { title: 'Site Reliability Engineer (SRE)', careerId: 'site-reliability-engineer' }], relatedBranches: ['CSE', 'IT'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://kubernetes.io/docs/', officialDocLabel: 'Kubernetes Docs', youtubeQuery: 'Kubernetes full course' },
  { id: 'sk-it-cicd', name: 'CI/CD', domain: 'IT and Software', summary: 'Automated testing, builds, security scans, and deployment pipelines.', relatedCareers: [{ title: 'DevOps Engineer', careerId: 'devops-engineer' }, { title: 'Site Reliability Engineer (SRE)', careerId: 'site-reliability-engineer' }], relatedBranches: ['CSE', 'IT'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://docs.github.com/en/actions', officialDocLabel: 'GitHub Actions Docs', youtubeQuery: 'CI CD GitHub Actions full course' },

  // AI & Machine Learning
  { id: 'sk-ai-tf', name: 'TensorFlow', domain: 'AI and Machine Learning', summary: 'End-to-end open-source platform for training and serving neural networks.', relatedCareers: [{ title: 'Machine Learning Engineer', careerId: 'machine-learning-engineer' }, { title: 'AI Engineer', careerId: 'ai-engineer' }], relatedBranches: ['CSE', 'IT', 'ECE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://www.tensorflow.org/learn', officialDocLabel: 'TensorFlow Docs', youtubeQuery: 'TensorFlow full course' },
  { id: 'sk-ai-torch', name: 'PyTorch', domain: 'AI and Machine Learning', summary: 'Preferred deep learning framework for research, vision, and LLMs.', relatedCareers: [{ title: 'AI Engineer', careerId: 'ai-engineer' }, { title: 'Machine Learning Engineer', careerId: 'machine-learning-engineer' }], relatedBranches: ['CSE', 'IT', 'ECE'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://pytorch.org/docs/stable/index.html', officialDocLabel: 'PyTorch Docs', youtubeQuery: 'PyTorch full course' },
  { id: 'sk-ai-llm', name: 'LLMs', domain: 'AI and Machine Learning', summary: 'Transformers, embeddings, RAG, fine-tuning, and evaluation suites.', relatedCareers: [{ title: 'AI Engineer', careerId: 'ai-engineer' }, { title: 'Generative AI Engineer', careerId: 'generative-ai-engineer' }], relatedBranches: ['CSE', 'IT'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://huggingface.co/docs', officialDocLabel: 'Hugging Face Docs', youtubeQuery: 'Large Language Models LLM full course' },
  { id: 'sk-ai-prompt', name: 'Prompt Engineering', domain: 'AI and Machine Learning', summary: 'Structured prompting, tool calling, grounding, and output validation.', relatedCareers: [{ title: 'AI Engineer', careerId: 'ai-engineer' }, { title: 'Generative AI Engineer', careerId: 'generative-ai-engineer' }], relatedBranches: ['CSE', 'IT'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://ai.google.dev/gemini-api/docs', officialDocLabel: 'Gemini API Docs', youtubeQuery: 'Prompt engineering full course' },
  { id: 'sk-ai-langchain', name: 'LangChain', domain: 'AI and Machine Learning', summary: 'Framework for composing RAG pipelines, retrievers, and AI agents.', relatedCareers: [{ title: 'AI Engineer', careerId: 'ai-engineer' }], relatedBranches: ['CSE', 'IT'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://python.langchain.com/docs/introduction/', officialDocLabel: 'LangChain Docs', youtubeQuery: 'LangChain RAG full course' },
  { id: 'sk-ai-mlops', name: 'MLOps', domain: 'AI and Machine Learning', summary: 'Model registries, drift monitoring, GPU serving, and CI/CD for ML.', relatedCareers: [{ title: 'Machine Learning Engineer', careerId: 'machine-learning-engineer' }, { title: 'AI Engineer', careerId: 'ai-engineer' }], relatedBranches: ['CSE', 'IT'], roadmapUrl: '/roadmaps', officialDocUrl: 'https://mlflow.org/docs/latest/', officialDocLabel: 'MLflow Docs', youtubeQuery: 'MLOps full course' },
];

export const GOVT_OPPORTUNITIES: GovtOpportunityItem[] = [
  { id: 'psu', organization: 'PSU Recruitment (Maharatna & Navratna)', shortName: 'PSUs', category: 'PSU', exam: 'GATE (CS / EE / ME / CE / EC)', eligibleBranches: ['CSE', 'IT', 'ME', 'CE', 'EE', 'ECE'], jobRoles: ['Executive Trainee', 'Management Trainee', 'Engineer Trainee'], eligibility: 'B.Tech/B.E. in relevant branch with minimum % specified per PSU notification; valid GATE score.', officialWebsite: 'https://www.ncs.gov.in/', notificationUrl: 'https://www.ncs.gov.in/', salaryNote: 'Pay scale varies by PSU (verify official advertisement for E1/E2 level).', preparationResources: ['GATE Syllabus & PYQs', 'Core Technical Revision', 'GD & HR Interview Prep'] },
  { id: 'ese', organization: 'UPSC Engineering Services (ESE / IES)', shortName: 'UPSC ESE', category: 'Civil Services', exam: 'UPSC Engineering Services Exam', eligibleBranches: ['CE', 'ME', 'EE', 'ECE'], jobRoles: ['Group A Engineering Officer', 'Assistant Executive Engineer'], eligibility: 'Engineering degree in Civil, Mechanical, Electrical, or Electronics & Telecom; verify age limits on UPSC.', officialWebsite: 'https://upsc.gov.in/', notificationUrl: 'https://upsc.gov.in/examinations/active-exams', salaryNote: 'Group A Central Govt pay level (verify latest UPSC notification).', preparationResources: ['UPSC Active Exams Portal', 'General Studies & Engineering Aptitude', 'Previous Year Conventional Papers'] },
  { id: 'isro', organization: 'Indian Space Research Organisation', shortName: 'ISRO', category: 'Space & R&D', exam: 'ISRO ICRB Scientist/Engineer Exam', eligibleBranches: ['ME', 'ECE', 'CSE', 'EE', 'CE'], jobRoles: ['Scientist / Engineer SC'], eligibility: 'B.E./B.Tech in relevant branch (typically first class / 65%+); confirm latest ICRB notification.', officialWebsite: 'https://www.isro.gov.in/', notificationUrl: 'https://www.isro.gov.in/Careers.html', salaryNote: 'Level 10 Pay Matrix per official ISRO/ICRB advt (verify current DA/allowances).', preparationResources: ['ISRO ICRB Past Papers', 'Core Engineering Fundamentals', 'Technical Interview Prep'] },
  { id: 'drdo', organization: 'Defence Research & Development Organisation', shortName: 'DRDO', category: 'Defence R&D', exam: 'GATE + RAC Screening / Interview', eligibleBranches: ['ME', 'ECE', 'CSE', 'EE'], jobRoles: ['Scientist B'], eligibility: 'First-class B.E./B.Tech + valid GATE score as per RAC advertisement.', officialWebsite: 'https://www.drdo.gov.in/', notificationUrl: 'https://rac.gov.in/', salaryNote: 'Level 10 Pay Matrix per official RAC notification.', preparationResources: ['RAC Portal Alerts', 'GATE Core Revision', 'Final Year Project Deep Dive'] },
  { id: 'railways', organization: 'Indian Railways (RRB / IRMS)', shortName: 'Railways', category: 'Railways', exam: 'RRB JE / SSE / UPSC', eligibleBranches: ['CE', 'ME', 'EE', 'ECE', 'CSE', 'IT'], jobRoles: ['Junior Engineer (JE)', 'Senior Section Engineer', 'IRMS Officer'], eligibility: 'B.E./B.Tech or Diploma in relevant branch; verify official RRB notification.', officialWebsite: 'https://indianrailways.gov.in/', notificationUrl: 'https://www.rrbcdg.gov.in/', salaryNote: 'Pay Level per official RRB/UPSC notification.', preparationResources: ['RRB Official Notices', 'General Science & Aptitude', 'Core Engineering MCQs'] },
  { id: 'barc', organization: 'Bhabha Atomic Research Centre', shortName: 'BARC', category: 'Nuclear R&D', exam: 'BARC OCES / DGFS (Online Exam or GATE)', eligibleBranches: ['ME', 'EE', 'ECE', 'CSE', 'CE'], jobRoles: ['Scientific Officer (Group A)'], eligibility: 'B.E./B.Tech with required percentage in eligible disciplines; verify age limit on official portal.', officialWebsite: 'https://www.barc.gov.in/', notificationUrl: 'https://www.barcocesexam.in/', salaryNote: 'Group A Scientific Officer pay scale per official OCES notification.', preparationResources: ['BARC Mock CBT', 'GATE Technical Notes', 'Deep Fundamentals Interview'] },
  { id: 'army', organization: 'Indian Army Technical Branch', shortName: 'Indian Army', category: 'Defence Forces', exam: 'TGC / SSC Tech + SSB Interview', eligibleBranches: ['CSE', 'IT', 'ME', 'CE', 'EE', 'ECE'], jobRoles: ['Lieutenant (Technical Officer)'], eligibility: 'B.E./B.Tech in notified streams; unmarried candidates meeting age/medical standards.', officialWebsite: 'https://joinindianarmy.nic.in/', notificationUrl: 'https://joinindianarmy.nic.in/', salaryNote: 'Officer Pay Level + Military Service Pay per official notification.', preparationResources: ['SSB Interview Guide', 'OIR & PPDT Practice', 'Physical Standards Prep'] },
  { id: 'navy', organization: 'Indian Navy Technical Branch', shortName: 'Indian Navy', category: 'Defence Forces', exam: 'SSC Technical Entry + SSB', eligibleBranches: ['ME', 'EE', 'ECE', 'CSE', 'IT'], jobRoles: ['Sub Lieutenant (Technical)'], eligibility: 'B.E./B.Tech with minimum 60% aggregate in notified disciplines; verify official advertisement.', officialWebsite: 'https://www.joinindiannavy.gov.in/', notificationUrl: 'https://www.joinindiannavy.gov.in/', salaryNote: 'Officer Pay Level per official Indian Navy notification.', preparationResources: ['SSB Prep', 'Core Technical Basics', 'Medical Fitness Criteria'] },
  { id: 'iaf', organization: 'Indian Air Force Technical Branch', shortName: 'Air Force', category: 'Defence Forces', exam: 'AFCAT + AFSB Interview', eligibleBranches: ['ME', 'EE', 'ECE', 'CSE', 'IT'], jobRoles: ['Flying Officer (Aeronautical Engineer)'], eligibility: 'B.E./B.Tech in notified branches with required aggregate; verify AFCAT notification.', officialWebsite: 'https://afcat.cdac.in/', notificationUrl: 'https://afcat.cdac.in/', salaryNote: 'Officer Pay Level per official AFCAT notification.', preparationResources: ['AFCAT Official Syllabus', 'Verbal & Numerical Ability', 'AFSB Interview Prep'] },
  { id: 'state', organization: 'State Govt Engineering Departments', shortName: 'State PWD', category: 'State Govt', exam: 'State PSC AE / JE Exams', eligibleBranches: ['CE', 'EE', 'ME', 'CSE', 'IT'], jobRoles: ['Assistant Engineer (AE)', 'Junior Engineer (JE)'], eligibility: 'Engineering degree/diploma + state domicile/language criteria per PSC notification.', officialWebsite: 'https://www.india.gov.in/', notificationUrl: 'https://www.ncs.gov.in/', salaryNote: 'Varies by state government pay matrix (verify state PSC advt).', preparationResources: ['State PSC Syllabus', 'State GK', 'Core Technical MCQs'] },
  { id: 'npcil', organization: 'Nuclear Power Corporation of India Ltd.', shortName: 'NPCIL', category: 'PSU / Nuclear', exam: 'GATE Score (Executive Trainee)', eligibleBranches: ['ME', 'EE', 'ECE', 'CE'], jobRoles: ['Executive Trainee (Engineering)'], eligibility: 'B.E./B.Tech with required percentage + valid GATE score in eligible paper.', officialWebsite: 'https://www.npcil.nic.in/', notificationUrl: 'https://www.npcilcareers.co.in/', salaryNote: 'Executive Trainee stipend & scale per official NPCIL notification.', preparationResources: ['GATE Prep', 'Thermodynamics & Power Systems', 'Interview Prep'] },
  { id: 'nhai', organization: 'National Highways Authority of India', shortName: 'NHAI', category: 'Infrastructure', exam: 'GATE Civil / Direct Recruitment', eligibleBranches: ['CE'], jobRoles: ['Deputy Manager (Technical)'], eligibility: 'Civil Engineering degree + valid GATE score as specified in official notification.', officialWebsite: 'https://nhai.gov.in/', notificationUrl: 'https://nhai.gov.in/vacancies.htm', salaryNote: 'Level 10 Pay Matrix per official NHAI recruitment notice.', preparationResources: ['GATE Civil Notes', 'Highway & IRC Codes', 'Structural Engineering Revision'] },
];

export const INDICATIVE_SALARIES: IndicativeSalaryItem[] = [
  { id: 'sal-ai', careerId: 'ai-engineer', career: 'AI Engineer', minLpa: 10, maxLpa: 30, displayRange: '₹10–30 LPA', experienceLevel: 'Fresher to Mid-Level (indicative)', location: 'India (major hubs)', sourceNote: 'Supplied project research range — indicative only.', publicationDate: '2026-12' },
  { id: 'sal-ml', careerId: 'machine-learning-engineer', career: 'Machine Learning Engineer', minLpa: 8, maxLpa: 25, displayRange: '₹8–25 LPA', experienceLevel: 'Fresher to Mid-Level (indicative)', location: 'India (major hubs)', sourceNote: 'Supplied project research range — indicative only.', publicationDate: '2026-12' },
  { id: 'sal-cyber', careerId: 'cybersecurity-engineer', career: 'Cybersecurity Engineer', minLpa: 8, maxLpa: 20, displayRange: '₹8–20 LPA', experienceLevel: 'Fresher to Mid-Level (indicative)', location: 'India (major hubs)', sourceNote: 'Supplied project research range — indicative only.', publicationDate: '2026-12' },
  { id: 'sal-cloud', careerId: 'cloud-engineer', career: 'Cloud Engineer', minLpa: 8, maxLpa: 18, displayRange: '₹8–18 LPA', experienceLevel: 'Fresher to Mid-Level (indicative)', location: 'India (major hubs)', sourceNote: 'Supplied project research range — indicative only.', publicationDate: '2026-12' },
  { id: 'sal-devops', careerId: 'devops-engineer', career: 'DevOps Engineer', minLpa: 8, maxLpa: 20, displayRange: '₹8–20 LPA', experienceLevel: 'Fresher to Mid-Level (indicative)', location: 'India (major hubs)', sourceNote: 'Supplied project research range — indicative only.', publicationDate: '2026-12' },
  { id: 'sal-ds', careerId: 'data-scientist', career: 'Data Scientist', minLpa: 8, maxLpa: 20, displayRange: '₹8–20 LPA', experienceLevel: 'Fresher to Mid-Level (indicative)', location: 'India (major hubs)', sourceNote: 'Supplied project research range — indicative only.', publicationDate: '2026-12' },
  { id: 'sal-blockchain', careerId: 'software-engineer', career: 'Blockchain Developer', minLpa: 8, maxLpa: 30, displayRange: '₹8–30 LPA', experienceLevel: 'Fresher to Mid-Level (indicative)', location: 'India / Remote', sourceNote: 'Supplied project research range — indicative only.', publicationDate: '2026-12' },
  { id: 'sal-robotics', careerId: 'robotics-engineer', career: 'Robotics Engineer', minLpa: 6, maxLpa: 18, displayRange: '₹6–18 LPA', experienceLevel: 'Fresher to Mid-Level (indicative)', location: 'India (Bengaluru, Pune, Chennai)', sourceNote: 'Supplied project research range — indicative only.', publicationDate: '2026-12' },
  { id: 'sal-iot', careerId: 'embedded-systems-engineer', career: 'IoT Engineer', minLpa: 6, maxLpa: 15, displayRange: '₹6–15 LPA', experienceLevel: 'Fresher to Mid-Level (indicative)', location: 'India (major hubs)', sourceNote: 'Supplied project research range — indicative only.', publicationDate: '2026-12' },
  { id: 'sal-arvr', careerId: 'frontend-developer', career: 'AR/VR Developer', minLpa: 8, maxLpa: 20, displayRange: '₹8–20 LPA', experienceLevel: 'Fresher to Mid-Level (indicative)', location: 'India (major hubs)', sourceNote: 'Supplied project research range — indicative only.', publicationDate: '2026-12' },
];
