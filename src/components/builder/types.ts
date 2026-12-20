import { ResumeDesignConfig } from "@/lib/resume/design-schema";
import { SelectedExperienceSnapshot } from "@/lib/validators/tailor";

export interface BuilderProfile {
  name: string;
  email: string;
  headline: string | null;
  phone: string | null;
  location: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
}

export interface BuilderEducation {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string | null;
  startYear: number;
  endYear: number | null;
  grade: string | null;
}

export interface BuilderCertification {
  id: string;
  title: string;
  issuer: string;
  issueDate: string | null;
  expiryDate: string | null;
  credentialUrl: string | null;
}

export interface BuilderPayload {
  profile: BuilderProfile;
  education: BuilderEducation[];
  certifications: BuilderCertification[];
  tailoredSummary: string;
  selectedSkills: string[];
  experiences: SelectedExperienceSnapshot[];
  design: ResumeDesignConfig;
  updatedAtLabel: string;
}
