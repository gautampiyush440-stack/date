import jwt from "jsonwebtoken";
import { env } from "../env";

export type JwtUser = {
  sub: string;
  email: string;
};

export function signAccessToken(user: { id: string; email: string }) {
  return jwt.sign({ sub: user.id, email: user.email } satisfies JwtUser, env.JWT_SECRET, {
    expiresIn: "14d",
  });
}

export function verifyAccessToken(token: string): JwtUser {
  return jwt.verify(token, env.JWT_SECRET) as JwtUser;
}

