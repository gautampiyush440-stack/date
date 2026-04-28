import { Router } from "express";
import { ProfileUpsertSchema } from "../schemas";
import { prisma } from "../db";
import { requireAuth, type AuthedRequest } from "../auth/middleware";
import { validateBody } from "../http";

export const profileRouter = Router();

function computeCompleteness(input: {
  displayName?: string;
  bio?: string | null;
  department?: string | null;
  yearOfStudy?: number | null;
  program?: string | null;
  interestCount?: number;
}) {
  let score = 0;
  if (input.displayName) score += 25;
  if (input.bio && input.bio.trim().length >= 20) score += 20;
  if (input.department) score += 15;
  if (input.yearOfStudy) score += 10;
  if (input.program) score += 10;
  if ((input.interestCount ?? 0) >= 3) score += 20;
  return Math.min(100, score);
}

profileRouter.get("/me", requireAuth, async (req: AuthedRequest, res) => {
  const userId = req.auth!.userId;

  const profile = await prisma.profile.findUnique({
    where: { userId },
    include: {
      interests: { include: { interest: true } },
      tags: true,
    },
  });

  if (!profile) return res.status(404).json({ error: "PROFILE_NOT_FOUND" });

  return res.json({
    userId: profile.userId,
    displayName: profile.displayName,
    bio: profile.bio,
    department: profile.department,
    yearOfStudy: profile.yearOfStudy,
    program: profile.program,
    tags: profile.tags.map((t) => t.label),
    interests: profile.interests.map((i) => i.interest.name),
    completenessScore: profile.completenessScore,
  });
});

profileRouter.put("/me", requireAuth, validateBody(ProfileUpsertSchema), async (req: AuthedRequest, res) => {
  const userId = req.auth!.userId;
  const input = ProfileUpsertSchema.parse(req.body);

  const bio = input.bio ?? "";

  const profile = await prisma.profile.upsert({
    where: { userId },
    create: {
      userId,
      displayName: input.displayName,
      bio,
      gender: input.gender,
      department: input.department,
      yearOfStudy: input.yearOfStudy,
      program: input.program,
    },
    update: {
      displayName: input.displayName,
      bio,
      gender: input.gender,
      department: input.department,
      yearOfStudy: input.yearOfStudy,
      program: input.program,
    },
  });

  if (input.interests) {
    const names = Array.from(new Set(input.interests.map((s) => s.toLowerCase()))).slice(0, 30);

    const interests = await Promise.all(
      names.map((name) =>
        prisma.interest.upsert({
          where: { name },
          create: { name },
          update: {},
        }),
      ),
    );

    await prisma.profileInterest.deleteMany({ where: { profileId: profile.id } });
    await prisma.profileInterest.createMany({
      data: interests.map((it) => ({ profileId: profile.id, interestId: it.id })),
      skipDuplicates: true,
    });
  }

  const interestCount = await prisma.profileInterest.count({ where: { profileId: profile.id } });
  const completenessScore = computeCompleteness({
    displayName: profile.displayName,
    bio: profile.bio,
    department: profile.department,
    yearOfStudy: profile.yearOfStudy,
    program: profile.program,
    interestCount,
  });

  const updated = await prisma.profile.update({
    where: { id: profile.id },
    data: { completenessScore },
    include: {
      interests: { include: { interest: true } },
      tags: true,
    },
  });

  await prisma.auditLog.create({ data: { userId, action: "PROFILE_UPSERTED", ip: req.ip, userAgent: req.header("user-agent") ?? undefined } });

  return res.json({
    userId: updated.userId,
    displayName: updated.displayName,
    bio: updated.bio,
    department: updated.department,
    yearOfStudy: updated.yearOfStudy,
    program: updated.program,
    tags: updated.tags.map((t) => t.label),
    interests: updated.interests.map((i) => i.interest.name),
    completenessScore: updated.completenessScore,
  });
});

