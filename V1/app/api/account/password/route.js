import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import User from "@/models/User";
import { getSessionUser, unauthorized } from "@/lib/session";
import { createToken, setSessionCookie } from "@/lib/auth";
import { validatePassword } from "@/lib/passwordPolicy.mjs";
import { isLocked, registerFailure, lockedMessage } from "@/lib/lockout";

const bad = (error, status = 400) => NextResponse.json({ error }, { status });

// Body: { currentPassword, newPassword }
// Note: wrong input returns 400 (not 401), because 401 means "log the user out" for the app.
export async function POST(req) {
  const session = await getSessionUser();
  if (!session) return unauthorized();

  const { currentPassword, newPassword } = await req.json().catch(() => ({}));
  if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
    return bad("Please fill in all fields");
  }

  const user = await User.findById(session._id).select("+passwordHash");
  if (!user) return unauthorized();

  if (isLocked(user)) return bad(lockedMessage(user), 429);

  // Guessing the current password counts as a failed attempt, same as on the login page
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    await registerFailure(user);
    return bad(isLocked(user) ? lockedMessage(user) : "Current password is incorrect", isLocked(user) ? 429 : 400);
  }

  const problem = validatePassword(newPassword, { username: user.username });
  if (problem) return bad(problem);
  if (await bcrypt.compare(newPassword, user.passwordHash)) {
    return bad("New password must be different from the current one");
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.mustChangePassword = false;
  user.passwordChangedAt = new Date();
  user.tokenVersion += 1; // every other logged-in browser is signed out
  user.failedAttempts = 0;
  user.lockUntil = undefined;
  await user.save();

  // Give THIS browser a fresh session so the user stays logged in
  const res = NextResponse.json({ ok: true });
  setSessionCookie(res, await createToken(user));
  return res;
}
