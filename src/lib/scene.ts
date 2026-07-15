export type ScenePayload = {
  elements?: unknown[];
  appState?: Record<string, unknown>;
  files?: Record<string, unknown>;
};

export function parseSceneData(raw: string): ScenePayload {
  try {
    const parsed = JSON.parse(raw || "{}") as ScenePayload;
    return {
      elements: Array.isArray(parsed.elements) ? parsed.elements : [],
      appState: parsed.appState && typeof parsed.appState === "object" ? parsed.appState : {},
      files: parsed.files && typeof parsed.files === "object" ? parsed.files : {},
    };
  } catch {
    return { elements: [], appState: {}, files: {} };
  }
}

export function serializeSceneData(data: ScenePayload): string {
  return JSON.stringify({
    elements: data.elements ?? [],
    appState: data.appState ?? {},
    files: data.files ?? {},
  });
}

export function emptySceneData(): string {
  return serializeSceneData({ elements: [], appState: {}, files: {} });
}
