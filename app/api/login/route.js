import crypto from "crypto";
import { NextResponse } from "next/server";
import { createToken, COOKIE_NAME } from "@/lib/auth";

// Compare hashes of both strings (protects against timing attacks)
const hash = (s) => crypto.createHash("sha256").update(String(s)).digest();
const same = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));

export async function POST(req) {
  if (!process.env.AUTH_SECRET || !process.env.HR_PASSWORD) {
    return NextResponse.json(
      { error: "HR_PASSWORD or AUTH_SECRET is not set on the server" },
      { status: 500 }
    );
  }

  const { username, password } = await req.json();
  const okUser = same(username || "", process.env.HR_USERNAME || "admin");
  const okPass = same(password || "", process.env.HR_PASSWORD);

  if (!(okUser && okPass)) {
    return NextResponse.json({ error: "Incorrect username or password" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, await createToken(), {
    httpOnly: true, // the cookie can't be read from JavaScript
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return res;
}
