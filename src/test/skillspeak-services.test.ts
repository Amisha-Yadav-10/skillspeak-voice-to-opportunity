import { describe, expect, it } from "vitest";

import { SAMPLE_JOBS } from "@/lib/skillspeak/jobs";
import { matchJobs } from "@/lib/skillspeak/matching";
import { generateProfile } from "@/lib/skillspeak/profile";

describe("SkillSpeak profile and job services", () => {
  it("includes at least twelve sample opportunities across the requested job areas", () => {
    expect(SAMPLE_JOBS.length).toBeGreaterThanOrEqual(12);
    expect(
      SAMPLE_JOBS.some((job) => job.title.toLowerCase().includes("recruit")),
    ).toBe(true);
    expect(
      SAMPLE_JOBS.some((job) => job.title.toLowerCase().includes("customer")),
    ).toBe(true);
    expect(
      SAMPLE_JOBS.some((job) => job.title.toLowerCase().includes("developer")),
    ).toBe(true);
  });

  it("extracts spoken details without inventing a candidate name", () => {
    const profile = generateProfile(
      "I have completed my MBA and have experience in recruitment and talent sourcing. I am looking for an HR opportunity in Mumbai with a hybrid work mode.",
    );

    expect(profile.name).toBe("Not provided");
    expect(profile.education).toBe("MBA");
    expect(profile.skills).toEqual(["Talent Sourcing", "Recruitment"]);
    expect(profile.preferredRole).toBe("Human Resources");
    expect(profile.preferredLocation).toBe("Mumbai");
    expect(profile.preferredWorkMode).toBe("Hybrid");
  });

  it("ranks relevant roles deterministically and changes the leading role with the profile", () => {
    const hrProfile = generateProfile(
      "I have completed my MBA and have experience in recruitment and talent sourcing. I am looking for a Talent Acquisition job in Mumbai with a hybrid work mode.",
    );
    const firstHrRun = matchJobs(hrProfile);
    const secondHrRun = matchJobs(hrProfile);
    const softwareProfile = generateProfile(
      "I know JavaScript and React. I am looking for a software developer role in Bengaluru with a hybrid work mode.",
    );
    const softwareMatches = matchJobs(softwareProfile);

    expect(firstHrRun.map((match) => match.job.id)).toEqual(
      secondHrRun.map((match) => match.job.id),
    );
    expect(firstHrRun[0]?.job.id).toBe("talent-acquisition-associate");
    expect(softwareMatches[0]?.job.id).toBe("junior-software-developer");
  });
});
