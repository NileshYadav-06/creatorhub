import { z } from 'zod';
import { isReservedUsername } from '../lib/reservedUsernames.js';

const email = z
  .string('Enter your email address')
  .trim()
  .toLowerCase()
  .max(254, 'This email address is too long')
  .pipe(z.email('Enter a complete email address, like name@example.com'));

export const displayName = z
  .string('Enter the name others will see')
  .trim()
  .min(1, 'Enter the name others will see')
  .max(50, 'Use at most 50 characters')
  .regex(/^\P{Cc}*$/u, 'Use letters, numbers and normal signs');

export const registerSchema = z.object({
  email,
  username: z
    .string('Choose a username')
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, 'Use 3 to 20 letters (a to z), numbers or _')
    .refine((value) => !isReservedUsername(value), 'This username is not available'),
  displayName,
  // bcrypt ignores everything after 72 bytes, so a longer password
  // would be less safe than it looks
  password: z
    .string('Choose a password')
    .min(10, 'Use at least 10 characters')
    .refine((value) => Buffer.byteLength(value) <= 72, 'This password is too long. Use at most 72 characters'),
});

// No rules for the password here: they belong to registration. The limit
// only stops someone from sending huge texts.
export const loginSchema = z.object({
  email,
  password: z.string('Enter your password').min(1, 'Enter your password').max(1000, 'This password is too long'),
});
