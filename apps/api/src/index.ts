import http from "http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import { env } from "./env";
import { authRouter } from "./routes/auth";
import { meRouter } from "./routes/me";
import { profileRouter } from "./routes/profile";
import { discoveryRouter } from "./routes/discovery";
import { swipeRouter } from "./routes/swipe";
import { matchesRouter } from "./routes/matches";
import { safetyRouter } from "./routes/safety";
import { createMessagesRouter } from "./routes/messages";
import { createRealtime } from "./realtime";

const app = express();
app.set("trust proxy", 1);

app.use(
  cors({
    origin: env.WEB_ORIGIN,
    credentials: true,
  }),
);
app.use(helmet());
app.use(express.json({ limit: "1mb" }));

app.use(
  rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use("/auth", authRouter);
app.use("/me", meRouter);
app.use("/profile", profileRouter);
app.use("/discovery", discoveryRouter);
app.use("/swipe", swipeRouter);
app.use("/matches", matchesRouter);
app.use("/", safetyRouter);

const httpServer = http.createServer(app);
const realtime = createRealtime(httpServer);

app.use("/messages", createMessagesRouter(realtime.emitMessage));

httpServer.listen(env.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`[api] listening on :${env.PORT}`);
});

