"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

const command = "npm install @clipin/convex-teams";

export function Install() {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    setTimeout(() => setStatus("idle"), 2000);
  }
  return (
    <div className="install">
      <code>{command}</code>
      <button type="button" onClick={copy} aria-label="Copy install command">
        {status === "copied" ? <Check size={17} /> : <Copy size={17} />}
      </button>
      <span className="sr-only" role="status">
        {status === "copied" && "Copied"}
        {status === "failed" && "Copy failed. Select the command instead."}
      </span>
    </div>
  );
}
