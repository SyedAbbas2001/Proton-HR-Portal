import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { createToken, setSessionCookie } from "@/lib/auth";
import { isLocked, registerFailure, registerSuccess, lockedMessage } from "@/lib/lockout";

// A real bcrypt hash of a random string. Used to spend the same time when the username
// doesn't exist, so response time doesn't reveal which usernames are real.
const DUMMY_HASH = "$2b$12$CXu.3CLu.xTbgHvdGjnkxeJxIQGvokrc4XeCSP5xOR8HPAIvtLLVm";

const wrong = () => NextResponse.json({ error: "Incorrect username or password" }, { status: 401 });

export async function POST(req) {
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
    return NextResponse.json(
      { error: "AUTH_SECRET is missing or shorter than 32 characters in the server settings" },
      { status: 500 }
    );
  }

  const { username, password } = await req.json().catch(() => ({}));
  if (typeof username !== "string" || typeof password !== "string" || !username || !password) return wrong();

  try {
    await connectDB();
    const user = await User.findOne({ username: username.trim().toLowerCase() }).select("+passwordHash");

    if (!user || !user.active) {
      await bcrypt.compare(password, DUMMY_HASH);
      return wrong();
    }

    if (isLocked(user)) {
      return NextResponse.json({ error: lockedMessage(user) }, { status: 429 });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      await registerFailure(user);
      if (isLocked(user)) return NextResponse.json({ error: lockedMessage(user) }, { status: 429 });
      return wrong();
    }

    await registerSuccess(user);
    const res = NextResponse.json({ ok: true, mustChangePassword: user.mustChangePassword });
    setSessionCookie(res, await createToken(user));
    return res;
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error: " + err.message }, { status: 500 });
  }
}
