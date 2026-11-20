import { SignJWT, jwtVerify } from "jose";

export const COOKIE_NAME = "hr_session";

const secretKey = () => new TextEncoder().encode(process.env.AUTH_SECRET || "");

// Created on login and stored in a cookie (valid for 8 hours)
export async function createToken() {
  return new SignJWT({ role: "hr" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secretKey());
}

// Returns true if the token is genuine and has not expired
export async function verifyToken(token) {
  try {
    await jwtVerify(token, secretKey());
    return true;
  } catch {
    return false;
  }
}
