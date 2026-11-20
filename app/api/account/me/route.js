import { NextResponse } from "next/server";
import { getSessionUser, unauthorized } from "@/lib/session";

// Who am I? Used by the sidebar and the Settings page.
export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  return NextResponse.json({
    name: user.name,
    username: user.username,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
    lastLoginAt: user.lastLoginAt,
    passwordChangedAt: user.passwordChangedAt,
  });
}
