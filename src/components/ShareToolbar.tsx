"use client";

import { useState } from "react";

export default function ShareToolbar({ sceneId }: { sceneId: string }) {
  const [open, setOpen] = useState(false);
  const [links, setLinks] = useState<{ id: string; mode: string; url: string }[]>([]);
  const [msg, setMsg] = useState("");

  async function load() {
    setOpen(true);
    const res = await fetch(`/api/scenes/${sceneId}/share`);
    const data = await res.json();
    setLinks(data.links || []);
  }

  async function create(mode: "edit" | "view" | "embed" | "embed-edit") {
    const res = await fetch(`/api/scenes/${sceneId}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    const data = await res.json();
    if (res.ok) {
      setLinks((l) => [data.link, ...l]);
      await navigator.clipboard.writeText(data.link.url);
      setMsg(`Copied ${mode} link`);
    }
  }

  return (
    <>
      <button className="share-fab" onClick={() => void load()} type="button">
        Share
      </button>
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Share</h2>
            <p>
              Guest links need no Notepad login. Use <strong>Embed edit</strong>{" "}
              to iframe an editable board into another product.
            </p>
            <div className="share-actions">
              <button onClick={() => void create("embed-edit")}>Embed edit</button>
              <button onClick={() => void create("embed")}>Embed view</button>
              <button onClick={() => void create("edit")}>Edit link</button>
              <button onClick={() => void create("view")}>View link</button>
            </div>
            {msg && <p className="form-ok">{msg}</p>}
            <ul className="share-list">
              {links.map((l) => (
                <li key={l.id}>
                  <span className="pill">{l.mode}</span>
                  <code>{l.url}</code>
                  <button
                    onClick={() => {
                      void navigator.clipboard.writeText(l.url);
                      setMsg("Copied");
                    }}
                  >
                    Copy
                  </button>
                </li>
              ))}
            </ul>
            <button className="btn-ghost" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
