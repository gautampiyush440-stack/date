import type { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { env } from "./env";
import { verifyAccessToken } from "./auth/jwt";
import { prisma } from "./db";

export function createRealtime(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.WEB_ORIGIN,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const header = socket.handshake.headers["authorization"];
    const token =
      (typeof header === "string" && header.match(/^Bearer\s+(.+)$/i)?.[1]) ||
      (typeof socket.handshake.auth?.token === "string" ? socket.handshake.auth.token : null);

    if (!token) return next(new Error("UNAUTHORIZED"));
    try {
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.sub;
      socket.data.email = payload.email;
      return next();
    } catch {
      return next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", async (socket) => {
    const userId: string = socket.data.userId;

    // Join all match rooms for this user (MVP)
    const matches = await prisma.match.findMany({
      where: { status: "ACTIVE", OR: [{ userAId: userId }, { userBId: userId }] },
      select: { id: true },
      take: 200,
    });
    for (const m of matches) socket.join(`match:${m.id}`);
  });

  function emitMessage(event: { matchId: string; message: any }) {
    io.to(`match:${event.matchId}`).emit("message:new", event);
  }

  return { io, emitMessage };
}

