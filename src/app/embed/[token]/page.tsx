import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { parseSceneData } from "@/lib/scene";
import { canEditWithShareMode, isEmbedMode } from "@/lib/share";
import ExcalidrawEditorLazy from "@/components/ExcalidrawEditorLazy";

type Props = { params: Promise<{ token: string }> };

export default async function EmbedPage({ params }: Props) {
  const { token } = await params;
  const link = await prisma.shareLink.findUnique({
    where: { token },
    include: { scene: true },
  });

  if (!link || !isEmbedMode(link.mode)) notFound();
  if (link.expiresAt && link.expiresAt < new Date()) notFound();

  const editable = canEditWithShareMode(link.mode);
  const data = parseSceneData(link.scene.data);

  return (
    <div className="embed-page">
      <ExcalidrawEditorLazy
        shareToken={token}
        initialTitle={link.scene.title}
        initialData={data as never}
        saveUrl={`/api/share/${token}`}
        viewMode={!editable}
        zenMode={!editable}
        showUI={editable}
        canEditTitle={false}
      />
    </div>
  );
}
