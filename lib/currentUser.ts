import { cookies } from "next/headers";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";

// Server Component helper — middleware already guarantees a valid session
// exists on every protected route, this just fetches the user for display.
export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return getUserForToken(token);
}
