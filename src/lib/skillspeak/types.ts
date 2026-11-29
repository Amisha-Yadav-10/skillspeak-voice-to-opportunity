export type AppLanguage = "en" | "hi";

export interface CandidateProfile {
  name: string;
  education: string;
  skills: string[];
  experience: string;
  projectsAchievements: string;
  preferredRole: string;
  preferredLocation: string;
  preferredWorkMode: string;
  experienceLevel: string;
}

export interface SampleJob {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: "Remote" | "Hybrid" | "On-site";
  experienceRequirement: string;
  experienceMin: number;
  experienceMax: number;
  skills: string[];
  description: string;
}

export interface JobMatch {
  job: SampleJob;
  score: number;
  matchedSkills: string[];
  whyRelevant: string[];
}
