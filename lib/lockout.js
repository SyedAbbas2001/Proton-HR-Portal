export const MAX_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;

export const isLocked = (user) => Boolean(user.lockUntil && user.lockUntil > new Date());

export const minutesLeft = (user) => Math.max(1, Math.ceil((user.lockUntil - new Date()) / 60000));

// Call after a wrong password. After MAX_ATTEMPTS in a row the account is locked for LOCK_MINUTES.
export async function registerFailure(user) {
  user.failedAttempts = (user.failedAttempts || 0) + 1;
  if (user.failedAttempts >= MAX_ATTEMPTS) {
    user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60000);
    user.failedAttempts = 0;
  }
  await user.save();
}

export async function registerSuccess(user) {
  user.failedAttempts = 0;
  user.lockUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();
}

export const lockedMessage = (user) =>
  `Too many failed attempts. Try again in ${minutesLeft(user)} minute${minutesLeft(user) === 1 ? "" : "s"}.`;
