import "server-only";
import { getProfile } from "./session";

/** True when the signed-in person is the platform owner (OWNER_EMAIL), who sees demo requests. */
export async function isOwner() {
  const owner = (process.env.OWNER_EMAIL ?? "").toLowerCase().trim();
  if (!owner) return false;
  const { profile } = await getProfile();
  return profile?.email.toLowerCase() === owner;
}
