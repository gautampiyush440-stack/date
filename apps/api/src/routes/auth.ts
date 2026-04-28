import { Router } from "express";
import { AuthRequestOtpSchema, AuthVerifyOtpSchema } from "../schemas";
import { prisma } from "../db";
import { validateBody } from "../http";
import { generateOtpCode, hashOtp } from "../auth/otp";
import { signAccessToken } from "../auth/jwt";

export const authRouter = Router();

authRouter.post("/request-otp", validateBody(AuthRequestOtpSchema), async (req, res) => {
  const { email } = AuthRequestOtpSchema.parse(req.body);
  const normalized = email.toLowerCase();

  const user =
    (await prisma.user.findUnique({ where: { email: normalized } })) ??
    (await prisma.user.create({ data: { email: normalized } }));

  const code = generateOtpCode();
  const codeHash = hashOtp(code);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.emailOtp.create({
    data: {
      userId: user.id,
      purpose: "login",
      codeHash,
      expiresAt,
      ip: req.ip,
      userAgent: req.header("user-agent") ?? undefined,
    },
  });

  await prisma.auditLog.create({
    data: { userId: user.id, action: "AUTH_OTP_REQUESTED", ip: req.ip, userAgent: req.header("user-agent") ?? undefined },
  });

  // MVP: print OTP to server logs. Production: send email (SES/Resend) + risk scoring.
  // eslint-disable-next-line no-console
  console.log(`[RINKI OTP] ${normalized} -> ${code} (expires in 10m)`);

  return res.json({ ok: true });
});

authRouter.post("/verify-otp", validateBody(AuthVerifyOtpSchema), async (req, res) => {
  const { email, code } = AuthVerifyOtpSchema.parse(req.body);
  const normalized = email.toLowerCase();

  const user = await prisma.user.findUnique({ where: { email: normalized } });
  if (!user) return res.status(401).json({ error: "INVALID_CODE" });

  const otp = await prisma.emailOtp.findFirst({
    where: {
      userId: user.id,
      purpose: "login",
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otp) return res.status(401).json({ error: "INVALID_CODE" });
  if (otp.codeHash !== hashOtp(code)) return res.status(401).json({ error: "INVALID_CODE" });

  await prisma.emailOtp.update({ where: { id: otp.id }, data: { consumedAt: new Date() } });
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { emailVerified: true, lastLoginAt: new Date() },
    select: { id: true, email: true, emailVerified: true },
  });

  await prisma.auditLog.create({
    data: { userId: user.id, action: "AUTH_OTP_VERIFIED", ip: req.ip, userAgent: req.header("user-agent") ?? undefined },
  });

  const token = signAccessToken({ id: updated.id, email: updated.email });
  return res.json({ token, user: updated });
});

