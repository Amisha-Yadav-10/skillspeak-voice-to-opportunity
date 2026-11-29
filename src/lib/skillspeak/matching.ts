import { SAMPLE_JOBS } from "./jobs";
import type { CandidateProfile, JobMatch, SampleJob } from "./types";

const normalize = (value: string): string =>
  value
    .toLocaleLowerCase("en-IN")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function matchesRole(preferredRole: string, job: SampleJob): boolean {
  const role = normalize(preferredRole);
  if (!role || role === "not provided") return false;

  const roleFamily =
    role.includes("talent") ||
    role.includes("recruit") ||
    role.includes("human resources")
      ? ["recruit", "talent", "human resources", "hr"]
      : role.includes("business development") || role.includes("sales")
        ? ["sales", "business development"]
        : role.includes("customer")
          ? ["customer", "support", "care"]
          : role.includes("software") ||
              role.includes("developer") ||
              role.includes("frontend")
            ? ["developer", "software", "engineer"]
            : role.includes("data")
              ? ["data", "analyst", "analytics"]
              : role.includes("operation")
                ? ["operations", "operation"]
                : role.includes("admin")
                  ? ["admin", "coordinator"]
                  : role.split(" ").filter((word) => word.length > 3);

  const jobText = normalize(`${job.title} ${job.skills.join(" ")}`);
  return roleFamily.some((term) => jobText.includes(term));
}

function matchesLocation(preferredLocation: string, job: SampleJob): boolean {
  const location = normalize(preferredLocation);
  if (!location || location === "not provided") return false;
  if (location === "india") return true;

  const jobLocation = normalize(job.location);
  const aliases =
    location === "bangalore"
      ? ["bengaluru", "bangalore"]
      : location === "delhi"
        ? ["delhi", "ncr"]
        : [location];
  return aliases.some((alias) => jobLocation.includes(alias));
}

function matchesWorkMode(preferredWorkMode: string, job: SampleJob): boolean {
  const mode = normalize(preferredWorkMode);
  return (
    mode !== "" && mode !== "not provided" && mode === normalize(job.workMode)
  );
}

function extractYears(profile: CandidateProfile): number | null {
  const match = profile.experience.match(/\b(\d+(?:\.\d+)?)\s*years?\b/i);
  if (match?.[1]) return Number(match[1]);
  if (profile.experienceLevel === "Entry-level") return 0;
  if (profile.experienceLevel === "Early career") return 1.5;
  if (profile.experienceLevel === "Mid-level") return 4;
  if (profile.experienceLevel === "Experienced") return 6;
  return null;
}

function matchesExperience(profile: CandidateProfile, job: SampleJob): boolean {
  const years = extractYears(profile);
  return (
    years !== null && years >= job.experienceMin && years <= job.experienceMax
  );
}

function matchOne(profile: CandidateProfile, job: SampleJob): JobMatch {
  const normalizedSkills = profile.skills.map(normalize).filter(Boolean);
  const matchedSkills = job.skills.filter((jobSkill) => {
    const normalizedJobSkill = normalize(jobSkill);
    return normalizedSkills.some(
      (skill) =>
        skill === normalizedJobSkill ||
        skill.includes(normalizedJobSkill) ||
        normalizedJobSkill.includes(skill),
    );
  });
  const skillScore =
    job.skills.length > 0 ? matchedSkills.length / job.skills.length : 0;
  const roleMatch = matchesRole(profile.preferredRole, job);
  const locationMatch = matchesLocation(profile.preferredLocation, job);
  const workModeMatch = matchesWorkMode(profile.preferredWorkMode, job);
  const experienceMatch = matchesExperience(profile, job);
  const score = Math.round(
    skillScore * 45 +
      Number(roleMatch) * 25 +
      Number(locationMatch) * 15 +
      Number(workModeMatch) * 10 +
      Number(experienceMatch) * 5,
  );

  const whyRelevant: string[] = [];
  if (matchedSkills.length > 0)
    whyRelevant.push(`Your skills include ${matchedSkills.join(" and ")}.`);
  if (roleMatch)
    whyRelevant.push(
      `The role aligns with your preference for ${profile.preferredRole}.`,
    );
  if (locationMatch)
    whyRelevant.push(
      `It is listed in ${job.location}, matching your location preference.`,
    );
  if (workModeMatch)
    whyRelevant.push(
      `The ${job.workMode.toLowerCase()} setup matches your preference.`,
    );
  if (experienceMatch)
    whyRelevant.push(`Its experience range fits your stated experience.`);
  if (whyRelevant.length === 0)
    whyRelevant.push(
      "Review the role details to see whether this sample opportunity fits your goals.",
    );

  return { job, score, matchedSkills, whyRelevant };
}

export function matchJobs(
  profile: CandidateProfile,
  jobs: SampleJob[] = SAMPLE_JOBS,
  limit = 5,
): JobMatch[] {
  return jobs
    .map((job) => matchOne(profile, job))
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.job.title.localeCompare(right.job.title),
    )
    .slice(0, Math.max(0, limit));
}
