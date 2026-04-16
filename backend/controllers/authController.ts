import bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";
import { prisma } from "../config/database";
import { env } from "../config/environment";
import { userPublicSelect } from "../models/User";
import { AppError } from "../middleware/errorHandler";
import { signAccessToken } from "../middleware/auth";
import { authSchemas, validateBody } from "../utils/validators";

export async function register(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(authSchemas.register, req.body);

  const existing = await prisma.user.findUnique({
    where: { email: payload.email }
  });

  if (existing) {
    throw new AppError("A user with that email already exists.", 409);
  }

  const hashedPassword = await bcrypt.hash(payload.password, env.BCRYPT_SALT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      email: payload.email,
      role: payload.role as UserRole,
      hashedPassword
    },
    select: userPublicSelect
  });

  const token = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role
  });

  return res.status(201).json({
    user,
    token
  });
}

export async function login(req: import("express").Request, res: import("express").Response) {
  const payload = validateBody(authSchemas.login, req.body);
  const user = await prisma.user.findUnique({
    where: {
      email: payload.email
    }
  });

  if (!user) {
    throw new AppError("The email or password is incorrect.", 401);
  }

  const isValid = await bcrypt.compare(payload.password, user.hashedPassword);
  if (!isValid) {
    throw new AppError("The email or password is incorrect.", 401);
  }

  const token = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role
  });

  return res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    }
  });
}

export async function me(req: import("express").Request, res: import("express").Response) {
  return res.json({
    user: req.user
  });
}

