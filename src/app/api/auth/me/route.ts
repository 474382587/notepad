import { getSession } from "@/lib/auth";
import { json } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session) return json({ user: null }, { status: 401 });
  return json({ user: session });
}
