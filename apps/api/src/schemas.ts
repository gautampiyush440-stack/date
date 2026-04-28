import { z } from "zod";

export const UniversityEmailSchema = z
  .string()
  .email()
  .refine((v) => v.toLowerCase().endsWith("@iul.ac.in"), {
    message: "Only @iul.ac.in emails are allowed",
  });

export const AuthRequestOtpSchema = z.object({
  email: UniversityEmailSchema,
});

export const AuthVerifyOtpSchema = z.object({
  email: UniversityEmailSchema,
  code: z.string().trim().min(4).max(12),
});

export const ProfileUpsertSchema = z.object({
  displayName: z.string().trim().min(2).max(40),
  bio: z.string().max(500).optional(),
  gender: z
    .enum(["MALE", "FEMALE", "NON_BINARY", "OTHER", "PREFER_NOT_TO_SAY"])
    .optional(),
  department: z.string().max(80).optional(),
  yearOfStudy: z.number().int().min(1).max(10).optional(),
  program: z.string().max(80).optional(),
  interests: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
});

export const SwipeSchema = z.object({
  toUserId: z.string(),
  direction: z.enum(["LIKE", "PASS", "SUPERLIKE"]),
});

export const SendMessageSchema = z.object({
  matchId: z.string(),
  body: z.string().trim().min(1).max(2000),
});

export const ReportCreateSchema = z.object({
  reportedId: z.string(),
  reason: z.enum([
    "SPAM",
    "HARASSMENT",
    "HATE",
    "NUDITY",
    "IMPERSONATION",
    "UNDERAGE",
    "OTHER",
  ]),
  details: z.string().max(1000).optional(),
});

export const BlockCreateSchema = z.object({
  blockedId: z.string(),
});

