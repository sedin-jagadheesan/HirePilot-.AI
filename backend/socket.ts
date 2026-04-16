import { Server as HttpServer } from "http";
import jwt from "jsonwebtoken";
import { Server, Socket } from "socket.io";
import { env } from "./config/environment";

let io: Server | null = null;

type AuthPayload = {
  sub: string;
  email: string;
  role: string;
};

function verifySocketToken(socket: Socket) {
  const token = typeof socket.handshake.auth.token === "string" ? socket.handshake.auth.token : undefined;

  if (!token) {
    return null;
  }

  try {
    return jwt.verify(token, env.JWT_SECRET) as AuthPayload;
  } catch {
    return null;
  }
}

export function initializeSocket(server: HttpServer) {
  io = new Server(server, {
    cors: {
      origin: env.ALLOWED_ORIGINS,
      credentials: true
    }
  });

  io.on("connection", (socket) => {
    const auth = verifySocketToken(socket);
    socket.data.auth = auth;

    socket.on("join:hr", ({ interviewId }: { interviewId: string }) => {
      if (auth) {
        socket.join(`hr:${interviewId}`);
      }
    });

    socket.on("join:candidate", ({ candidateId }: { candidateId: string }) => {
      socket.join(`candidate:${candidateId}`);
    });
  });

  return io;
}

function ensureIo() {
  if (!io) {
    throw new Error("Socket.IO has not been initialized.");
  }
  return io;
}

export function emitCandidateStatusUpdate(interviewId: string, payload: Record<string, unknown>) {
  ensureIo().to(`hr:${interviewId}`).emit("candidate:status", payload);
}

export function emitProctoringEvent(interviewId: string, payload: Record<string, unknown>) {
  ensureIo().to(`hr:${interviewId}`).emit("proctoring:event", payload);
}

export function emitInviteStatus(interviewId: string, payload: Record<string, unknown>) {
  ensureIo().to(`hr:${interviewId}`).emit("invite:status", payload);
}

export function emitCandidateSession(candidateId: string, payload: Record<string, unknown>) {
  ensureIo().to(`candidate:${candidateId}`).emit("candidate:session", payload);
}

