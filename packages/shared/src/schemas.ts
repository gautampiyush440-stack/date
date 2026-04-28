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

export const AuthSessionSchema = z.object({
  token: z.string(),
  user: z.object({
    id: z.string(),
    email: z.string().email(),
    emailVerified: z.boolean(),
  }),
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

export const ProfileSchema = z.object({
  userId: z.string(),
  displayName: z.string(),
  bio: z.string(),
  department: z.string().nullable(),
  yearOfStudy: z.number().int().nullable(),
  program: z.string().nullable(),
  tags: z.array(z.string()),
  interests: z.array(z.string()),
  completenessScore: z.number().int(),
});

export const DiscoveryCardSchema = z.object({
  userId: z.string(),
  displayName: z.string(),
  bio: z.string(),
  department: z.string().nullable(),
  yearOfStudy: z.number().int().nullable(),
  program: z.string().nullable(),
  primaryPhotoUrl: z.string().url().nullable(),
  tags: z.array(z.string()),
  compatibilityScore: z.number().int().min(0).max(100),
});

export const DiscoveryFeedSchema = z.object({
  cards: z.array(DiscoveryCardSchema),
});

export const SwipeSchema = z.object({
  toUserId: z.string(),
  direction: z.enum(["LIKE", "PASS", "SUPERLIKE"]),
});

export const SwipeResultSchema = z.object({
  matched: z.boolean(),
  matchId: z.string().nullable(),
});

export const MatchListItemSchema = z.object({
  matchId: z.string(),
  otherUserId: z.string(),
  otherDisplayName: z.string(),
  otherPrimaryPhotoUrl: z.string().url().nullable(),
  lastMessageAt: z.string().datetime().nullable(),
});

export const MatchListSchema = z.object({
  matches: z.array(MatchListItemSchema),
});

export const SendMessageSchema = z.object({
  matchId: z.string(),
  body: z.string().trim().min(1).max(2000),
});

export const MessageSchema = z.object({
  id: z.string(),
  matchId: z.string(),
  senderId: z.string(),
  body: z.string(),
  createdAt: z.string().datetime(),
});

export const MessageListSchema = z.object({
  messages: z.array(MessageSchema),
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

