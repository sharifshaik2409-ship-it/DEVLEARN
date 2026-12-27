export interface ExamCourseDef {
  id: string;
  category: 'domain' | 'language';
  slug: string;
  name: string;
  domainName: string;
  badge: string;
  topics: {
    r1: string[];
    r2: string[];
    r3: string[];
  };
  coreTerms: string[];
  isActive: boolean;
  round1Questions: number;
  round2Questions: number;
  round3Questions: number;
  round1PassMarks: number;
  round2PassMarks: number;
  round3PassMarks: number;
}

export interface ServerQuestion {
  id: string;
  courseId: string;
  round: 1 | 2 | 3;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  topic: string;
  questionText: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  marks: number;
  approvalStatus: 'approved' | 'draft' | 'rejected';
  isActive: boolean;
}

export type PublicQuestion = Omit<ServerQuestion, 'correctIndex' | 'explanation' | 'approvalStatus' | 'isActive'>;

function mkCourse(
  id: string,
  category: 'domain' | 'language',
  name: string,
  domainName: string,
  badge: string,
  r1: string[],
  r2: string[],
  r3: string[],
  coreTerms: string[]
): ExamCourseDef {
  return {
    id,
    category,
    slug: id,
    name,
    domainName,
    badge,
    topics: { r1, r2, r3 },
    coreTerms,
    isActive: true,
    round1Questions: 20,
    round2Questions: 25,
    round3Questions: 50,
    // User-configured explicit pass marks: Round 1 = 12/20, Round 2 = 20/25, Round 3 = 30/50
    round1PassMarks: 12,
    round2PassMarks: 20,
    round3PassMarks: 30,
  };
}

// 42 Career and Technical Domain Courses
export const DOMAIN_COURSES: ExamCourseDef[] = [
  mkCourse('software-engineering', 'domain', 'Software Engineering', 'Software Development', 'SE', ['SDLC', 'Version Control', 'Data Structures', 'Algorithms', 'Unit Testing'], ['Design Patterns', 'SOLID Principles', 'REST APIs', 'Code Reviews', 'CI/CD'], ['Distributed Systems', 'System Design', 'Concurrency', 'Observability', 'Fault Tolerance'], ['Git', 'OOP', 'TDD', 'API Gateway', 'Caching']),
  mkCourse('frontend-development', 'domain', 'Frontend Development', 'Web Development', 'FE', ['HTML5', 'CSS3', 'DOM Basics', 'Responsive Design', 'Accessibility'], ['State Management', 'Async Fetch', 'Forms & Validation', 'Bundlers', 'Routing'], ['Web Performance', 'Core Web Vitals', 'Hydration', 'Security (XSS/CSRF)', 'Design Systems'], ['Semantic HTML', 'Flexbox', 'ARIA', 'Virtual DOM', 'Lazy Loading']),
  mkCourse('backend-development', 'domain', 'Backend Development', 'Web Development', 'BE', ['HTTP Protocol', 'Routing', 'CRUD APIs', 'JSON', 'Environment Config'], ['Authentication', 'Middleware', 'SQL Joins', 'Error Handling', 'Rate Limiting'], ['Database Indexing', 'Message Queues', 'Microservices', 'Caching Strategies', 'Idempotency'], ['REST', 'JWT', 'ORM', 'ACID', 'Load Balancer']),
  mkCourse('full-stack-development', 'domain', 'Full Stack Development', 'Web Development', 'FS', ['Client-Server Model', 'HTML/CSS/JS', 'REST Basics', 'Git Workflows', 'SQL Basics'], ['React Hooks', 'Express APIs', 'Auth Sessions', 'Schema Design', 'Docker Basics'], ['End-to-End Architecture', 'Edge Caching', 'Zero-Downtime Deploys', 'API Security', 'Multi-Tenant SaaS'], ['SPA', 'CORS', 'PostgreSQL', 'CI/CD', 'RBAC']),
  mkCourse('python-development', 'domain', 'Python Development', 'Software Development', 'PY', ['Variables & Types', 'Operators', 'Conditionals', 'Loops', 'Lists & Tuples'], ['Functions & Scope', 'OOP Classes', 'Modules & Packages', 'Exception Handling', 'File I/O'], ['Decorators', 'Generators', 'Asyncio', 'Memory & GIL', 'Performance Profiling'], ['dict', 'list comprehension', 'pytest', 'venv', 'PEP 8']),
  mkCourse('java-development', 'domain', 'Java Development', 'Software Development', 'JV', ['JVM & JDK', 'Primitive Types', 'Control Flow', 'Arrays', 'Strings'], ['OOP Inheritance', 'Interfaces', 'Collections Framework', 'Exceptions', 'Streams API'], ['Multithreading', 'Garbage Collection', 'Spring Boot DI', 'JPA Transactions', 'Memory Model'], ['HashMap', 'ArrayList', 'Lambda', 'CompletableFuture', 'Maven']),
  mkCourse('javascript-development', 'domain', 'JavaScript Development', 'Web Development', 'JS', ['Variables (let/const)', 'Data Types', 'Functions', 'Arrays & Objects', 'Operators'], ['Closures', 'Promises', 'Async/Await', 'ES Modules', 'Event Delegation'], ['Event Loop', 'Prototypal Inheritance', 'WeakMap & Memory', 'Web Workers', 'Proxy & Reflect'], ['HOF', 'Destructuring', 'JSON', 'Strict Mode', 'Fetch API']),
  mkCourse('react-development', 'domain', 'React Development', 'Web Development', 'RX', ['JSX Syntax', 'Props', 'useState', 'Conditional Rendering', 'Lists & Keys'], ['useEffect', 'useMemo & useCallback', 'Custom Hooks', 'Context API', 'Controlled Forms'], ['React Fiber', 'Server Components', 'Error Boundaries', 'Suspense', 'Render Optimization'], ['Reconciliation', 'StrictMode', 'Reducer', 'Code Splitting', 'Portals']),
  mkCourse('data-analytics', 'domain', 'Data Analytics', 'Data & Analytics', 'DA', ['Excel Formulas', 'Data Types', 'Descriptive Stats', 'CSV Cleaning', 'Charts'], ['SQL Aggregations', 'Pivot Tables', 'KPI Design', 'Cohort Analysis', 'Data Storytelling'], ['A/B Testing', 'Window Functions', 'Statistical Inference', 'BI Governance', 'Predictive Trends'], ['XLOOKUP', 'GROUP BY', 'Median', 'Outliers', 'Dashboard']),
  mkCourse('data-science', 'domain', 'Data Science', 'Data & Analytics', 'DS', ['Probability Basics', 'Pandas DataFrames', 'NumPy Arrays', 'Exploratory Analysis', 'Missing Data'], ['Hypothesis Testing', 'Linear Regression', 'Feature Engineering', 'Cross-Validation', 'Classification Metrics'], ['Bayesian Inference', 'Causal Analysis', 'Model Interpretability', 'Experimentation Design', 'Time Series'], ['p-value', 'ROC-AUC', 'F1-Score', 'Variance', 'StandardScaler']),
  mkCourse('artificial-intelligence', 'domain', 'Artificial Intelligence', 'AI & Machine Learning', 'AI', ['AI vs ML vs DL', 'Search Algorithms', 'Knowledge Graphs', 'Heuristics', 'AI Ethics'], ['Supervised Learning', 'Evaluation Metrics', 'Neural Net Basics', 'Embeddings', 'Model Deployment'], ['Agentic Systems', 'Alignment & Safety', 'Multi-Modal Models', 'Reasoning Pipelines', 'GPU Inference'], ['BFS/DFS', 'Tokenization', 'Attention', 'Hallucination', 'Benchmarking']),
  mkCourse('machine-learning', 'domain', 'Machine Learning', 'AI & Machine Learning', 'ML', ['Train/Test Split', 'Regression', 'Classification', 'Overfitting', 'Distance Metrics'], ['Decision Trees', 'Random Forests', 'Gradient Boosting', 'SVM', 'Hyperparameter Tuning'], ['Regularization Theory', 'Feature Selection', 'Drift Detection', 'MLOps Pipelines', 'Ensemble Stacking'], ['Bias-Variance', 'L1/L2', 'k-Fold', 'XGBoost', 'SHAP']),
  mkCourse('generative-ai', 'domain', 'Generative AI', 'AI & Machine Learning', 'GA', ['Prompt Structure', 'Tokens & Context', 'Temperature', 'Text Generation', 'Safety Basics'], ['RAG Pipelines', 'Vector Databases', 'Function Calling', 'Structured Outputs', 'Few-Shot Prompting'], ['LoRA Fine-Tuning', 'Eval Harnesses', 'Prompt Injection Defense', 'Quantization', 'Agent Routing'], ['Embeddings', 'Chunking', 'Cosine Similarity', 'Top-p', 'Grounding']),
  mkCourse('deep-learning', 'domain', 'Deep Learning', 'AI & Machine Learning', 'DL', ['Perceptrons', 'Activation Functions', 'Loss Functions', 'Gradient Descent', 'Epochs & Batches'], ['Backpropagation', 'CNNs', 'RNNs/LSTMs', 'BatchNorm', 'Dropout'], ['Transformers', 'Self-Attention', 'Diffusion Models', 'Mixed Precision', 'Distributed Training'], ['ReLU', 'Softmax', 'Adam', 'Tensor', 'Vanishing Gradient']),
  mkCourse('natural-language-processing', 'domain', 'Natural Language Processing', 'AI & Machine Learning', 'NL', ['Tokenization', 'Stemming & Lemmatization', 'Stopwords', 'Bag of Words', 'TF-IDF'], ['Word Embeddings', 'Named Entity Recognition', 'Sentiment Analysis', 'Seq2Seq', 'BLEU/ROUGE'], ['Transformer Encoders', 'RLHF', 'Cross-Lingual NLP', 'Information Retrieval', 'Long-Context Models'], ['BERT', 'N-gram', 'POS Tagging', 'Subword', 'Attention Mask']),
  mkCourse('data-engineering', 'domain', 'Data Engineering', 'Data & Analytics', 'DE', ['ETL vs ELT', 'CSV/Parquet', 'SQL Basics', 'Data Types', 'Schema Basics'], ['Data Lakes', 'Star Schema', 'Apache Airflow', 'Spark Basics', 'Incremental Loads'], ['Stream Processing', 'Data Quality SLAs', 'Partitioning & Bucketing', 'CDC Pipelines', 'Lakehouse Architecture'], ['Kafka', 'OLAP', 'Idempotency', 'SCD Type 2', 'Lineage']),
  mkCourse('sql-database-management', 'domain', 'SQL and Database Management', 'Database', 'DB', ['SELECT/WHERE', 'INSERT/UPDATE', 'Primary Keys', 'Foreign Keys', 'ORDER BY'], ['JOIN Types', 'GROUP BY/HAVING', 'Subqueries', 'Normalization', 'Views'], ['Window Functions', 'Query Plans', 'B-Tree Indexes', 'Transactions & Isolation', 'Deadlock Handling'], ['ACID', '3NF', 'CTE', 'EXPLAIN', 'MVCC']),
  mkCourse('cloud-computing', 'domain', 'Cloud Computing', 'Cloud & Infrastructure', 'CC', ['IaaS/PaaS/SaaS', 'Public vs Private', 'Regions & AZs', 'Virtual Machines', 'Object Storage'], ['IAM & Least Privilege', 'VPC Subnets', 'Load Balancing', 'Auto Scaling', 'Serverless'], ['Multi-Region DR', 'FinOps', 'Zero-Trust Networking', 'Cloud-Native Patterns', 'Service Mesh'], ['SLA', 'RTO/RPO', 'CDN', 'DNS', 'Containers']),
  mkCourse('aws', 'domain', 'AWS', 'Cloud & Infrastructure', 'AW', ['EC2', 'S3', 'IAM Users/Roles', 'RDS', 'CloudWatch'], ['VPC Peering', 'Lambda', 'DynamoDB', 'SQS/SNS', 'Auto Scaling Groups'], ['Well-Architected', 'EKS', 'Cross-Account IAM', 'CloudFront + WAF', 'Multi-Region Failover'], ['S3 Glacier', 'ALB', 'Route 53', 'CloudFormation', 'KMS']),
  mkCourse('microsoft-azure', 'domain', 'Microsoft Azure', 'Cloud & Infrastructure', 'AZ', ['Azure VMs', 'Blob Storage', 'Resource Groups', 'Entra ID', 'Azure SQL'], ['Virtual Networks', 'Azure Functions', 'App Service', 'Key Vault', 'Cosmos DB'], ['AKS Architecture', 'Landing Zones', 'Private Endpoints', 'Azure Monitor', 'DR Site Recovery'], ['RBAC', 'ARM/Bicep', 'NSG', 'Front Door', 'Managed Identity']),
  mkCourse('google-cloud', 'domain', 'Google Cloud', 'Cloud & Infrastructure', 'GC', ['Compute Engine', 'Cloud Storage', 'IAM Roles', 'Cloud SQL', 'VPC Basics'], ['Cloud Run', 'BigQuery', 'Pub/Sub', 'Cloud Functions', 'Cloud Build'], ['GKE Autopilot', 'Shared VPC', 'AlloyDB Scaling', 'Anthos/Hybrid', 'VPC Service Controls'], ['IAM', 'Artifact Registry', 'Cloud Armor', 'Terraform', 'IAM Conditions']),
  mkCourse('devops', 'domain', 'DevOps', 'Cloud & Infrastructure', 'DO', ['Git Branching', 'Linux CLI', 'Shell Scripting', 'Build Tools', 'HTTP/SSH'], ['Dockerfiles', 'CI/CD Pipelines', 'Jenkins/Actions', 'Nginx Reverse Proxy', 'Secrets Management'], ['Kubernetes Scheduling', 'Blue-Green & Canary', 'Terraform State', 'Prometheus/Grafana', 'GitOps'], ['Container', 'Pod', 'Helm', 'SRE', 'SLO']),
  mkCourse('cybersecurity', 'domain', 'Cybersecurity', 'Security', 'CS', ['CIA Triad', 'Phishing & Malware', 'MFA', 'Firewalls', 'Encryption Basics'], ['OWASP Top 10', 'IDS/IPS', 'SIEM Monitoring', 'Incident Response', 'Hashing & Salting'], ['Zero Trust', 'Threat Modeling', 'SOC Automation', 'PKI Architecture', 'Supply Chain Security'], ['TLS', 'RBAC', 'CVE', 'Least Privilege', 'Defense in Depth']),
  mkCourse('ethical-hacking', 'domain', 'Ethical Hacking', 'Security', 'EH', ['Reconnaissance', 'Scanning Basics', 'Port Numbers', 'Vulnerability Concepts', 'Rules of Engagement'], ['SQL Injection', 'XSS Prevention', 'Burp Suite Workflow', 'Privilege Escalation', 'Wireless Audits'], ['Red Team Methodology', 'Kerberoasting', 'Container Escapes', 'Post-Exploitation', 'Remediation Reporting'], ['Nmap', 'CVE', 'CVSS', 'Pen Test', 'Responsible Disclosure']),
  mkCourse('network-security', 'domain', 'Network Security', 'Security', 'NS', ['OSI Model', 'TCP/UDP', 'IP Addressing', 'DNS Security', 'Subnetting'], ['VPN & IPsec', 'Firewall Rules', 'VLAN Segmentation', 'TLS Handshake', 'NAT'], ['DDoS Mitigation', 'BGP Security', 'Zero-Trust Access', 'Packet Inspection', 'Micro-Segmentation'], ['IDS', 'SSH', 'SNMP', 'WPA3', 'MAC Filtering']),
  mkCourse('android-development', 'domain', 'Android Development', 'Mobile Development', 'AD', ['Activity Lifecycle', 'Layouts & Views', 'Intents', 'Gradle Basics', 'Android Manifest'], ['Jetpack Compose', 'ViewModel & LiveData', 'Room DB', 'Retrofit APIs', 'Navigation'], ['Coroutines & Flow', 'Dependency Injection', 'Offline-First Sync', 'Play Security', 'Performance Profiling'], ['APK', 'AAB', 'Hilt', 'WorkManager', 'ANR']),
  mkCourse('ui-ux-design', 'domain', 'UI/UX Design', 'Design', 'UX', ['Visual Hierarchy', 'Typography', 'Color Contrast', 'Wireframes', 'User Personas'], ['Design Systems', 'Auto Layout', 'Usability Testing', 'Information Architecture', 'Prototyping'], ['WCAG AA/AAA', 'Interaction Physics', 'Design Tokens', 'Heuristic Audits', 'Research Synthesis'], ['Grid', 'Spacing', 'Fitts Law', 'A11y', 'Component Variant']),
  mkCourse('product-management', 'domain', 'Product Management', 'Product Management', 'PM', ['User Discovery', 'Problem Statements', 'MVP Scope', 'Roadmaps', 'Stakeholder Alignment'], ['PRD Writing', 'OKRs & KPIs', 'RICE Prioritization', 'A/B Experiments', 'Agile Sprints'], ['Growth Loops', 'Pricing Strategy', 'PLG Metrics', 'North Star Metric', 'Platform Economics'], ['CAC', 'LTV', 'Churn', 'Retention', 'Backlog']),
  mkCourse('business-analytics', 'domain', 'Business Analytics', 'Data & Analytics', 'BA', ['Business KPIs', 'Excel Modeling', 'Requirements Gathering', 'Process Mapping', 'Reporting'], ['SQL Analysis', 'Forecasting', 'Root-Cause Analysis', 'Dashboarding', 'Variance Analysis'], ['Decision Modeling', 'Scenario Planning', 'Executive Storytelling', 'ROI Frameworks', 'Governance'], ['SWOT', 'ROI', 'KPI', 'BRD', 'Sensitivity']),
  mkCourse('social-media-management', 'domain', 'Social Media Management', 'Business & Marketing', 'SM', ['Platform Formats', 'Content Calendars', 'Audience Personas', 'Copywriting', 'Hashtag Basics'], ['Engagement Metrics', 'Creator Workflows', 'Paid Boost Basics', 'Community Moderation', 'Brand Voice'], ['Attribution Modeling', 'Viral Retention', 'Crisis Comms', 'Funnel Conversion', 'Analytics Strategy'], ['CTR', 'Reach', 'Impressions', 'UGC', 'ERP']),
  mkCourse('robotics', 'domain', 'Robotics', 'Mechanical & Manufacturing', 'RB', ['Sensors & Actuators', 'Degrees of Freedom', 'Microcontrollers', 'PWM Basics', 'Coordinate Frames'], ['Kinematics', 'PID Control', 'ROS 2 Nodes', 'LiDAR & Vision', 'Path Planning'], ['SLAM', 'Inverse Kinematics', 'MPC Control', 'Sensor Fusion', 'Safety Standards'], ['Servo', 'IMU', 'Odometry', 'Kalman Filter', 'URDF']),
  mkCourse('internet-of-things', 'domain', 'Internet of Things', 'Electronics & Semiconductor', 'IO', ['Sensors & ADC', 'GPIO', 'Wi-Fi vs BLE', 'Arduino/ESP32', 'Cloud Basics'], ['MQTT Protocol', 'Low-Power Modes', 'Edge Gateways', 'Time-Series DB', 'OTA Updates'], ['Device Security', 'LoRaWAN', 'Digital Twins', 'Fleet Provisioning', 'Edge Inference'], ['Broker', 'TLS', 'PWM', 'SPI/I2C', 'CoAP']),
  mkCourse('embedded-systems', 'domain', 'Embedded Systems', 'Electronics & Semiconductor', 'EM', ['Binary & Hex', 'Memory Map', 'GPIO & Timers', 'Interrupts', 'Datasheets'], ['UART/SPI/I2C', 'DMA', 'Watchdog Timers', 'RTOS Tasks', 'Bit Manipulation'], ['Bootloaders', 'Lock-Free Buffers', 'Low-Level Debugging', 'Power Budgeting', 'Functional Safety'], ['ISR', 'Mutex', 'SRAM', 'Flash', 'JTAG']),
  mkCourse('vlsi-design', 'domain', 'VLSI Design', 'Electronics & Semiconductor', 'VL', ['Boolean Algebra', 'Logic Gates', 'Flip-Flops', 'CMOS Basics', 'Number Systems'], ['Verilog RTL', 'FSM Design', 'Synthesis', 'Testbenches', 'Setup & Hold Time'], ['Static Timing Analysis', 'Clock Domain Crossing', 'UVM Verification', 'Floorplanning', 'DFT/BIST'], ['ASIC', 'FPGA', 'GDSII', 'Slack', 'Metastability']),
  mkCourse('electrical-engineering', 'domain', 'Electrical Engineering', 'Electrical Engineering', 'EE', ['Ohms & Kirchhoff Laws', 'AC/DC Circuits', 'Transformers', 'Induction Motors', 'Safety Earthing'], ['Power Factor', 'Three-Phase Systems', 'Protection Relays', 'Power Electronics', 'SCADA Basics'], ['Load Flow Analysis', 'Short-Circuit Faults', 'Smart Grid Controls', 'Harmonics Mitigation', 'HVDC'], ['kVA', 'PID', 'PWM', 'Busbar', 'Switchgear']),
  mkCourse('mechanical-engineering', 'domain', 'Mechanical Engineering', 'Mechanical & Manufacturing', 'ME', ['Statics & Dynamics', 'Stress & Strain', 'Thermodynamics Laws', 'Fluid Basics', 'Engineering Drawing'], ['GD&T', 'Heat Transfer', 'CNC Machining', 'Material Selection', 'Mechanism Design'], ['FEA Simulation', 'CFD Flow', 'Fatigue Life', 'Vibration Analysis', 'DFM/DFA'], ['CAD', 'CAM', 'Factor of Safety', 'Torque', 'Tolerance']),
  mkCourse('civil-engineering', 'domain', 'Civil Engineering', 'Civil Engineering', 'CE', ['Concrete Grades', 'Surveying', 'Soil Types', 'Units & Estimation', 'Beam Basics'], ['RCC Design', 'Steel Structures', 'BOQ & Costing', 'Water Supply', 'Foundation Types'], ['Earthquake Design', 'Bridge Loads', 'Geotechnical Stability', 'Transportation Design', '5D BIM'], ['IS 456', 'M25', 'Bending Moment', 'Shear Force', 'CBR']),
  mkCourse('autocad', 'domain', 'AutoCAD', 'Mechanical & Manufacturing', 'AC', ['Coordinates', 'Lines & Polylines', 'Layers', 'OSNAP', 'Trim & Offset'], ['Blocks & Attributes', 'Dimensioning', 'Hatch Patterns', 'Paper Space Layouts', 'Xrefs'], ['Dynamic Blocks', 'Sheet Sets', 'Annotation Scaling', 'Template Standards', 'Plot Automation'], ['DWG', 'UCS', 'Viewport', 'Linetype', 'Title Block']),
  mkCourse('solidworks', 'domain', 'SolidWorks', 'Mechanical & Manufacturing', 'SW', ['Sketch Constraints', 'Extrude & Revolve', 'Fillets & Chamfers', 'Design Tree', 'Planes'], ['Assemblies & Mates', 'Sheet Metal', 'Engineering Drawings', 'Configurations', 'Bill of Materials'], ['Surfacing', 'Simulation FEA', 'Interference Check', 'Parametric Equations', 'Weldments'], ['Fully Defined', 'STEP', 'STL', 'BOM', 'Draft Angle']),
  mkCourse('digital-marketing', 'domain', 'Digital Marketing', 'Business & Marketing', 'DM', ['SEO Basics', 'SEM vs SEO', 'Email Lists', 'Landing Pages', 'Marketing Funnel'], ['Keyword Research', 'Google Analytics', 'Conversion Optimization', 'Retargeting', 'CPC/CPM'], ['Multi-Touch Attribution', 'LTV:CAC Economics', 'Programmatic Ads', 'Lifecycle Automation', 'Growth Analytics'], ['CTR', 'SERP', 'Bounce Rate', 'UTM', 'ROAS']),
  mkCourse('power-bi', 'domain', 'Power BI', 'Data & Analytics', 'PB', ['Data Import', 'Power Query Basics', 'Visual Types', 'Filters & Slicers', 'Publishing'], ['Star Schema', 'DAX Measures', 'Row-Level Security', 'Relationships', 'Tooltips'], ['DAX Context Transition', 'Incremental Refresh', 'Composite Models', 'Performance Analyzer', 'Governance'], ['CALCULATE', 'FILTER', 'SUMX', 'KPI', 'Gateway']),
  mkCourse('excel', 'domain', 'Excel', 'Data & Analytics', 'EX', ['Cell References', 'SUM/AVERAGE/IF', 'Sorting & Filtering', 'Conditional Formatting', 'Data Validation'], ['XLOOKUP/INDEX-MATCH', 'Pivot Tables', 'SUMIFS/COUNTIFS', 'Charts', 'Power Query'], ['Dynamic Arrays', 'LET & LAMBDA', 'Financial Modeling', 'Macros/VBA Basics', 'Solver Optimization'], ['Absolute Ref', 'PivotChart', 'ARRAY', 'CSV', 'What-If']),
];

// 13 Separate Programming Language Examinations (never mixed with domain exams!)
export const LANGUAGE_COURSES: ExamCourseDef[] = [
  mkCourse('lang-python', 'language', 'Python', 'Programming Languages', 'PY', ['Variables & Types', 'Operators', 'Conditionals', 'Loops', 'Lists & Strings'], ['Functions', 'OOP', 'Dictionaries & Sets', 'Exceptions', 'File Handling'], ['Decorators', 'Generators', 'Context Managers', 'Asyncio', 'Memory & GIL'], ['len()', 'def', 'dict', 'try/except', 'yield']),
  mkCourse('lang-java', 'language', 'Java', 'Programming Languages', 'JV', ['JDK/JRE/JVM', 'Data Types', 'Loops & Switch', 'Arrays', 'Strings'], ['Classes & OOP', 'Interfaces', 'Collections', 'Exceptions', 'Generics'], ['Concurrency', 'Streams', 'JVM GC', 'Memory Model', 'Reflection'], ['final', 'static', 'HashMap', 'Runnable', 'Optional']),
  mkCourse('lang-javascript', 'language', 'JavaScript', 'Programming Languages', 'JS', ['let/const/var', 'Primitives', 'Conditionals', 'Arrays', 'Objects'], ['Closures', 'Promises', 'async/await', 'Array Methods', 'DOM Events'], ['Event Loop', 'Prototypes', 'Symbols', 'WeakMap', 'Performance'], ['===', 'map()', 'fetch()', 'this', 'Microtask']),
  mkCourse('lang-typescript', 'language', 'TypeScript', 'Programming Languages', 'TS', ['Basic Types', 'Interfaces', 'Type Aliases', 'Enums', 'Functions'], ['Generics', 'Union/Intersection', 'Type Narrowing', 'Utility Types', 'Classes'], ['Conditional Types', 'Mapped Types', 'Template Literals', 'Infer Keyword', 'Declaration Merging'], ['unknown', 'never', 'readonly', 'Partial<T>', 'tsconfig']),
  mkCourse('lang-c', 'language', 'C', 'Programming Languages', 'C', ['printf/scanf', 'Data Types', 'Operators', 'Loops', 'Functions'], ['Pointers', 'Arrays & Strings', 'Structs & Unions', 'File I/O', 'Preprocessor'], ['Dynamic Memory', 'Function Pointers', 'Undefined Behavior', 'Memory Alignment', 'Bitfields'], ['malloc', 'free', 'NULL', 'sizeof', 'const']),
  mkCourse('lang-cpp', 'language', 'C++', 'Programming Languages', 'C+', ['Syntax & I/O', 'Variables', 'Control Flow', 'References', 'Functions'], ['OOP & Inheritance', 'STL Vectors/Maps', 'Templates', 'Smart Pointers', 'Exceptions'], ['Move Semantics', 'RAII', 'Concurrency', 'CRTP', 'Cache Locality'], ['unique_ptr', 'std::move', 'virtual', 'auto', 'lambda']),
  mkCourse('lang-csharp', 'language', 'C#', 'Programming Languages', 'C#', ['Types & Var', 'Properties', 'Loops', 'Methods', 'Arrays'], ['LINQ', 'Async/Await', 'Interfaces', 'Generics', 'Events/Delegates'], ['Span<T>', 'Memory & GC', 'Records', 'Expression Trees', 'Concurrency'], ['Task', 'IEnumerable', 'using', 'nullability', 'struct']),
  mkCourse('lang-go', 'language', 'Go', 'Programming Languages', 'GO', ['Packages', 'Variables & :=', 'Slices & Arrays', 'Maps', 'Control Flow'], ['Structs & Methods', 'Interfaces', 'Error Handling', 'Goroutines', 'Channels'], ['Context Cancellation', 'Select & Race Free', 'Reflection', 'GC Tuning', 'Memory Escape'], ['defer', 'go func', 'WaitGroup', 'sync.Mutex', 'interface{}']),
  mkCourse('lang-php', 'language', 'PHP', 'Programming Languages', 'PH', ['Echo & Variables', 'Arrays', 'Loops', 'Functions', 'Superglobals'], ['OOP & Traits', 'Namespaces', 'PDO Prepared SQL', 'Sessions', 'Composer'], ['OPcache', 'PSR Standards', 'Attributes', 'Generators', 'Security Hardening'], ['isset()', 'PDO', '===', 'array_map', 'password_hash']),
  mkCourse('lang-sql', 'language', 'SQL', 'Programming Languages', 'SQ', ['SELECT/FROM', 'WHERE', 'ORDER BY', 'DISTINCT', 'LIMIT'], ['INNER/LEFT JOIN', 'GROUP BY', 'HAVING', 'CASE WHEN', 'Subqueries'], ['Window Functions', 'CTEs & Recursive', 'Indexing', 'Transactions', 'Execution Plans'], ['COUNT(*)', 'COALESCE', 'ROW_NUMBER()', 'EXPLAIN', 'COMMIT']),
  mkCourse('lang-kotlin', 'language', 'Kotlin', 'Programming Languages', 'KT', ['val vs var', 'Null Safety', 'When Expression', 'Loops', 'Functions'], ['Data Classes', 'Extension Functions', 'Collections', 'Sealed Classes', 'Lambdas'], ['Coroutines & Flow', 'Inline Reified', 'Delegation', 'DSL Builders', 'Interop'], ['?.', '?:', 'suspend', 'object', 'lateinit']),
  mkCourse('lang-swift', 'language', 'Swift', 'Programming Languages', 'SW', ['let vs var', 'Optionals', 'Arrays/Dicts', 'Switch', 'Functions'], ['Structs vs Classes', 'Protocols', 'Closures', 'Error Handling', 'Codable'], ['Swift Concurrency', 'Actors', 'ARC & Weak/Unowned', 'Generics', 'Property Wrappers'], ['guard', 'if let', 'async/await', 'enum', 'struct']),
  mkCourse('lang-r', 'language', 'R', 'Programming Languages', 'R', ['Vectors', 'Data Frames', 'Factors', 'Functions', 'Subsetting'], ['dplyr Verbs', 'ggplot2 Layers', 'tidyr Reshaping', 'Apply Family', 'Dates'], ['Non-Standard Eval', 'Statistical Models', 'Vectorization', 'Memory Copy-on-Mod', 'Rcpp'], ['<-', '%>%', 'tibble', 'lm()', 'NA']),
];

export const ALL_EXAM_COURSES: ExamCourseDef[] = [...DOMAIN_COURSES, ...LANGUAGE_COURSES];

// Curated hand-written questions for key popular tracks to ensure razor-sharp accuracy
const HANDWRITTEN_QUESTIONS: Record<string, Partial<Record<1 | 2 | 3, Array<{ topic: string; q: string; opts: [string, string, string, string]; ans: 0 | 1 | 2 | 3; exp: string }>>>> = {
  'lang-python': {
    1: [
      { topic: 'Data Types', q: 'Which Python data type is immutable and ordered?', opts: ['list', 'tuple', 'dict', 'set'], ans: 1, exp: 'Tuples preserve order and cannot be modified after creation.' },
      { topic: 'Operators', q: 'What is the output of `7 // 2` in Python 3?', opts: ['3.5', '3', '4', '1'], ans: 1, exp: 'The `//` operator performs floor division, returning 3.' },
      { topic: 'Variables', q: 'Which keyword defines a function in Python?', opts: ['function', 'func', 'def', 'lambda_def'], ans: 2, exp: 'Python uses `def` to declare named functions.' },
      { topic: 'Strings', q: 'What does `len("DEVLEARN")` return?', opts: ['7', '8', '9', '6'], ans: 1, exp: '"DEVLEARN" has 8 characters.' },
      { topic: 'Lists', q: 'Which method appends a single element to the end of a list?', opts: ['add()', 'push()', 'append()', 'insert_end()'], ans: 2, exp: 'list.append(x) adds x to the end of the list in place.' },
    ],
    2: [
      { topic: 'Functions', q: 'What does `*args` allow a Python function to accept?', opts: ['Only keyword arguments', 'A variable number of positional arguments', 'Exactly two arguments', 'Only integer arguments'], ans: 1, exp: '`*args` collects extra positional arguments into a tuple.' },
      { topic: 'Exceptions', q: 'Which block always executes in a try/except structure regardless of whether an exception occurred?', opts: ['else', 'catch', 'finally', 'always'], ans: 2, exp: '`finally` runs cleanup code whether or not an exception is raised.' },
    ],
    3: [
      { topic: 'Generators', q: 'What keyword turns a regular Python function into a lazy generator?', opts: ['return', 'yield', 'async', 'iter'], ans: 1, exp: '`yield` suspends execution and produces values one at a time.' },
      { topic: 'Concurrency', q: 'Why does the CPython GIL primarily limit CPU-bound multi-threaded code?', opts: ['It blocks disk I/O', 'It allows only one thread to execute Python bytecode at a time', 'It disables recursion', 'It limits RAM to 4 GB'], ans: 1, exp: 'CPython’s GIL serializes Python bytecode execution across threads in one process.' },
    ],
  },
  'lang-sql': {
    1: [
      { topic: 'SELECT', q: 'Which clause filters rows before grouping in SQL?', opts: ['HAVING', 'WHERE', 'ORDER BY', 'LIMIT'], ans: 1, exp: 'WHERE filters individual rows before GROUP BY aggregates them.' },
      { topic: 'Keys', q: 'What uniquely identifies each row in a relational table?', opts: ['Foreign Key', 'Primary Key', 'Index Note', 'Alias'], ans: 1, exp: 'A Primary Key enforces uniqueness and non-nullability.' },
    ],
    2: [
      { topic: 'JOINs', q: 'Which JOIN returns all rows from the left table and matched rows from the right table?', opts: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'RIGHT ONLY'], ans: 1, exp: 'LEFT JOIN keeps every left-table row and fills unmatched right columns with NULL.' },
    ],
    3: [
      { topic: 'Window Functions', q: 'Which function assigns consecutive ranks with no gaps for ties?', opts: ['RANK()', 'DENSE_RANK()', 'ROW_NUMBER()', 'NTILE()'], ans: 1, exp: 'DENSE_RANK() assigns identical ranks to ties without skipping numbers.' },
    ],
  },
};

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Generates an accurate, non-repeating, course-specific approved question bank
 * (20 R1 + 25 R2 + 50 R3 = 95 MCQs per course).
 * Admin-created custom questions are merged on top of this base bank inside examStore.
 */
export function buildBaseQuestionsForCourse(course: ExamCourseDef): ServerQuestion[] {
  const questions: ServerQuestion[] = [];
  const rounds: Array<{ round: 1 | 2 | 3; count: number; difficulty: 'Beginner' | 'Intermediate' | 'Advanced'; topics: string[] }> = [
    { round: 1, count: course.round1Questions, difficulty: 'Beginner', topics: course.topics.r1 },
    { round: 2, count: course.round2Questions, difficulty: 'Intermediate', topics: course.topics.r2 },
    { round: 3, count: course.round3Questions, difficulty: 'Advanced', topics: course.topics.r3 },
  ];

  // Cross-course distractors to keep options technically distinct & grounded
  const distractorPool = [
    'Skipping requirement validation and hardcoding runtime assumptions',
    'Exposing privileged credentials directly inside client-side bundles',
    'Disabling all automated tests and error logging in production',
    'Storing unindexed duplicate records with no schema constraints',
    'Relying on manual unverified edits instead of repeatable workflows',
    'Ignoring edge cases, boundary inputs, and failure recovery paths',
    'Removing monitoring metrics and access control checks permanently',
    'Using unbounded loops without termination conditions or backoff',
  ];

  for (const r of rounds) {
    const handwritten = HANDWRITTEN_QUESTIONS[course.id]?.[r.round] || [];
    let idx = 0;

    for (const hw of handwritten) {
      if (idx >= r.count) break;
      questions.push({
        id: `${course.id}-r${r.round}-hw-${idx + 1}`,
        courseId: course.id,
        round: r.round,
        difficulty: r.difficulty,
        topic: hw.topic,
        questionText: hw.q,
        options: hw.opts,
        correctIndex: hw.ans,
        explanation: hw.exp,
        marks: 1,
        approvalStatus: 'approved',
        isActive: true,
      });
      idx++;
    }

    const r1Templates = [
      (t: string, term: string, n: number) => ({
        q: `In ${course.name}, what is the primary goal of applying ${t} effectively?`,
        correct: `To establish clear, reliable foundations around ${term} and maintainable ${t.toLowerCase()}`,
        exp: `Strong fundamentals in ${t} ensure predictable behavior when working with ${term} in ${course.name}.`,
        d: [
          `To bypass ${t.toLowerCase()} rules so ${term} skips validation`,
          `To replace all ${course.name} tooling with unrelated manual spreadsheets`,
          `To duplicate configuration #${n} without documenting expected behavior`,
        ] as [string, string, string],
      }),
      (t: string, term: string) => ({
        q: `Which statement best describes ${term} when getting started with ${t} in ${course.name}?`,
        correct: `It is a core building block commonly verified early when practicing ${t}`,
        exp: `${term} is foundational for mastering ${t} across real-world ${course.name} tasks.`,
        d: [
          `It should only ever be read after retiring a production system`,
          `It prevents developers from tracking errors or debugging ${t}`,
          `It eliminates the need to verify outputs during ${course.name} work`,
        ] as [string, string, string],
      }),
      (t: string, term: string) => ({
        q: `When reviewing a beginner ${course.name} exercise focused on ${t}, which check should come first?`,
        correct: `Confirm that inputs, expected outputs, and ${term} rules match the task specification`,
        exp: `Validating inputs and specification alignment catches most beginner mistakes in ${t}.`,
        d: [
          `Skip checking outputs and deploy the draft directly to users`,
          `Delete comments and clear all version history before testing`,
          `Randomly alter unrelated files until warnings stop appearing`,
        ] as [string, string, string],
      }),
      (t: string, term: string) => ({
        q: `Why is documenting decisions around ${t} valuable in a ${course.name} project?`,
        correct: `It helps teammates understand how ${term} behaves and speeds up debugging`,
        exp: `Clear documentation preserves context and reduces onboarding friction in ${course.name}.`,
        d: [
          `It forces systems to ignore standard ${t.toLowerCase()} behavior`,
          `It removes the need for error handling completely`,
          `It guarantees zero bugs without running any checks`,
        ] as [string, string, string],
      }),
    ];

    const r2Templates = [
      (t: string, term: string, n: number) => ({
        q: `Scenario (${course.name} · Case ${n}): A project module using ${t} produces inconsistent results under varied inputs. What is the best intermediate debugging step?`,
        correct: `Isolate the failing case with reproducible inputs and verify assumptions around ${term}`,
        exp: `Systematic isolation and assumption checking on ${term} locates root causes faster than guesswork.`,
        d: [
          distractorPool[n % distractorPool.length],
          `Disable error reporting so warnings do not interrupt execution`,
          `Rewrite the entire repository from scratch before inspecting logs`,
        ] as [string, string, string],
      }),
      (t: string, term: string, n: number) => ({
        q: `Which practice strengthens reliability when integrating ${t} with ${term} in ${course.name}?`,
        correct: `Handle boundary cases explicitly and validate outputs with repeatable test cases`,
        exp: `Explicit boundary checks and repeatable tests prevent regressions in ${t}.`,
        d: [
          distractorPool[(n + 2) % distractorPool.length],
          `Assume every external input always matches the happy path`,
          `Commit temporary debug credentials for quick local sharing`,
        ] as [string, string, string],
      }),
      (t: string, term: string, n: number) => ({
        q: `When optimizing an intermediate ${course.name} workflow involving ${t}, what should guide changes?`,
        correct: `Measure the baseline bottleneck around ${term} before tuning implementation details`,
        exp: `Measure-first engineering prevents wasted effort and accidental regressions.`,
        d: [
          `Remove safety checks to make outputs appear shorter`,
          distractorPool[(n + 4) % distractorPool.length],
          `Change multiple unrelated modules simultaneously without tests`,
        ] as [string, string, string],
      }),
    ];

    const r3Templates = [
      (t: string, term: string, n: number) => ({
        q: `Advanced Case ${n} (${course.name}): Designing a production-grade ${t} architecture around ${term} requires balancing trade-offs. Which strategy is strongest?`,
        correct: `Combine observability, graceful failure handling, clear contracts for ${term}, and automated regression verification`,
        exp: `Production ${course.name} systems rely on measurable reliability, explicit contracts, and safe recovery.`,
        d: [
          `Optimize solely for shortest draft time while omitting recovery and monitoring`,
          `Grant unrestricted admin permissions to every component accessing ${term}`,
          `Cache every response permanently regardless of staleness or invalidation`,
        ] as [string, string, string],
      }),
      (t: string, term: string, n: number) => ({
        q: `Architecture Challenge ${n} (${course.name}): Load spikes degrade ${t} performance near ${term}. Which remediation addresses the root cause cleanly?`,
        correct: `Profile latency hotspots, apply bounded concurrency or caching where safe, and verify with load testing`,
        exp: `Targeted profiling plus bounded concurrency prevents cascading failures under peak demand.`,
        d: [
          `Suppress timeout errors and retry infinitely with zero backoff`,
          `Disable authentication checks to save microseconds per request`,
          `Store transient session secrets inside public static assets`,
        ] as [string, string, string],
      }),
      (t: string, term: string, n: number) => ({
        q: `Problem Solving ${n} (${course.name}): A subtle regression appears only in rare edge cases of ${t}. What engineering safeguard prevents recurrence?`,
        correct: `Encode the exact failure scenario as a permanent regression test and enforce review checks around ${term}`,
        exp: `Converting real edge-case bugs into automated regression tests compounds system reliability over time.`,
        d: [
          `Mark the ticket resolved once it stops reproducing locally once`,
          distractorPool[(n + 1) % distractorPool.length],
          `Remove strict type or schema checks across the affected boundary`,
        ] as [string, string, string],
      }),
      (t: string, term: string, n: number) => ({
        q: `Security & Quality ${n} (${course.name}): Which review check is most critical before shipping ${t} components that interact with ${term}?`,
        correct: `Verify least-privilege boundaries, input sanitization, failure isolation, and rollback readiness`,
        exp: `Combining security boundaries with rollback readiness lowers blast radius on every release.`,
        d: [
          `Allow unvalidated user input to flow directly into privileged commands`,
          `Delete staging environments and test exclusively on live customer traffic`,
          distractorPool[(n + 3) % distractorPool.length],
        ] as [string, string, string],
      }),
    ];

    const templates = r.round === 1 ? r1Templates : r.round === 2 ? r2Templates : r3Templates;

    while (idx < r.count) {
      const topic = r.topics[idx % r.topics.length];
      const term = course.coreTerms[(idx + Math.floor(idx / r.topics.length)) % course.coreTerms.length];
      const tpl = templates[idx % templates.length];
      const built = tpl(topic, term, idx + 1);
      const rawOptions = [built.correct, built.d[0], built.d[1], built.d[2]];
      const seed = (course.id.length * 997 + r.round * 131 + idx * 37) >>> 0;
      const shuffled = deterministicShuffle(rawOptions, seed) as [string, string, string, string];
      const correctIndex = shuffled.indexOf(built.correct) as 0 | 1 | 2 | 3;

      questions.push({
        id: `${course.id}-r${r.round}-q-${idx + 1}`,
        courseId: course.id,
        round: r.round,
        difficulty: r.difficulty,
        topic,
        questionText: built.q,
        options: shuffled,
        correctIndex,
        explanation: built.exp,
        marks: 1,
        approvalStatus: 'approved',
        isActive: true,
      });
      idx++;
    }
  }

  return questions;
}
