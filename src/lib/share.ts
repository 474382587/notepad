import { nanoid } from "nanoid";

export const SHARE_MODES = ["edit", "view", "embed", "embed-edit"] as const;
export type ShareMode = (typeof SHARE_MODES)[number];

export function isShareMode(value: string): value is ShareMode {
  return (SHARE_MODES as readonly string[]).includes(value);
}

/** Modes that can save via /api/share/:token without login */
export function canEditWithShareMode(mode: string): boolean {
  return mode === "edit" || mode === "embed-edit";
}

export function isEmbedMode(mode: string): boolean {
  return mode === "embed" || mode === "embed-edit";
}

export function appBaseUrl(base?: string) {
  const fromEnv =
    base ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.RAILWAY_PUBLIC_DOMAIN
      ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
      : "");
  return fromEnv.replace(/\/$/, "");
}

export function shareLinkUrl(token: string, mode: string, base?: string) {
  const root = appBaseUrl(base);
  if (isEmbedMode(mode)) return `${root}/embed/${token}`;
  return `${root}/s/${token}`;
}

export function newShareToken() {
  return nanoid(21);
}

export function mapShareLink(link: {
  id: string;
  token: string;
  mode: string;
  createdAt: Date;
  expiresAt: Date | null;
}) {
  return {
    id: link.id,
    token: link.token,
    mode: link.mode,
    url: shareLinkUrl(link.token, link.mode),
    createdAt: link.createdAt,
    expiresAt: link.expiresAt,
  };
}
