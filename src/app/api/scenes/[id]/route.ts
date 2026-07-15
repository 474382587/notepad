import { z } from "zod";
import { prisma } from "@/lib/db";
import { ForbiddenError, requireAuth } from "@/lib/auth";
import { parseSceneData, serializeSceneData } from "@/lib/scene";
import { errorResponse, json } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

async function getOwnedScene(id: string, userId: string) {
  const scene = await prisma.scene.findUnique({ where: { id } });
  if (!scene) return null;
  if (scene.ownerId !== userId) throw new ForbiddenError("Forbidden");
  return scene;
}

export async function GET(req: Request, ctx: Ctx) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const scene = await getOwnedScene(id, user.id);
    if (!scene) return json({ error: "Not found" }, { status: 404 });

    return json({
      scene: {
        id: scene.id,
        title: scene.title,
        folderId: scene.folderId,
        data: parseSceneData(scene.data),
        createdAt: scene.createdAt,
        updatedAt: scene.updatedAt,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  folderId: z.string().nullable().optional(),
  data: z
    .object({
      elements: z.array(z.unknown()).optional(),
      appState: z.record(z.string(), z.unknown()).optional(),
      files: z.record(z.string(), z.unknown()).optional(),
    })
    .optional(),
  thumbnail: z.string().nullable().optional(),
});

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const scene = await getOwnedScene(id, user.id);
    if (!scene) return json({ error: "Not found" }, { status: 404 });

    const body = updateSchema.parse(await req.json());

    if (body.folderId) {
      const folder = await prisma.folder.findFirst({
        where: { id: body.folderId, ownerId: user.id },
      });
      if (!folder) return json({ error: "Folder not found" }, { status: 404 });
    }

    const updated = await prisma.scene.update({
      where: { id },
      data: {
        ...(body.title !== undefined ? { title: body.title.trim() } : {}),
        ...(body.folderId !== undefined ? { folderId: body.folderId } : {}),
        ...(body.data !== undefined
          ? { data: serializeSceneData(body.data) }
          : {}),
        ...(body.thumbnail !== undefined ? { thumbnail: body.thumbnail } : {}),
      },
      select: {
        id: true,
        title: true,
        folderId: true,
        updatedAt: true,
      },
    });

    return json({ scene: updated });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: Request, ctx: Ctx) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const scene = await getOwnedScene(id, user.id);
    if (!scene) return json({ error: "Not found" }, { status: 404 });

    await prisma.scene.delete({ where: { id } });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
