import { Router } from "express";
import { prisma } from "../db";
import { requireAuth, type AuthedRequest } from "../auth/middleware";

export const matchesRouter = Router();

matchesRouter.get("/", requireAuth, async (req: AuthedRequest, res) => {
  const userId = req.auth!.userId;

  const matches = await prisma.match.findMany({
    where: {
      status: "ACTIVE",
      OR: [{ userAId: userId }, { userBId: userId }],
    },
    orderBy: [{ lastMessageAt: "desc" }, { updatedAt: "desc" }],
    take: 50,
    include: {
      userA: { include: { profile: true, photos: { orderBy: { position: "asc" }, take: 1 } } },
      userB: { include: { profile: true, photos: { orderBy: { position: "asc" }, take: 1 } } },
    },
  });

  const items = matches.map((m) => {
    const other = m.userAId === userId ? m.userB : m.userA;
    const otherDisplayName = other.profile?.displayName ?? other.email.split("@")[0]!;
    const otherPrimaryPhotoUrl = other.photos[0]?.url ?? null;
    return {
      matchId: m.id,
      otherUserId: other.id,
      otherDisplayName,
      otherPrimaryPhotoUrl,
      lastMessageAt: m.lastMessageAt ? m.lastMessageAt.toISOString() : null,
    };
  });

  return res.json({ matches: items });
});

matchesRouter.get("/:matchId/messages", requireAuth, async (req: AuthedRequest, res) => {
  const userId = req.auth!.userId;
  const matchId = req.params.matchId!;

  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match) return res.status(404).json({ error: "NOT_FOUND" });
  if (match.userAId !== userId && match.userBId !== userId) return res.status(403).json({ error: "FORBIDDEN" });

  const messages = await prisma.message.findMany({
    where: { matchId },
    orderBy: { createdAt: "asc" },
    take: 200,
  });

  return res.json({
    messages: messages.map((m) => ({
      id: m.id,
      matchId: m.matchId,
      senderId: m.senderId,
      body: m.body,
      createdAt: m.createdAt.toISOString(),
    })),
  });
});

