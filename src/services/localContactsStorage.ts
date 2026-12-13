import { z } from 'zod';

const STORAGE_KEY = 'sahayak_local_contacts_v1';

/** Schema for a trusted local contact stored only on the user's device. */
export const LocalContactSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(80),
  phone: z
    .string()
    .trim()
    .min(3)
    .max(24)
    .regex(/^[+\d][\d\s-]{2,23}$/, 'Enter a valid phone number.'),
  note: z.string().trim().max(120).optional(),
  addedByUser: z.literal(true),
  verified: z.literal(false),
});

/** User-added local contact stored on-device only. */
export type LocalContact = z.infer<typeof LocalContactSchema>;

const LocalContactListSchema = z.array(LocalContactSchema).max(20);

let memoryFallback: LocalContact[] = [];

/** Loads user-added local contacts from localStorage (with safe fallback). */
export function loadLocalContacts(): LocalContact[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = LocalContactListSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return memoryFallback;
  }
}

/** Saves user-added local contacts on-device only. */
export function saveLocalContacts(contacts: LocalContact[]): void {
  const safe = LocalContactListSchema.parse(contacts);
  memoryFallback = safe;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
  } catch {
    // Private browsing or blocked storage: keep in-memory for the session.
  }
}
