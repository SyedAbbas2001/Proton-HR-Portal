// Creates the first admin account (or resets its password).
//
//   npm run seed              create the admin from .env.local (skips if it already exists)
//   npm run seed -- --reset   reset the admin's password (use this if you forget it)
//
// Reads from .env.local:  MONGODB_URI, ADMIN_USERNAME, ADMIN_NAME, ADMIN_PASSWORD
// If ADMIN_PASSWORD is empty, a strong random one is generated and printed ONCE.
// The admin is forced to choose their own password at the first login.
import path from "path";
import crypto from "crypto";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { UserSchema } from "../models/userSchema.mjs";
import { validatePassword } from "../lib/passwordPolicy.mjs";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local"), quiet: true });

const reset = process.argv.includes("--reset");
const username = (process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
const name = (process.env.ADMIN_NAME || "HR Admin").trim();

// 16 characters, always with letters and digits, no look-alike characters (0/O, 1/l)
function randomPassword() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const all = letters + digits;
  let pw;
  do {
    pw = "";
    while (pw.length < 14) pw += all[crypto.randomInt(all.length)];
    pw += digits[crypto.randomInt(digits.length)] + letters[crypto.randomInt(letters.length)]; // guarantee both kinds
  } while (validatePassword(pw, { username })); // try again in the (very unlikely) case a rule fails
  return pw;
}

function fail(message) {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

async function main() {
  if (!process.env.MONGODB_URI) fail("MONGODB_URI is not set. Add it to .env.local first.");

  let password = process.env.ADMIN_PASSWORD;
  let generated = false;
  if (!password) {
    password = randomPassword();
    generated = true;
  } else {
    const problem = validatePassword(password, { username });
    if (problem) fail(`ADMIN_PASSWORD is not allowed: ${problem}.`);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const User = mongoose.models.User || mongoose.model("User", UserSchema);
  await User.init(); // makes sure the unique index on username exists

  const existing = await User.findOne({ username });
  const passwordHash = await bcrypt.hash(password, 12);

  if (existing && !reset) {
    console.log(`\n• User "${username}" already exists, nothing changed.`);
    console.log("  Forgot the password? Run:  npm run seed -- --reset\n");
    return;
  }

  if (existing) {
    existing.passwordHash = passwordHash;
    existing.mustChangePassword = true;
    existing.tokenVersion = (existing.tokenVersion || 0) + 1; // signs out every open session
    existing.failedAttempts = 0;
    existing.lockUntil = undefined;
    existing.active = true;
    await existing.save();
    console.log(`\n✓ Password reset for "${username}". They must choose a new one at the next login.`);
  } else {
    await User.create({ name, username, passwordHash, role: "admin", mustChangePassword: true });
    console.log(`\n✓ Admin account created: "${username}" (${name}).`);
  }

  if (generated) {
    console.log("\n  Temporary password (shown only now, save it):");
    console.log(`\n      ${password}\n`);
  } else {
    console.log("\n  Now REMOVE ADMIN_PASSWORD from .env.local. It is no longer needed.\n");
  }
}

main()
  .catch((err) => fail(err.message))
  .finally(() => mongoose.disconnect());
