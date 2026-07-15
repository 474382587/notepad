import { prisma } from "@/lib/db";
import { ForbiddenError, requireAuth } from "@/lib/auth";
import { parseSceneData } from "@/lib/scene";
import { errorResponse, json } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const scene = await prisma.scene.findUnique({ where: { id } });
    if (!scene) return json({ error: "Not found" }, { status: 404 });
    if (scene.ownerId !== user.id) throw new ForbiddenError("Forbidden");

    const base = process.env.NEXT_PUBLIC_APP_URL || "";
    return json({
      scene: {
        id: scene.id,
        title: scene.title,
        data: parseSceneData(scene.data),
        url: `${base}/board/${scene.id}`,
        createdAt: scene.createdAt,
        updatedAt: scene.updatedAt,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: Request, ctx: Ctx) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const scene = await prisma.scene.findUnique({ where: { id } });
    if (!scene) return json({ error: "Not found" }, { status: 404 });
    if (scene.ownerId !== user.id) throw new ForbiddenError("Forbidden");

    await prisma.scene.delete({ where: { id } });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
