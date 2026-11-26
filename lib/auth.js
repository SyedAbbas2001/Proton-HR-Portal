import { SignJWT, jwtVerify } from "jose";

export const COOKIE_NAME = "hr_session";
const MAX_AGE = 60 * 60 * 8; // 8 hours

const secretKey = () => new TextEncoder().encode(process.env.AUTH_SECRET || "");

// Created on login / password change and stored in an httpOnly cookie
export async function createToken(user) {
  return new SignJWT({
    role: user.role,
    tv: user.tokenVersion,          // must still match the database, or the session is dead
    mcp: user.mustChangePassword,   // "must change password": middleware keeps the user on that page
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user._id))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secretKey());
}

// Returns the token's data if it is genuine and not expired, otherwise null
export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return payload;
  } catch {
    return null;
  }
}

// Puts the session cookie on a NextResponse
export function setSessionCookie(res, token) {
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true, // the cookie can't be read from JavaScript
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export function clearSessionCookie(res) {
  res.cookies.set(COOKIE_NAME, "", { path: "/", maxAge: 0 });
}
