export type VideoLanguage = 'English' | 'Hindi' | 'Telugu';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type ProgressStatus = 'not_started' | 'in_progress' | 'completed';
export type ExperienceLevel = 'Fresher' | 'Internship' | 'Entry-level' | 'Experienced';
export type ResumeTemplateId =
  | 'ats-classic'
  | 'modern-minimal'
  | 'technical-split'
  | 'executive-slate'
  | (string & {});

export interface DocLink {
  label: string;
  url: string;
  source: 'official' | 'roadmap.sh' | 'community';
}

export interface RoadmapSkill {
  id: string;
  title: string;
  level: DifficultyLevel;
  summary: string;
  explanation: string;
  subtopics: string[];
  prerequisites: string[];
  estimatedHours: string;
  docUrl: string;
  docLabel: string;
  youtubeQuery: string;
  practiceExercises: string[];
  projectIdea: string;
}

export interface CareerRole {
  id: string;
  title: string;
  category:
    | 'Software Development'
    | 'Data and Analytics'
    | 'Artificial Intelligence'
    | 'Cloud and Infrastructure'
    | 'Security'
    | 'Mobile Development'
    | 'Design'
    | 'Product Management'
    | 'Database'
    | string;
  tagline: string;
  overview: string;
  responsibilities: string[];
  requiredSkills: string[];
  languages: string[];
  technologies: string[];
  tools: string[];
  estimatedDuration: string;
  roadmapShUrl: string;
  lastVerified: string;
  isNonProgramming?: boolean;
  isCustom?: boolean;
  roadmap: RoadmapSkill[];
  docs: DocLink[];
  projects: {
    title: string;
    level: DifficultyLevel;
    description: string;
    stack: string[];
  }[];
  relatedRoles: string[];
}

export interface ProgrammingLanguage {
  id: string;
  name: string;
  paradigm: string;
  tagline: string;
  introduction: string;
  applications: string[];
  beginnerConcepts: string[];
  intermediateConcepts: string[];
  advancedConcepts: string[];
  roadmapSteps: {
    stage: DifficultyLevel;
    title: string;
    topics: string[];
  }[];
  relatedCareers: string[];
  officialDocUrl: string;
  practiceUrls: { label: string; url: string }[];
  projectIdeas: { title: string; level: DifficultyLevel; description: string }[];
  interviewQuestions: { question: string; answer: string }[];
  youtubeBaseQuery: string;
}

export type CompanyCategory = 'Product-Based' | 'Service-Based' | 'Both';

export interface InterviewQuestion {
  id: string;
  careerId: string;
  category:
    | 'Role-Specific'
    | 'Programming'
    | 'Technical Fundamentals'
    | 'Database'
    | 'Project Discussion'
    | 'Behavioral'
    | 'DSA & Coding'
    | 'System Design'
    | 'Aptitude & SQL';
  companyType?: CompanyCategory;
  companies?: string[];
  difficulty: DifficultyLevel;
  question: string;
  answer: string;
  followUp?: string;
}

export interface YouTubeVideoItem {
  videoId: string;
  title: string;
  channelTitle: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  publishedAt: string;
  duration: string;
  durationSeconds?: number;
  viewCount?: number;
  likeCount?: number;
  qualityScore?: number;
  language: VideoLanguage | 'Unverified';
  languageConfidence: 'verified' | 'metadata' | 'unverified';
  careerId: string;
  skillId: string;
  level: DifficultyLevel;
  aiRankScore?: number;
  aiReason?: string;
  source: 'youtube_api' | 'admin_curated';
}

export interface EducationEntry {
  id: string;
  institution: string;
  degree: string;
  year: string;
  score: string;
}

export interface ProjectEntry {
  id: string;
  name: string;
  tech: string;
  link: string;
  description: string;
}

export interface ExperienceEntry {
  id: string;
  role: string;
  company: string;
  period: string;
  highlights: string;
}

export interface ResumeData {
  id?: string;
  userId?: string;
  title: string;
  templateId: ResumeTemplateId;
  roleCategory: string;
  experienceLevel: ExperienceLevel;
  fullName: string;
  headline?: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  summary: string;
  objective: string;
  skills: string;
  softSkills?: string;
  education: EducationEntry[];
  projects: ProjectEntry[];
  experience: ExperienceEntry[];
  certifications: string;
  achievements: string;
  languagesSpoken?: string;
  interests?: string;
  additionalInfo: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'student' | 'admin';
  planTier: 'free' | 'premium';
  preferredVideoLanguage: VideoLanguage;
  college?: string;
  graduationYear?: string;
  bio?: string;
  selectedCareers?: string[];
  selectedLanguages?: string[];
}
