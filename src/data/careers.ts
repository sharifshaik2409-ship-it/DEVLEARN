import { CAREERS_PART_1 } from './careersPart1';
import { CAREERS_PART_2 } from './careersPart2';
import { CAREERS_PART_3 } from './careersPart3';
import type { CareerRole } from '../types';

export const BASE_CAREERS: CareerRole[] = [...CAREERS_PART_1, ...CAREERS_PART_2, ...CAREERS_PART_3];

export const CAREER_CATEGORIES = [
  'All',
  'Software Development',
  'Data and Analytics',
  'Artificial Intelligence',
  'Cloud and Infrastructure',
  'Security',
  'Mobile Development',
  'Design',
  'Product Management',
  'Database',
  'Business & Marketing',
  'Mechanical & Manufacturing',
  'Civil Engineering',
  'Electrical Engineering',
  'Electronics & Semiconductor',
];

export function findSkillAcrossCareers(careers: CareerRole[], skillId: string) {
  for (const career of careers) {
    const skill = career.roadmap.find((s) => s.id === skillId);
    if (skill) return { career, skill };
  }
  return null;
}

export function getAllSkills(careers: CareerRole[]) {
  return careers.flatMap((career) =>
    career.roadmap.map((skill) => ({
      careerId: career.id,
      careerTitle: career.title,
      skill,
    }))
  );
}
