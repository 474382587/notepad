import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import DashboardClient from "@/components/DashboardClient";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const [scenes, folders] = await Promise.all([
    prisma.scene.findMany({
      where: { ownerId: session.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        folderId: true,
        updatedAt: true,
      },
    }),
    prisma.folder.findMany({
      where: { ownerId: session.id },
      orderBy: { name: "asc" },
      include: { _count: { select: { scenes: true } } },
    }),
  ]);

  return (
    <DashboardClient
      user={session}
      initialScenes={scenes.map((s) => ({
        ...s,
        updatedAt: s.updatedAt.toISOString(),
      }))}
      initialFolders={folders.map((f) => ({
        id: f.id,
        name: f.name,
        sceneCount: f._count.scenes,
      }))}
    />
  );
}
