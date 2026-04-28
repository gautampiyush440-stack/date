import { Router } from "express";
import { SwipeSchema } from "../schemas";
import { prisma } from "../db";
import { requireAuth, type AuthedRequest } from "../auth/middleware";
import { validateBody } from "../http";

export const swipeRouter = Router();

function orderPair(a: string, b: string) {
  return a < b ? [a, b] : [b, a];
}

swipeRouter.post("/", requireAuth, validateBody(SwipeSchema), async (req: AuthedRequest, res) => {
  const fromUserId = req.auth!.userId;
  const { toUserId, direction } = SwipeSchema.parse(req.body);

  if (toUserId === fromUserId) return res.status(400).json({ error: "BAD_REQUEST" });

  // Block check
  const blocked = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: fromUserId, blockedId: toUserId },
        { blockerId: toUserId, blockedId: fromUserId },
      ],
    },
  });
  if (blocked) return res.status(403).json({ error: "BLOCKED" });

  await prisma.swipe.upsert({
    where: { fromUserId_toUserId: { fromUserId, toUserId } },
    create: {
      fromUserId,
      toUserId,
      direction,
      compatibilityScore: null,
      rankScore: null,
    },
    update: { direction },
  });

  await prisma.auditLog.create({ data: { userId: fromUserId, action: "SWIPE", meta: { toUserId, direction }, ip: req.ip, userAgent: req.header("user-agent") ?? undefined } });

  if (direction === "LIKE" || direction === "SUPERLIKE") {
    const theirSwipe = await prisma.swipe.findUnique({
      where: { fromUserId_toUserId: { fromUserId: toUserId, toUserId: fromUserId } },
    });

    if (theirSwipe && (theirSwipe.direction === "LIKE" || theirSwipe.direction === "SUPERLIKE")) {
      const [userAId, userBId] = orderPair(fromUserId, toUserId);
      const match = await prisma.match.upsert({
        where: { userAId_userBId: { userAId, userBId } },
        create: {
          userAId,
          userBId,
          status: "ACTIVE",
          compatibilityScore: null,
        },
        update: { status: "ACTIVE" },
      });

      await prisma.message.create({
        data: {
          matchId: match.id,
          senderId: fromUserId,
          kind: "SYSTEM",
          body: "You matched. Say hi.",
        },
      });

      return res.json({ matched: true, matchId: match.id });
    }
  }

  return res.json({ matched: false, matchId: null });
});

