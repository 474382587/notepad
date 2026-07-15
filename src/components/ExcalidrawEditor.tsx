"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Excalidraw } from "@excalidraw/excalidraw";
import type {
  ExcalidrawImperativeAPI,
  AppState,
  BinaryFiles,
} from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import "@excalidraw/excalidraw/index.css";
import { io, Socket } from "socket.io-client";

type SceneData = {
  elements?: readonly ExcalidrawElement[];
  appState?: Partial<AppState>;
  files?: BinaryFiles;
};

type Props = {
  sceneId?: string;
  shareToken?: string;
  initialData: SceneData;
  initialTitle: string;
  viewMode?: boolean;
  zenMode?: boolean;
  showUI?: boolean;
  onTitleChange?: (title: string) => void;
  saveUrl: string;
  canEditTitle?: boolean;
};

export default function ExcalidrawEditor({
  sceneId,
  shareToken,
  initialData,
  initialTitle,
  viewMode = false,
  zenMode = false,
  showUI = true,
  saveUrl,
  canEditTitle = true,
}: Props) {
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const applyingRemote = useRef(false);
  const [title, setTitle] = useState(initialTitle);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [peers, setPeers] = useState(0);

  const persist = useCallback(
    async (payload: { data?: SceneData; title?: string }) => {
      setSaveState("saving");
      try {
        const res = await fetch(saveUrl, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("save failed");
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    },
    [saveUrl],
  );

  const scheduleSave = useCallback(
    (data: SceneData) => {
      if (viewMode) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        void persist({ data });
      }, 800);
    },
    [persist, viewMode],
  );

  useEffect(() => {
    const room = sceneId || shareToken;
    if (!room || viewMode) return;

    const url =
      process.env.NEXT_PUBLIC_COLLAB_URL ||
      (typeof window !== "undefined" ? window.location.origin : "");
    const socket = io(url, {
      path: "/socket.io",
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.emit("join", { room });
    socket.on("peers", (n: number) => setPeers(n));
    socket.on("scene-update", (payload: SceneData) => {
      const api = apiRef.current;
      if (!api) return;
      applyingRemote.current = true;
      api.updateScene({
        elements: (payload.elements as ExcalidrawElement[]) || [],
        appState: {
          ...api.getAppState(),
          ...(payload.appState || {}),
          collaborators: api.getAppState().collaborators,
        },
      });
      if (payload.files) {
        api.addFiles(Object.values(payload.files));
      }
      queueMicrotask(() => {
        applyingRemote.current = false;
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [sceneId, shareToken, viewMode]);

  const onChange = useCallback(
    (
      elements: readonly ExcalidrawElement[],
      appState: AppState,
      files: BinaryFiles,
    ) => {
      if (applyingRemote.current || viewMode) return;

      const data: SceneData = {
        elements: [...elements],
        appState: {
          viewBackgroundColor: appState.viewBackgroundColor,
          currentItemFontFamily: appState.currentItemFontFamily,
          gridSize: appState.gridSize,
        },
        files,
      };

      scheduleSave(data);

      const socket = socketRef.current;
      if (socket?.connected) {
        socket.emit("scene-update", {
          room: sceneId || shareToken,
          data,
        });
      }
    },
    [scheduleSave, sceneId, shareToken, viewMode],
  );

  const commitTitle = async () => {
    if (!canEditTitle || viewMode) return;
    const next = title.trim() || "Untitled";
    setTitle(next);
    await persist({ title: next });
  };

  const isGuest = Boolean(shareToken) && !sceneId;

  return (
    <div className="editor-shell">
      {showUI && (
        <header className="editor-bar">
          {!isGuest && (
            <a href="/dashboard" className="editor-back">
              ← Boards
            </a>
          )}
          {canEditTitle && !viewMode ? (
            <input
              className="editor-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => void commitTitle()}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              }}
            />
          ) : (
            <span className="editor-title-static">{title}</span>
          )}
          <div className="editor-meta">
            {peers > 1 && <span className="pill">{peers} online</span>}
            <span className={`pill save-${saveState}`}>
              {saveState === "saving"
                ? "Saving…"
                : saveState === "error"
                  ? "Save failed"
                  : "Saved"}
            </span>
            {viewMode && <span className="pill">View only</span>}
            {isGuest && !viewMode && <span className="pill">Guest edit</span>}
          </div>
        </header>
      )}
      <div className="editor-canvas">
        <Excalidraw
          excalidrawAPI={(api) => {
            apiRef.current = api;
          }}
          initialData={{
            elements: initialData.elements || [],
            appState: {
              ...(initialData.appState || {}),
              viewModeEnabled: viewMode,
              zenModeEnabled: zenMode,
            },
            files: initialData.files || {},
            scrollToContent: true,
          }}
          onChange={onChange}
          viewModeEnabled={viewMode}
          zenModeEnabled={zenMode}
          UIOptions={{
            canvasActions: {
              loadScene: !viewMode,
              export: { saveFileToDisk: true },
            },
          }}
        />
      </div>
    </div>
  );
}
