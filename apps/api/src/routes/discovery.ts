import { Router } from "express";
import { prisma } from "../db";
import { requireAuth, type AuthedRequest } from "../auth/middleware";

export const discoveryRouter = Router();

function fallbackCompatibilityScore(a: { interests: string[] }, b: { interests: string[] }) {
  const setA = new Set(a.interests.map((x) => x.toLowerCase()));
  const setB = new Set(b.interests.map((x) => x.toLowerCase()));
  if (setA.size === 0 || setB.size === 0) return 55;
  let shared = 0;
  for (const x of setA) if (setB.has(x)) shared++;
  const jaccard = shared / (setA.size + setB.size - shared);
  return Math.max(40, Math.min(98, Math.round(40 + jaccard * 60)));
}

discoveryRouter.get("/feed", requireAuth, async (req: AuthedRequest, res) => {
  const userId = req.auth!.userId;

  const meProfile = await prisma.profile.findUnique({
    where: { userId },
    include: { interests: { include: { interest: true } } },
  });
  if (!meProfile) return res.status(400).json({ error: "PROFILE_REQUIRED" });

  const swiped = await prisma.swipe.findMany({ where: { fromUserId: userId }, select: { toUserId: true } });
  const swipedIds = new Set(swiped.map((s) => s.toUserId));

  const blocks = await prisma.block.findMany({
    where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
    select: { blockerId: true, blockedId: true },
  });
  const blockedIds = new Set<string>();
  for (const b of blocks) {
    if (b.blockerId === userId) blockedIds.add(b.blockedId);
    if (b.blockedId === userId) blockedIds.add(b.blockerId);
  }

  const candidates = await prisma.profile.findMany({
    where: {
      userId: { not: userId },
      user: { status: "ACTIVE", emailVerified: true },
    },
    take: 50,
    include: {
      tags: true,
      interests: { include: { interest: true } },
      user: { include: { photos: { orderBy: { position: "asc" }, take: 1 } } },
    },
    orderBy: { updatedAt: "desc" },
  });

  const meInterests = meProfile.interests.map((i) => i.interest.name);

  const cards = candidates
    .filter((p) => !swipedIds.has(p.userId) && !blockedIds.has(p.userId))
    .slice(0, 20)
    .map((p) => {
      const interests = p.interests.map((i) => i.interest.name);
      const score = fallbackCompatibilityScore({ interests: meInterests }, { interests });
      const primaryPhotoUrl = p.user.photos[0]?.url ?? null;
      return {
        userId: p.userId,
        displayName: p.displayName,
        bio: p.bio,
        department: p.department,
        yearOfStudy: p.yearOfStudy,
        program: p.program,
        primaryPhotoUrl,
        tags: p.tags.map((t) => t.label),
        compatibilityScore: score,
      };
    })
    .sort((a, b) => b.compatibilityScore - a.compatibilityScore);

  return res.json({ cards });
});

