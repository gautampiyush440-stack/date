import { Router } from "express";
import { BlockCreateSchema, ReportCreateSchema } from "../schemas";
import { prisma } from "../db";
import { requireAuth, type AuthedRequest } from "../auth/middleware";
import { validateBody } from "../http";

export const safetyRouter = Router();

safetyRouter.post("/report", requireAuth, validateBody(ReportCreateSchema), async (req: AuthedRequest, res) => {
  const reporterId = req.auth!.userId;
  const input = ReportCreateSchema.parse(req.body);

  await prisma.report.create({
    data: {
      reporterId,
      reportedId: input.reportedId,
      reason: input.reason,
      details: input.details ?? "",
    },
  });

  await prisma.auditLog.create({
    data: { userId: reporterId, action: "REPORT_CREATED", meta: input, ip: req.ip, userAgent: req.header("user-agent") ?? undefined },
  });

  return res.json({ ok: true });
});

safetyRouter.post("/block", requireAuth, validateBody(BlockCreateSchema), async (req: AuthedRequest, res) => {
  const blockerId = req.auth!.userId;
  const { blockedId } = BlockCreateSchema.parse(req.body);

  await prisma.block.upsert({
    where: { blockerId_blockedId: { blockerId, blockedId } },
    create: { blockerId, blockedId },
    update: {},
  });

  await prisma.auditLog.create({
    data: { userId: blockerId, action: "BLOCK_CREATED", meta: { blockedId }, ip: req.ip, userAgent: req.header("user-agent") ?? undefined },
  });

  return res.json({ ok: true });
});

