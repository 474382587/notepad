import { z } from "zod";
import { prisma } from "@/lib/db";
import { ForbiddenError, requireAuth } from "@/lib/auth";
import { errorResponse, json } from "@/lib/api";
import {
  mapShareLink,
  newShareToken,
  SHARE_MODES,
  shareLinkUrl,
} from "@/lib/share";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const scene = await prisma.scene.findUnique({ where: { id } });
    if (!scene) return json({ error: "Not found" }, { status: 404 });
    if (scene.ownerId !== user.id) throw new ForbiddenError("Forbidden");

    const links = await prisma.shareLink.findMany({
      where: { sceneId: id },
      orderBy: { createdAt: "desc" },
    });

    return json({ links: links.map(mapShareLink) });
  } catch (err) {
    return errorResponse(err);
  }
}

const createSchema = z.object({
  mode: z.enum(SHARE_MODES),
  expiresAt: z.string().datetime().nullable().optional(),
});

export async function POST(req: Request, ctx: Ctx) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const scene = await prisma.scene.findUnique({ where: { id } });
    if (!scene) return json({ error: "Not found" }, { status: 404 });
    if (scene.ownerId !== user.id) throw new ForbiddenError("Forbidden");

    const body = createSchema.parse(await req.json());
    const token = newShareToken();
    const link = await prisma.shareLink.create({
      data: {
        token,
        sceneId: id,
        mode: body.mode,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      },
    });

    return json(
      {
        link: {
          id: link.id,
          token: link.token,
          mode: link.mode,
          url: shareLinkUrl(link.token, link.mode),
          createdAt: link.createdAt,
          expiresAt: link.expiresAt,
        },
      },
      { status: 201 },
    );
  } catch (err) {
    return errorResponse(err);
  }
}
