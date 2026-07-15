import { z } from "zod";
import { prisma } from "@/lib/db";
import { parseSceneData, serializeSceneData } from "@/lib/scene";
import { errorResponse, json } from "@/lib/api";
import { canEditWithShareMode } from "@/lib/share";

type Ctx = { params: Promise<{ token: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  try {
    const { token } = await ctx.params;
    const link = await prisma.shareLink.findUnique({
      where: { token },
      include: { scene: true },
    });

    if (!link) return json({ error: "Not found" }, { status: 404 });
    if (link.expiresAt && link.expiresAt < new Date()) {
      return json({ error: "Link expired" }, { status: 410 });
    }

    return json({
      mode: link.mode,
      canEdit: canEditWithShareMode(link.mode),
      scene: {
        id: link.scene.id,
        title: link.scene.title,
        data: parseSceneData(link.scene.data),
        updatedAt: link.scene.updatedAt,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

const updateSchema = z.object({
  data: z.object({
    elements: z.array(z.unknown()).optional(),
    appState: z.record(z.string(), z.unknown()).optional(),
    files: z.record(z.string(), z.unknown()).optional(),
  }),
  title: z.string().min(1).max(200).optional(),
});

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const { token } = await ctx.params;
    const link = await prisma.shareLink.findUnique({
      where: { token },
      include: { scene: true },
    });

    if (!link) return json({ error: "Not found" }, { status: 404 });
    if (link.expiresAt && link.expiresAt < new Date()) {
      return json({ error: "Link expired" }, { status: 410 });
    }
    if (!canEditWithShareMode(link.mode)) {
      return json({ error: "Read-only link" }, { status: 403 });
    }

    const body = updateSchema.parse(await req.json());
    const updated = await prisma.scene.update({
      where: { id: link.sceneId },
      data: {
        data: serializeSceneData(body.data),
        ...(body.title !== undefined ? { title: body.title.trim() } : {}),
      },
      select: { id: true, title: true, updatedAt: true },
    });

    return json({ scene: updated });
  } catch (err) {
    return errorResponse(err);
  }
}
