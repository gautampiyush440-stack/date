import { Router } from "express";
import { SendMessageSchema } from "../schemas";
import { prisma } from "../db";
import { requireAuth, type AuthedRequest } from "../auth/middleware";
import { validateBody } from "../http";

export const messagesRouter = Router();

export type RealtimeEmitter = (event: { matchId: string; message: { id: string; matchId: string; senderId: string; body: string; createdAt: string } }) => void;

export function createMessagesRouter(emitRealtime: RealtimeEmitter) {
  messagesRouter.post("/", requireAuth, validateBody(SendMessageSchema), async (req: AuthedRequest, res) => {
    const userId = req.auth!.userId;
    const { matchId, body } = SendMessageSchema.parse(req.body);

    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) return res.status(404).json({ error: "NOT_FOUND" });
    if (match.status !== "ACTIVE") return res.status(400).json({ error: "MATCH_INACTIVE" });
    if (match.userAId !== userId && match.userBId !== userId) return res.status(403).json({ error: "FORBIDDEN" });

    const msg = await prisma.message.create({
      data: { matchId, senderId: userId, kind: "TEXT", body },
    });

    await prisma.match.update({ where: { id: matchId }, data: { lastMessageAt: msg.createdAt } });

    const payload = {
      id: msg.id,
      matchId: msg.matchId,
      senderId: msg.senderId,
      body: msg.body,
      createdAt: msg.createdAt.toISOString(),
    };

    emitRealtime({ matchId, message: payload });

    return res.json({ message: payload });
  });

  return messagesRouter;
}

