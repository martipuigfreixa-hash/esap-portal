"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { registerEvidence } from "@/app/evidence-actions";
import { createClient } from "@/lib/supabase/client";

const ACCEPT = ".pdf,.docx,.txt,.csv,.md,.json,image/png,image/jpeg,image/webp,image/gif";
const MAX = 30 * 1024 * 1024;

export function UploadBox({ itemId, fundId, investeeId, label = "Upload evidence" }: { itemId: string; fundId: string; investeeId: string; label?: string }) {
  const router = useRouter();
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  async function upload(list: FileList | File[]) {
    const files = [...list];
    if (!files.length) return;
    setErr("");
    const supabase = createClient();
    const done: { itemId: string; path: string; name: string; size: number; mime: string }[] = [];
    for (const f of files) {
      if (f.size > MAX) { setErr(`${f.name} is over 30 MB.`); continue; }
      setBusy(`Uploading ${f.name}…`);
      const safe = f.name.replace(/[^\w.\- ]+/g, "_").slice(-120);
      const path = `${fundId}/${investeeId}/${itemId}/${crypto.randomUUID()}-${safe}`;
      const { error } = await supabase.storage.from("evidence").upload(path, f, { contentType: f.type || "application/octet-stream" });
      if (error) { setErr(`${f.name}: ${error.message}`); continue; }
      done.push({ itemId, path, name: f.name, size: f.size, mime: f.type });
    }
    if (done.length) {
      setBusy("Saving…");
      const r = await registerEvidence(done);
      if (r.error) setErr(r.error);
      router.refresh();
    }
    setBusy("");
  }

  return (
    <div>
      <label
        className={`drop ${over ? "over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files); }}
      >
        {busy || `${label}: drop files or choose`}
        <input type="file" multiple accept={ACCEPT} disabled={!!busy} onChange={(e) => { upload(e.target.files ?? []); e.target.value = ""; }} />
      </label>
      {err && <p className="err" style={{ marginTop: 6 }}>{err}</p>}
    </div>
  );
}
