import { z } from "zod";
import { prisma } from "@/lib/db";
import { ForbiddenError, requireAuth } from "@/lib/auth";
import { errorResponse, json } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const folder = await prisma.folder.findUnique({ where: { id } });
    if (!folder) return json({ error: "Not found" }, { status: 404 });
    if (folder.ownerId !== user.id) throw new ForbiddenError("Forbidden");

    const body = z.object({ name: z.string().min(1).max(100) }).parse(await req.json());
    const updated = await prisma.folder.update({
      where: { id },
      data: { name: body.name.trim() },
    });
    return json({ folder: updated });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: Request, ctx: Ctx) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const folder = await prisma.folder.findUnique({ where: { id } });
    if (!folder) return json({ error: "Not found" }, { status: 404 });
    if (folder.ownerId !== user.id) throw new ForbiddenError("Forbidden");

    await prisma.scene.updateMany({
      where: { folderId: id },
      data: { folderId: null },
    });
    await prisma.folder.delete({ where: { id } });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
