import { prisma } from "@/lib/db";
import { ForbiddenError, requireAuth } from "@/lib/auth";
import { errorResponse, json } from "@/lib/api";

type Ctx = { params: Promise<{ id: string; linkId: string }> };

export async function DELETE(req: Request, ctx: Ctx) {
  try {
    const user = await requireAuth(req);
    const { id, linkId } = await ctx.params;
    const scene = await prisma.scene.findUnique({ where: { id } });
    if (!scene) return json({ error: "Not found" }, { status: 404 });
    if (scene.ownerId !== user.id) throw new ForbiddenError("Forbidden");

    const link = await prisma.shareLink.findFirst({
      where: { id: linkId, sceneId: id },
    });
    if (!link) return json({ error: "Link not found" }, { status: 404 });

    await prisma.shareLink.delete({ where: { id: linkId } });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
