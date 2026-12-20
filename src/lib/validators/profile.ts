import { z } from "zod";

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === "https:" || u.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Please enter a valid http(s) URL" }
  )
  .optional()
  .nullable();

export const UpdateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  headline: z.string().trim().max(160).optional().nullable(),
  phone: z.string().trim().max(32).optional().nullable(),
  location: z.string().trim().max(100).optional().nullable(),
  linkedinUrl: optionalUrl,
  githubUrl: optionalUrl,
  portfolioUrl: optionalUrl,
});

export const EducationSchema = z
  .object({
    institution: z.string().trim().min(2, "Institution is required").max(140),
    degree: z.string().trim().min(2, "Degree is required").max(140),
    fieldOfStudy: z.string().trim().max(140).optional().nullable(),
    startYear: z.coerce.number().int().min(1970).max(2040),
    endYear: z
      .union([z.coerce.number().int().min(1970).max(2045), z.literal(""), z.null()])
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
    grade: z.string().trim().max(40).optional().nullable(),
  })
  .refine(
    (data) => data.endYear === null || data.endYear >= data.startYear,
    {
      message: "End year must be greater than or equal to start year",
      path: ["endYear"],
    }
  );

export const CertificationSchema = z.object({
  title: z.string().trim().min(2, "Certification title is required").max(160),
  issuer: z.string().trim().min(2, "Issuer is required").max(140),
  issueDate: z.string().trim().max(40).optional().nullable(),
  expiryDate: z.string().trim().max(40).optional().nullable(),
  credentialUrl: optionalUrl,
});
