"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Scene = {
  id: string;
  title: string;
  folderId: string | null;
  updatedAt: string;
};

type Folder = {
  id: string;
  name: string;
  sceneCount: number;
};

type Props = {
  user: { name: string; email: string; role: string };
  initialScenes: Scene[];
  initialFolders: Folder[];
};

type Modal =
  | { type: "folder-create" }
  | { type: "api-key" }
  | { type: "delete-scene"; sceneId: string; title: string }
  | { type: "delete-folder"; folderId: string; name: string }
  | null;

export default function DashboardClient({
  user,
  initialScenes,
  initialFolders,
}: Props) {
  const router = useRouter();
  const [scenes, setScenes] = useState(initialScenes);
  const [folders, setFolders] = useState(initialFolders);
  const [activeFolder, setActiveFolder] = useState<string | "all" | "none">("all");
  const [busy, setBusy] = useState(false);
  const [shareSceneId, setShareSceneId] = useState<string | null>(null);
  const [shareLinks, setShareLinks] = useState<
    { id: string; mode: string; url: string }[]
  >([]);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [inputValue, setInputValue] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    if (activeFolder === "all") return scenes;
    if (activeFolder === "none") return scenes.filter((s) => !s.folderId);
    return scenes.filter((s) => s.folderId === activeFolder);
  }, [scenes, activeFolder]);

  const activeFolderMeta =
    typeof activeFolder === "string" && activeFolder !== "all" && activeFolder !== "none"
      ? folders.find((f) => f.id === activeFolder)
      : null;

  function openModal(next: Modal, defaultInput = "") {
    setFormError("");
    setInputValue(defaultInput);
    setModal(next);
  }

  function closeModal() {
    setModal(null);
    setFormError("");
    setInputValue("");
    setSubmitting(false);
  }

  async function createScene() {
    setBusy(true);
    try {
      const res = await fetch("/api/scenes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Untitled",
          folderId:
            activeFolder !== "all" && activeFolder !== "none" ? activeFolder : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/board/${data.scene.id}`);
    } finally {
      setBusy(false);
    }
  }

  async function submitFolderCreate(e: FormEvent) {
    e.preventDefault();
    const name = inputValue.trim();
    if (!name) {
      setFormError("Folder name is required");
      return;
    }
    setSubmitting(true);
    setFormError("");
    try {
      const res = await fetch("/api/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setFolders((f) => [...f, { ...data.folder, sceneCount: 0 }]);
      closeModal();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed");
      setSubmitting(false);
    }
  }

  async function submitApiKey(e: FormEvent) {
    e.preventDefault();
    const name = inputValue.trim() || "my-app";
    setSubmitting(true);
    setFormError("");
    try {
      const res = await fetch("/api/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      closeModal();
      setNewKey(data.key.secret);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed");
      setSubmitting(false);
    }
  }

  async function confirmDeleteScene() {
    if (modal?.type !== "delete-scene") return;
    setSubmitting(true);
    const id = modal.sceneId;
    const res = await fetch(`/api/scenes/${id}`, { method: "DELETE" });
    if (res.ok) {
      setScenes((s) => s.filter((x) => x.id !== id));
      closeModal();
    } else {
      setFormError("Failed to delete board");
      setSubmitting(false);
    }
  }

  async function confirmDeleteFolder() {
    if (modal?.type !== "delete-folder") return;
    setSubmitting(true);
    const id = modal.folderId;
    const res = await fetch(`/api/folders/${id}`, { method: "DELETE" });
    if (res.ok) {
      setFolders((f) => f.filter((x) => x.id !== id));
      setScenes((s) =>
        s.map((scene) =>
          scene.folderId === id ? { ...scene, folderId: null } : scene,
        ),
      );
      if (activeFolder === id) setActiveFolder("all");
      closeModal();
    } else {
      setFormError("Failed to delete folder");
      setSubmitting(false);
    }
  }

  async function openShare(id: string) {
    setShareSceneId(id);
    const res = await fetch(`/api/scenes/${id}/share`);
    const data = await res.json();
    setShareLinks(data.links || []);
  }

  async function createShare(mode: "edit" | "view" | "embed" | "embed-edit") {
    if (!shareSceneId) return;
    const res = await fetch(`/api/scenes/${shareSceneId}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    const data = await res.json();
    if (res.ok) setShareLinks((l) => [data.link, ...l]);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="dash">
      <aside className="dash-side">
        <div className="brand">
          <span className="brand-mark">N</span>
          <div>
            <strong>Notepad</strong>
            <small>Self-hosted boards</small>
          </div>
        </div>

        <nav className="folder-nav">
          <button
            className={activeFolder === "all" ? "active" : ""}
            onClick={() => setActiveFolder("all")}
          >
            All boards
          </button>
          <button
            className={activeFolder === "none" ? "active" : ""}
            onClick={() => setActiveFolder("none")}
          >
            Unfiled
          </button>
          {folders.map((f) => (
            <div
              key={f.id}
              className={`folder-row ${activeFolder === f.id ? "active" : ""}`}
            >
              <button
                className="folder-select"
                onClick={() => setActiveFolder(f.id)}
              >
                {f.name}
                <span>{f.sceneCount}</span>
              </button>
              <button
                className="folder-delete"
                title="Delete folder"
                aria-label={`Delete folder ${f.name}`}
                onClick={() =>
                  openModal({
                    type: "delete-folder",
                    folderId: f.id,
                    name: f.name,
                  })
                }
              >
                ×
              </button>
            </div>
          ))}
        </nav>

        <button
          className="btn-ghost"
          onClick={() => openModal({ type: "folder-create" })}
        >
          + New folder
        </button>

        <div className="side-foot">
          <button
            className="btn-ghost"
            onClick={() => openModal({ type: "api-key" }, "my-app")}
          >
            Create API key
          </button>
          <div className="user-chip">
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </div>
          <button className="btn-ghost" onClick={() => void logout()}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="dash-main">
        <header className="dash-header">
          <div>
            <h1>
              {activeFolderMeta
                ? activeFolderMeta.name
                : activeFolder === "none"
                  ? "Unfiled"
                  : "Boards"}
            </h1>
            <p>Cloud-synced Excalidraw for your team</p>
          </div>
          <div className="dash-header-actions">
            {activeFolderMeta && (
              <button
                className="btn-ghost danger-text"
                onClick={() =>
                  openModal({
                    type: "delete-folder",
                    folderId: activeFolderMeta.id,
                    name: activeFolderMeta.name,
                  })
                }
              >
                Delete folder
              </button>
            )}
            <button
              className="btn-primary"
              disabled={busy}
              onClick={() => void createScene()}
            >
              {busy ? "Creating…" : "New board"}
            </button>
          </div>
        </header>

        {filtered.length === 0 ? (
          <div className="empty">
            <h2>No boards yet</h2>
            <p>Create a board to start sketching diagrams.</p>
            <button className="btn-primary" onClick={() => void createScene()}>
              New board
            </button>
          </div>
        ) : (
          <div className="scene-grid">
            {filtered.map((scene) => (
              <article key={scene.id} className="scene-card">
                <a href={`/board/${scene.id}`} className="scene-thumb">
                  <div className="thumb-art" />
                </a>
                <div className="scene-body">
                  <a href={`/board/${scene.id}`}>
                    <h3>{scene.title}</h3>
                  </a>
                  <time>{new Date(scene.updatedAt).toLocaleString()}</time>
                  <div className="scene-actions">
                    <button onClick={() => void openShare(scene.id)}>Share</button>
                    <button
                      className="danger"
                      onClick={() =>
                        openModal({
                          type: "delete-scene",
                          sceneId: scene.id,
                          title: scene.title,
                        })
                      }
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {shareSceneId && (
        <div className="modal-backdrop" onClick={() => setShareSceneId(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Share board</h2>
            <p>
              Guest links need no Notepad login. Embed edit works inside other
              products via iframe.
            </p>
            <div className="share-actions">
              <button onClick={() => void createShare("embed-edit")}>
                Embed edit
              </button>
              <button onClick={() => void createShare("embed")}>Embed view</button>
              <button onClick={() => void createShare("edit")}>Edit link</button>
              <button onClick={() => void createShare("view")}>View link</button>
            </div>
            <ul className="share-list">
              {shareLinks.map((l) => (
                <li key={l.id}>
                  <span className="pill">{l.mode}</span>
                  <code>{l.url}</code>
                  <button
                    onClick={() => {
                      void navigator.clipboard.writeText(l.url);
                    }}
                  >
                    Copy
                  </button>
                </li>
              ))}
            </ul>
            <button className="btn-ghost" onClick={() => setShareSceneId(null)}>
              Close
            </button>
          </div>
        </div>
      )}

      {newKey && (
        <div className="modal-backdrop" onClick={() => setNewKey(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>API key created</h2>
            <p>Copy it now — it won&apos;t be shown again.</p>
            <code className="key-box">{newKey}</code>
            <button
              className="btn-primary"
              onClick={() => {
                void navigator.clipboard.writeText(newKey);
                setNewKey(null);
              }}
            >
              Copy & close
            </button>
          </div>
        </div>
      )}

      {modal?.type === "folder-create" && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>New folder</h2>
            <p>Organize boards into a folder.</p>
            <form className="modal-form" onSubmit={(e) => void submitFolderCreate(e)}>
              <label>
                Name
                <input
                  autoFocus
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="e.g. Architecture"
                />
              </label>
              {formError && <p className="form-error">{formError}</p>}
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? "Creating…" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal?.type === "api-key" && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Create API key</h2>
            <p>For integrating Notepad into another product.</p>
            <form className="modal-form" onSubmit={(e) => void submitApiKey(e)}>
              <label>
                Name
                <input
                  autoFocus
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="my-app"
                />
              </label>
              {formError && <p className="form-error">{formError}</p>}
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? "Creating…" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal?.type === "delete-scene" && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Delete board?</h2>
            <p>
              <strong>{modal.title}</strong> will be permanently deleted.
            </p>
            {formError && <p className="form-error">{formError}</p>}
            <div className="modal-actions">
              <button type="button" className="btn-ghost" onClick={closeModal}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger"
                disabled={submitting}
                onClick={() => void confirmDeleteScene()}
              >
                {submitting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {modal?.type === "delete-folder" && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Delete folder?</h2>
            <p>
              Folder <strong>{modal.name}</strong> will be removed. Boards inside
              stay and move to Unfiled.
            </p>
            {formError && <p className="form-error">{formError}</p>}
            <div className="modal-actions">
              <button type="button" className="btn-ghost" onClick={closeModal}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger"
                disabled={submitting}
                onClick={() => void confirmDeleteFolder()}
              >
                {submitting ? "Deleting…" : "Delete folder"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
