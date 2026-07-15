import { nanoid } from "nanoid";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { emptySceneData, serializeSceneData } from "@/lib/scene";
import { errorResponse, json } from "@/lib/api";
import { SHARE_MODES, appBaseUrl, shareLinkUrl } from "@/lib/share";

/**
 * Integration API for external apps.
 * Auth: Authorization: Bearer <api_key or session jwt>
 *
 * Guest editing (no Notepad login for end users):
 *   createShareLinks: ["embed-edit"]  → iframe URL that can edit + autosave
 */
const createSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  data: z
    .object({
      elements: z.array(z.unknown()).optional(),
      appState: z.record(z.string(), z.unknown()).optional(),
      files: z.record(z.string(), z.unknown()).optional(),
    })
    .optional(),
  createShareLinks: z
    .array(z.enum(SHARE_MODES))
    .optional()
    .default(["embed-edit", "view"]),
});

export async function POST(req: Request) {
  try {
    const user = await requireAuth(req);
    const body = createSchema.parse(await req.json().catch(() => ({})));

    const scene = await prisma.scene.create({
      data: {
        title: body.title?.trim() || "Untitled",
        ownerId: user.id,
        data: body.data ? serializeSceneData(body.data) : emptySceneData(),
      },
    });

    const base = appBaseUrl();
    const modes = body.createShareLinks ?? ["embed-edit", "view"];
    const links = [];

    for (const mode of modes) {
      const token = nanoid(21);
      const link = await prisma.shareLink.create({
        data: { token, sceneId: scene.id, mode },
      });
      links.push({
        mode: link.mode,
        token: link.token,
        url: shareLinkUrl(link.token, link.mode, base),
      });
    }

    return json(
      {
        scene: {
          id: scene.id,
          title: scene.title,
          url: `${base}/board/${scene.id}`,
          createdAt: scene.createdAt,
        },
        links,
      },
      { status: 201 },
    );
  } catch (err) {
    return errorResponse(err);
  }
}

export async function GET(req: Request) {
  try {
    const user = await requireAuth(req);
    const scenes = await prisma.scene.findMany({
      where: { ownerId: user.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
      },
      take: 100,
    });
    const base = appBaseUrl();
    return json({
      scenes: scenes.map((s) => ({
        ...s,
        url: `${base}/board/${s.id}`,
      })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}
