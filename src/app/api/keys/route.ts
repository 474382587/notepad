import { z } from "zod";
import { prisma } from "@/lib/db";
import { generateApiKey, requireAuth } from "@/lib/auth";
import { errorResponse, json } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const user = await requireAuth(req);
    const keys = await prisma.apiKey.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        createdAt: true,
        lastUsedAt: true,
      },
    });
    return json({ keys });
  } catch (err) {
    return errorResponse(err);
  }
}

const createSchema = z.object({
  name: z.string().min(1).max(80),
});

export async function POST(req: Request) {
  try {
    const user = await requireAuth(req);
    const body = createSchema.parse(await req.json());
    const { raw, prefix, keyHash } = generateApiKey();

    const key = await prisma.apiKey.create({
      data: {
        name: body.name.trim(),
        keyHash,
        keyPrefix: prefix,
        ownerId: user.id,
      },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        createdAt: true,
      },
    });

    // raw key shown once
    return json({ key: { ...key, secret: raw } }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
