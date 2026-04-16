import type { Request } from "express";
import type { UserPublic } from "../models/User";

declare global {
  namespace Express {
    interface Request {
      user?: UserPublic;
    }
  }
}

export type RequestWithUser = Request & { user: UserPublic };

