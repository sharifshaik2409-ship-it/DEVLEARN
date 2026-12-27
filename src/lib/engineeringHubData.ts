import { supabase, isSupabaseConfigured } from './supabase';
import {
  ENGINEERING_BRANCHES,
  GOVT_OPPORTUNITIES,
  INDICATIVE_SALARIES,
  INDUSTRIES,
  RECRUITERS,
  TECHNICAL_SKILLS,
  type EngineeringBranch,
  type GovtOpportunityItem,
  type IndicativeSalaryItem,
  type IndustryItem,
  type RecruiterItem,
  type TechnicalSkillItem,
} from '../data/engineeringHub';

export interface EngineeringHubBundle {
  branches: EngineeringBranch[];
  industries: IndustryItem[];
  recruiters: RecruiterItem[];
  skills: TechnicalSkillItem[];
  govtOpportunities: GovtOpportunityItem[];
  salaries: IndicativeSalaryItem[];
  source: 'supabase' | 'bundled';
}

const BUNDLED_HUB: EngineeringHubBundle = {
  branches: ENGINEERING_BRANCHES,
  industries: INDUSTRIES,
  recruiters: RECRUITERS,
  skills: TECHNICAL_SKILLS,
  govtOpportunities: GOVT_OPPORTUNITIES,
  salaries: INDICATIVE_SALARIES,
  source: 'bundled',
};

let cachedBundle: EngineeringHubBundle | null = null;
let inflightPromise: Promise<EngineeringHubBundle> | null = null;

function isValidHttpUrl(url: string | undefined | null): url is string {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

function asStringArray(value: unknown, fallback: string[]): string[] {
  if (Array.isArray(value) && value.every((v) => typeof v === 'string')) {
    return value.length > 0 ? (value as string[]) : fallback;
  }
  return fallback;
}

export async function loadEngineeringHubData(): Promise<EngineeringHubBundle> {
  if (cachedBundle) return cachedBundle;
  if (inflightPromise) return inflightPromise;

  if (!isSupabaseConfigured || !supabase) {
    cachedBundle = BUNDLED_HUB;
    return BUNDLED_HUB;
  }

  inflightPromise = (async () => {
    try {
      const [branchesRes, industriesRes, recruitersRes, skillsRes, govtRes, salariesRes] =
        await Promise.all([
          supabase.from('engineering_branches').select('*'),
          supabase.from('industries').select('*'),
          supabase.from('recruiters').select('*'),
          supabase.from('career_skills').select('*'),
          supabase.from('government_organizations').select('*'),
          supabase.from('career_salary_data').select('*'),
        ]);

      let anyFromSupabase = false;

      // Branches: merge Supabase rows onto bundled metadata so role/accent links stay rich
      let branches = ENGINEERING_BRANCHES;
      if (!branchesRes.error && Array.isArray(branchesRes.data) && branchesRes.data.length > 0) {
        anyFromSupabase = true;
        const byId = new Map(ENGINEERING_BRANCHES.map((b) => [b.id, b]));
        branches = branchesRes.data.map((row) => {
          const base = byId.get(String(row.id)) || byId.get(String(row.slug));
          return {
            id: String(row.id),
            slug: String(row.slug || row.id),
            shortName: String(row.short_name || base?.shortName || row.id),
            name: String(row.name || base?.name || ''),
            tagline: String(row.tagline || base?.tagline || ''),
            overview: String(row.overview || base?.overview || ''),
            accentColor: base?.accentColor || 'text-violet-300 border-violet-400/50',
            careerOpportunities: base?.careerOpportunities || asStringArray(row.private_opportunities, []),
            popularRoles: base?.popularRoles || [],
            requiredSkills: base?.requiredSkills || [],
            languagesAndTools: asStringArray(row.languages_and_tools, base?.languagesAndTools || []),
            majorIndustries: asStringArray(row.major_industries, base?.majorIndustries || []),
            recruiters: base?.recruiters || [],
            highDemand2026: asStringArray(row.high_demand_2026, base?.highDemand2026 || []),
            privateOpportunities: asStringArray(row.private_opportunities, base?.privateOpportunities || []),
            govtOpportunities: asStringArray(row.govt_opportunities, base?.govtOpportunities || []),
            youtubeQuery: base?.youtubeQuery || `${row.name} full course`,
          };
        });
      }

      // Industries
      let industries = INDUSTRIES;
      if (!industriesRes.error && Array.isArray(industriesRes.data) && industriesRes.data.length > 0) {
        anyFromSupabase = true;
        const byName = new Map(INDUSTRIES.map((i) => [i.name.toLowerCase(), i]));
        industries = industriesRes.data.map((row) => {
          const base = byName.get(String(row.name || '').toLowerCase());
          const groupRaw = String(row.sector_group || base?.sectorGroup || 'Mobility & Core');
          const sectorGroup: IndustryItem['sectorGroup'] =
            groupRaw === 'Infrastructure & Energy'
              ? 'Infrastructure & Energy'
              : groupRaw === 'Digital & AI'
              ? 'Digital & AI'
              : 'Mobility & Core';
          return {
            id: String(row.id),
            name: String(row.name || base?.name || ''),
            sectorGroup,
            description: String(row.description || base?.description || ''),
            keyRoles: asStringArray(row.key_roles, base?.keyRoles || []),
            relevantBranches: asStringArray(row.relevant_branches, base?.relevantBranches || []),
            recruiters: base?.recruiters || [],
          };
        });
      }

      // Recruiters
      let recruiters = RECRUITERS;
      if (!recruitersRes.error && Array.isArray(recruitersRes.data) && recruitersRes.data.length > 0) {
        anyFromSupabase = true;
        recruiters = recruitersRes.data.map((row) => {
          const typeRaw = String(row.company_type || 'Product');
          const allowed: RecruiterItem['companyType'][] = [
            'Product',
            'Service',
            'Core / Manufacturing',
            'PSU / Government',
            'Semiconductor',
          ];
          const companyType = allowed.includes(typeRaw as RecruiterItem['companyType'])
            ? (typeRaw as RecruiterItem['companyType'])
            : 'Product';
          return {
            id: String(row.id),
            name: String(row.name || ''),
            sector: String(row.sector || ''),
            companyType,
            branches: asStringArray(row.branches, []),
            industries: asStringArray(row.industries, []),
            careersUrl: isValidHttpUrl(row.careers_url) ? row.careers_url : 'https://www.ncs.gov.in/',
          };
        });
      }

      // Technical Skills (falls back cleanly if migration seeded branches/salaries without skills)
      let skills = TECHNICAL_SKILLS;
      if (!skillsRes.error && Array.isArray(skillsRes.data) && skillsRes.data.length > 0) {
        anyFromSupabase = true;
        const byName = new Map(TECHNICAL_SKILLS.map((s) => [s.name.toLowerCase(), s]));
        skills = skillsRes.data.map((row) => {
          const base = byName.get(String(row.name || '').toLowerCase());
          return {
            id: String(row.id),
            name: String(row.name || base?.name || ''),
            domain: (base?.domain || String(row.domain || 'IT and Software')) as TechnicalSkillItem['domain'],
            summary: String(row.summary || base?.summary || ''),
            relatedCareers: base?.relatedCareers || [],
            relatedBranches: asStringArray(row.related_branches, base?.relatedBranches || []),
            roadmapUrl: String(row.roadmap_url || base?.roadmapUrl || '/roadmaps'),
            officialDocUrl: isValidHttpUrl(row.official_doc_url)
              ? row.official_doc_url
              : base?.officialDocUrl || 'https://developer.mozilla.org/',
            officialDocLabel: String(row.official_doc_label || base?.officialDocLabel || 'Official Docs'),
            youtubeQuery: base?.youtubeQuery || `${row.name} full course`,
          };
        });
      }

      // Government Opportunities
      let govtOpportunities = GOVT_OPPORTUNITIES;
      if (!govtRes.error && Array.isArray(govtRes.data) && govtRes.data.length > 0) {
        anyFromSupabase = true;
        const byShort = new Map(GOVT_OPPORTUNITIES.map((g) => [g.shortName.toLowerCase(), g]));
        govtOpportunities = govtRes.data.map((row) => {
          const base = byShort.get(String(row.short_name || '').toLowerCase());
          return {
            id: String(row.id),
            organization: String(row.name || base?.organization || ''),
            shortName: String(row.short_name || base?.shortName || ''),
            category: String(row.category || base?.category || 'Government'),
            exam: base?.exam || 'Verify latest official notification',
            eligibleBranches: base?.eligibleBranches || ['CSE', 'IT', 'ME', 'CE', 'EE', 'ECE'],
            jobRoles: base?.jobRoles || ['Engineering Officer'],
            eligibility: base?.eligibility || 'B.E./B.Tech in relevant engineering branch; verify official notification.',
            officialWebsite: isValidHttpUrl(row.official_website)
              ? row.official_website
              : base?.officialWebsite || 'https://www.india.gov.in/',
            notificationUrl: isValidHttpUrl(row.notification_url)
              ? row.notification_url
              : base?.notificationUrl || 'https://www.ncs.gov.in/',
            salaryNote: String(row.salary_note || base?.salaryNote || ''),
            preparationResources: asStringArray(row.preparation_resources, base?.preparationResources || []),
          };
        });
      }

      // Indicative Salaries
      let salaries = INDICATIVE_SALARIES;
      if (!salariesRes.error && Array.isArray(salariesRes.data) && salariesRes.data.length > 0) {
        anyFromSupabase = true;
        salaries = salariesRes.data
          .map((row) => ({
            id: String(row.id),
            careerId: String(row.career_id || ''),
            career: String(row.career_title || ''),
            minLpa: Number(row.min_lpa) || 0,
            maxLpa: Number(row.max_lpa) || 0,
            displayRange: String(row.display_range || ''),
            experienceLevel: String(row.experience_level || 'Fresher to Mid-Level (indicative)'),
            location: String(row.location || 'India (major hubs)'),
            sourceNote: String(row.source_note || 'Indicative range only, not guaranteed.'),
            publicationDate: String(row.publication_date || '2026-12'),
          }))
          .sort((a, b) => b.maxLpa - a.maxLpa || b.minLpa - a.minLpa);
      }

      const result: EngineeringHubBundle = {
        branches,
        industries,
        recruiters,
        skills,
        govtOpportunities,
        salaries,
        source: anyFromSupabase ? 'supabase' : 'bundled',
      };
      cachedBundle = result;
      return result;
    } catch {
      cachedBundle = BUNDLED_HUB;
      return BUNDLED_HUB;
    } finally {
      inflightPromise = null;
    }
  })();

  return inflightPromise;
}
