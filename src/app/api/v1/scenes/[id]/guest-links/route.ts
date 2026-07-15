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

/**
 * Issue a guest access link for an existing scene (no end-user login).
 *
 * POST /api/v1/scenes/:id/guest-links
 * { "mode": "embed-edit", "expiresInSeconds": 86400 }
 */
const schema = z.object({
  mode: z.enum(SHARE_MODES).default("embed-edit"),
  expiresInSeconds: z.number().int().positive().max(60 * 60 * 24 * 365).optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

export async function POST(req: Request, ctx: Ctx) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const scene = await prisma.scene.findUnique({ where: { id } });
    if (!scene) return json({ error: "Not found" }, { status: 404 });
    if (scene.ownerId !== user.id) throw new ForbiddenError("Forbidden");

    const body = schema.parse(await req.json().catch(() => ({})));

    let expiresAt: Date | null = null;
    if (body.expiresAt) expiresAt = new Date(body.expiresAt);
    else if (body.expiresInSeconds) {
      expiresAt = new Date(Date.now() + body.expiresInSeconds * 1000);
    }

    const token = newShareToken();
    const link = await prisma.shareLink.create({
      data: {
        token,
        sceneId: id,
        mode: body.mode,
        expiresAt,
      },
    });

    return json(
      {
        link: {
          ...mapShareLink(link),
          url: shareLinkUrl(link.token, link.mode),
        },
      },
      { status: 201 },
    );
  } catch (err) {
    return errorResponse(err);
  }
}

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
