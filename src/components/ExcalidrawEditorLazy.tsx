"use client";

import dynamic from "next/dynamic";

const ExcalidrawEditor = dynamic(() => import("./ExcalidrawEditor"), {
  ssr: false,
  loading: () => (
    <div className="editor-loading">
      <div className="spinner" />
      <p>Loading canvas…</p>
    </div>
  ),
});

export default ExcalidrawEditor;
