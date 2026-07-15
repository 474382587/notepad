import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { emptySceneData } from "@/lib/scene";
import { errorResponse, json } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const user = await requireAuth(req);
    const { searchParams } = new URL(req.url);
    const folderId = searchParams.get("folderId");

    const scenes = await prisma.scene.findMany({
      where: {
        ownerId: user.id,
        ...(folderId === "null"
          ? { folderId: null }
          : folderId
            ? { folderId }
            : {}),
      },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        folderId: true,
        thumbnail: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return json({ scenes });
  } catch (err) {
    return errorResponse(err);
  }
}

const createSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  folderId: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await requireAuth(req);
    const body = createSchema.parse(await req.json().catch(() => ({})));

    if (body.folderId) {
      const folder = await prisma.folder.findFirst({
        where: { id: body.folderId, ownerId: user.id },
      });
      if (!folder) return json({ error: "Folder not found" }, { status: 404 });
    }

    const scene = await prisma.scene.create({
      data: {
        title: body.title?.trim() || "Untitled",
        ownerId: user.id,
        folderId: body.folderId ?? null,
        data: emptySceneData(),
      },
      select: {
        id: true,
        title: true,
        folderId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return json({ scene }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
