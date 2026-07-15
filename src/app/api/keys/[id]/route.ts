import { prisma } from "@/lib/db";
import { ForbiddenError, requireAuth } from "@/lib/auth";
import { errorResponse, json } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(req: Request, ctx: Ctx) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const key = await prisma.apiKey.findUnique({ where: { id } });
    if (!key) return json({ error: "Not found" }, { status: 404 });
    if (key.ownerId !== user.id) throw new ForbiddenError("Forbidden");

    await prisma.apiKey.delete({ where: { id } });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
