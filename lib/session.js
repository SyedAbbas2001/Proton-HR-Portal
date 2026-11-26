import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { connectDB } from "./db";
import User from "@/models/User";
import { COOKIE_NAME, verifyToken } from "./auth";

// Returns the logged-in user, or null.
// middleware.js only checks the cookie's signature. This ALSO checks the database, so:
//  - a deactivated user is locked out immediately
//  - after a password change every older session stops working (tokenVersion changed)
export async function getSessionUser() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  const payload = token ? await verifyToken(token) : null;
  if (!payload?.sub) return null;

  await connectDB();
  const user = await User.findById(payload.sub);
  if (!user || !user.active || user.tokenVersion !== payload.tv) return null;
  return user;
}

export const unauthorized = () => NextResponse.json({ error: "Login required" }, { status: 401 });
