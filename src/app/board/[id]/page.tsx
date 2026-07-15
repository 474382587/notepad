import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseSceneData } from "@/lib/scene";
import ExcalidrawEditorLazy from "@/components/ExcalidrawEditorLazy";
import ShareToolbar from "@/components/ShareToolbar";

type Props = { params: Promise<{ id: string }> };

export default async function BoardPage({ params }: Props) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const scene = await prisma.scene.findUnique({ where: { id } });
  if (!scene || scene.ownerId !== session.id) notFound();

  const data = parseSceneData(scene.data);

  return (
    <div className="board-page">
      <ShareToolbar sceneId={scene.id} />
      <ExcalidrawEditorLazy
        sceneId={scene.id}
        initialTitle={scene.title}
        initialData={data as never}
        saveUrl={`/api/scenes/${scene.id}`}
      />
    </div>
  );
}
