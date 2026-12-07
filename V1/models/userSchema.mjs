import mongoose from "mongoose";

export const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select:false = never returned by queries unless you ask with .select("+passwordHash")
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["admin", "hr"], default: "admin" },
    active: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: true }, // true until the user sets their own password
    tokenVersion: { type: Number, default: 0 },           // +1 on password change: logs out every other session
    failedAttempts: { type: Number, default: 0 },
    lockUntil: Date,
    lastLoginAt: Date,
    passwordChangedAt: Date,
  },
  { timestamps: true }
);
