import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { errorResponse, json } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const user = await requireAuth(req);
    const folders = await prisma.folder.findMany({
      where: { ownerId: user.id },
      orderBy: { name: "asc" },
      include: { _count: { select: { scenes: true } } },
    });
    return json({
      folders: folders.map((f) => ({
        id: f.id,
        name: f.name,
        sceneCount: f._count.scenes,
        createdAt: f.createdAt,
        updatedAt: f.updatedAt,
      })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

const createSchema = z.object({
  name: z.string().min(1).max(100),
});

export async function POST(req: Request) {
  try {
    const user = await requireAuth(req);
    const body = createSchema.parse(await req.json());
    const folder = await prisma.folder.create({
      data: { name: body.name.trim(), ownerId: user.id },
    });
    return json({ folder }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
