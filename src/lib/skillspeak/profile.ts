import type { CandidateProfile } from "./types";

const NOT_PROVIDED = "Not provided";

const EDUCATION_TERMS = [
  { pattern: /\bM\.?B\.?A\.?\b/i, value: "MBA" },
  { pattern: /\bB\.?Tech\.?\b|\bBTech\b/i, value: "B.Tech" },
  { pattern: /\bM\.?Tech\.?\b|\bMTech\b/i, value: "M.Tech" },
  { pattern: /\bB\.?Com\.?\b|\bBCom\b/i, value: "B.Com" },
  { pattern: /\bB\.?B\.?A\.?\b/i, value: "BBA" },
  { pattern: /\bB\.?C\.?A\.?\b/i, value: "BCA" },
  { pattern: /\bM\.?C\.?A\.?\b/i, value: "MCA" },
  { pattern: /\bM\.?Sc\.?\b|\bMaster'?s degree\b/i, value: "Master's degree" },
  {
    pattern: /\bB\.?Sc\.?\b|\bBachelor'?s degree\b/i,
    value: "Bachelor's degree",
  },
];

const SKILL_TERMS = [
  { pattern: /\btalent\s+sourcing\b/i, value: "Talent Sourcing" },
  { pattern: /\brecruit(?:ment|ing|er)?\b/i, value: "Recruitment" },
  { pattern: /\bcandidate\s+screening\b/i, value: "Candidate Screening" },
  { pattern: /\binterview\s+coordination\b/i, value: "Interview Coordination" },
  { pattern: /\bonboarding\b/i, value: "Onboarding" },
  { pattern: /\bemployee\s+relations\b/i, value: "Employee Relations" },
  { pattern: /\bexcel\b/i, value: "Excel" },
  { pattern: /\bdata\s+analysis\b|\banalytics\b/i, value: "Data Analysis" },
  { pattern: /\bjavascript\b/i, value: "JavaScript" },
  { pattern: /\breact(?:\.js)?\b/i, value: "React" },
  { pattern: /\bpython\b/i, value: "Python" },
  { pattern: /\bsql\b/i, value: "SQL" },
  { pattern: /\bcustomer\s+support\b/i, value: "Customer Support" },
  { pattern: /\bcustomer\s+service\b/i, value: "Customer Service" },
  { pattern: /\bcustomer\s+success\b/i, value: "Customer Success" },
  { pattern: /\bsales\b/i, value: "Sales" },
  { pattern: /\boperations\b/i, value: "Operations" },
  { pattern: /\bproject\s+management\b/i, value: "Project Management" },
  { pattern: /\bcommunication\b/i, value: "Communication" },
  { pattern: /\bmarketing\b/i, value: "Marketing" },
  { pattern: /\bdesign\b/i, value: "Design" },
];

const ROLE_TERMS = [
  { pattern: /\btalent\s+acquisition\b/i, value: "Talent Acquisition" },
  { pattern: /\b(?:human\s+resources|\bHR\b)/i, value: "Human Resources" },
  { pattern: /\brecruit(?:ment|er|ing)?\b/i, value: "Recruitment" },
  { pattern: /\bbusiness\s+development\b/i, value: "Business Development" },
  { pattern: /\bsales\b/i, value: "Sales" },
  {
    pattern: /\bcustomer\s+support\b|\bcustomer\s+service\b/i,
    value: "Customer Support",
  },
  { pattern: /\bcustomer\s+success\b/i, value: "Customer Success" },
  {
    pattern: /\bfrontend\b|\bfront[- ]end\b|\bsoftware\s+developer\b/i,
    value: "Software Developer",
  },
  { pattern: /\bdata\s+analyst\b/i, value: "Data Analyst" },
  { pattern: /\boperations\b/i, value: "Operations" },
  { pattern: /\badmin(?:istration|istrator)?\b/i, value: "Administration" },
];

const LOCATIONS = [
  { pattern: /\b(?:bengaluru|bangalore)\b/i, value: "Bengaluru" },
  { pattern: /\bdelhi(?:\s+ncr)?\b/i, value: "Delhi NCR" },
  { pattern: /\bmumbai\b/i, value: "Mumbai" },
  { pattern: /\bpune\b/i, value: "Pune" },
  { pattern: /\bhyderabad\b/i, value: "Hyderabad" },
  { pattern: /\bchennai\b/i, value: "Chennai" },
  { pattern: /\bkolkata\b/i, value: "Kolkata" },
  { pattern: /\bjaipur\b/i, value: "Jaipur" },
  { pattern: /\bahmedabad\b/i, value: "Ahmedabad" },
  { pattern: /\blucknow\b/i, value: "Lucknow" },
];

function firstMatch(
  text: string,
  entries: Array<{ pattern: RegExp; value: string }>,
): string {
  return (
    entries.find((entry) => entry.pattern.test(text))?.value ?? NOT_PROVIDED
  );
}

function extractName(text: string): string {
  const explicitName = text.match(
    /\bmy name is\s+([A-Za-z]+(?:\s+[A-Za-z]+){0,2})\b/i,
  );
  if (explicitName?.[1]) return explicitName[1].trim();

  const hindiName = text.match(
    /\bmera naam(?: hai)?\s+([A-Za-z]+(?:\s+[A-Za-z]+){0,2})\b/i,
  );
  return hindiName?.[1]?.trim() ?? NOT_PROVIDED;
}

function extractExperience(text: string): {
  experience: string;
  level: string;
} {
  const yearMatch = text.match(/\b(\d+(?:\.\d+)?)\s*(years?|yrs?)\b/i);
  if (yearMatch?.[1]) {
    const years = Number(yearMatch[1]);
    const value = `${yearMatch[1]} ${years === 1 ? "year" : "years"}`;
    const level =
      years < 1
        ? "Entry-level"
        : years <= 2
          ? "Early career"
          : years <= 5
            ? "Mid-level"
            : "Experienced";
    return { experience: value, level };
  }

  if (/\bfresher\b|\bentry[- ]level\b/i.test(text)) {
    return {
      experience: "Entry-level; duration not provided",
      level: "Entry-level",
    };
  }

  if (/\bexperience\b/i.test(text)) {
    return {
      experience: "Experience mentioned; duration not provided",
      level: NOT_PROVIDED,
    };
  }

  return { experience: NOT_PROVIDED, level: NOT_PROVIDED };
}

function extractProjects(text: string): string {
  const sentence = text.match(
    /(?:^|[.!?;]\s*)([^.!?;]*(?:project|achievement|achieved|award)[^.!?;]*)/i,
  );
  const value = sentence?.[1]?.trim();
  return value || NOT_PROVIDED;
}

function extractPreferredRole(text: string): string {
  const preference =
    /\b(?:looking for|seeking|want(?:ing)? to work in|dhundh\w*|chah\w*)\b/i.test(
      text,
    );
  if (!preference && !/\bjob\b/i.test(text)) return NOT_PROVIDED;
  return firstMatch(text, ROLE_TERMS);
}

function extractWorkMode(text: string): string {
  if (/\bremote\b|\bwork from home\b/i.test(text)) return "Remote";
  if (/\bhybrid\b/i.test(text)) return "Hybrid";
  if (/\bon[- ]?site\b|\bin office\b|\boffice based\b/i.test(text))
    return "On-site";
  return NOT_PROVIDED;
}

export function generateProfile(transcript: string): CandidateProfile {
  const text = transcript.trim();
  const experience = extractExperience(text);

  return {
    name: extractName(text),
    education: firstMatch(text, EDUCATION_TERMS),
    skills: SKILL_TERMS.filter((entry) => entry.pattern.test(text)).map(
      (entry) => entry.value,
    ),
    experience: experience.experience,
    projectsAchievements: extractProjects(text),
    preferredRole: extractPreferredRole(text),
    preferredLocation: firstMatch(text, LOCATIONS),
    preferredWorkMode: extractWorkMode(text),
    experienceLevel: experience.level,
  };
}
