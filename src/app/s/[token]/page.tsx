import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { parseSceneData } from "@/lib/scene";
import { canEditWithShareMode, isEmbedMode } from "@/lib/share";
import ExcalidrawEditorLazy from "@/components/ExcalidrawEditorLazy";

type Props = { params: Promise<{ token: string }> };

export default async function SharePage({ params }: Props) {
  const { token } = await params;
  const link = await prisma.shareLink.findUnique({
    where: { token },
    include: { scene: true },
  });

  if (!link) notFound();
  if (link.expiresAt && link.expiresAt < new Date()) notFound();

  // Embed modes belong on /embed for iframe CSP headers
  if (isEmbedMode(link.mode)) {
    redirect(`/embed/${token}`);
  }

  const viewMode = !canEditWithShareMode(link.mode);
  const data = parseSceneData(link.scene.data);

  return (
    <ExcalidrawEditorLazy
      shareToken={token}
      initialTitle={link.scene.title}
      initialData={data as never}
      saveUrl={`/api/share/${token}`}
      viewMode={viewMode}
      canEditTitle={!viewMode}
    />
  );
}
