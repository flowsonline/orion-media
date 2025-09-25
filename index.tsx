// pages/index.tsx
import React, { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

const TONES = [
  { id: "Cinematic" },
  { id: "Playful" },
  { id: "Bold" },
  { id: "Minimal" },
] as const;

const FORMATS = [
  "Reel (9:16)",
  "Story (9:16)",
  "Square (1:1)",
  "Wide (16:9)",
] as const;
type FormatId = typeof FORMATS[number];

type Status =
  | { status: "starting"; url?: string | null; error?: string }
  | { status: "processing"; url?: string | null; error?: string }
  | { status: "succeeded"; url: string; error?: string }
  | { status: "failed"; url?: string | null; error: string };

export default function Home() {
  const [step, setStep] = useState(1);

  // inputs
  const [postDesc, setPostDesc] = useState("");
  const [tone, setTone] = useState<typeof TONES[number]["id"]>("Cinematic");
  const [format, setFormat] = useState<FormatId>("Reel (9:16)");

  // copy (local draft)
  const [script, setScript] = useState("");
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("");

  // render polling
  const [jobId, setJobId] = useState<string | null>(null);
  const [render, setRender] = useState<Status | null>(null);
  const ivRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // simple local generator for copy (no API)
  function draftCopy() {
    const base = `${tone.toLowerCase()} ${format.includes("1:1") ? "image" : "video"} for your brand.`;
    const s =
      `Hook (0–2s): ${postDesc || "Your brand"}\n` +
      `Body (3–10s): ${postDesc}\n` +
      `CTA (last 2s): Tap to learn more!`;
    setScript(s);
    setCaption(`Headline: ${postDesc}\nSub: ${tone} with our brand\nCTA: Tap to learn more!`);
    setHashtags("#socialmedia #marketing #ad");
    setStep(8);
  }

  // Start render
  async function startRender() {
    if (!postDesc.trim()) return;
    setRender({ status: "starting" });
    try {
      const r = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: postDesc, format, tone }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || "Render start failed");
      setJobId(j.jobId);
      setStep(9);
    } catch (e: any) {
      setRender({ status: "failed", error: e?.message || "Failed" });
    }
  }

  // Poll status
  useEffect(() => {
    if (!jobId) return;
    if (ivRef.current) clearInterval(ivRef.current);
    ivRef.current = setInterval(async () => {
      try {
        const r = await fetch(`/api/status?jobId=${jobId}`);
        const j: Status = await r.json();
        setRender(j);
        if (j.status === "succeeded" || j.status === "failed") {
          if (ivRef.current) clearInterval(ivRef.current);
        }
      } catch (e) {
        // keep polling
      }
    }, 900);
    return () => {
      if (ivRef.current) clearInterval(ivRef.current);
    };
  }, [jobId]);

  // Phone orientation from format
  const orientation = useMemo<"vertical"|"horizontal"|"square">(() => {
    if (format.includes("Wide")) return "horizontal";
    if (format.includes("Square")) return "square";
    return "vertical";
  }, [format]);

  return (
    <div style={S.page}>
      <div style={S.center}>
        <div style={S.monitor}>
          <h1 style={{ margin: "0 0 6px 0" }}>Hi, I’m <span style={{ color:"#7aa2ff" }}>Orion</span> — Your Social Media Manager Assistant.</h1>
          <p style={{ opacity: 0.8, marginTop: 0 }}>Tell me what you’re posting today and I’ll mock up your ad.</p>

          {/* Steps */}
          {step === 1 && (
            <Card>
              <p style={S.sub}>I’ll design your ad from a short description.</p>
              <textarea
                style={S.textarea}
                rows={4}
                value={postDesc}
                onChange={(e)=>setPostDesc(e.target.value)}
                placeholder="e.g., 15s ad for a new coffee shop, energetic tone."
              />
              <div style={S.footerRow}>
                <button style={S.linkBtn} onClick={()=> postDesc ? setStep(2) : null}>Continue</button>
              </div>
            </Card>
          )}

          {step === 2 && (
            <Card>
              <p style={S.sub}>Tone & Format</p>
              <div style={S.row}>
                <select value={tone} onChange={(e)=>setTone(e.target.value as any)} style={S.input}>
                  {TONES.map(t => <option key={t.id} value={t.id}>{t.id}</option>)}
                </select>
                <select value={format} onChange={(e)=>setFormat(e.target.value as any)} style={S.input}>
                  {FORMATS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div style={S.footerRow}>
                <button style={S.linkBtn} onClick={()=>setStep(1)}>Back</button>
                <button style={S.primary} onClick={()=>setStep(8)}>Continue</button>
              </div>
            </Card>
          )}

          {step === 8 && (
            <Card>
              <p style={S.sub}>Copy (you can edit)</p>
              <label style={S.label}>Script</label>
              <textarea style={S.textarea} rows={4} value={script} onChange={(e)=>setScript(e.target.value)} />
              <label style={S.label}>Caption</label>
              <textarea style={S.textarea} rows={2} value={caption} onChange={(e)=>setCaption(e.target.value)} />
              <label style={S.label}>Hashtags</label>
              <textarea style={S.textarea} rows={2} value={hashtags} onChange={(e)=>setHashtags(e.target.value)} />

              <div style={S.footerRow}>
                <button style={S.linkBtn} onClick={draftCopy}>Generate Copy (AI)</button>
                <button style={S.primary} onClick={startRender} disabled={render?.status==="starting" || render?.status==="processing"}>
                  {render?.status==="starting" || render?.status==="processing" ? "Starting…" : "Generate (Video)"}
                </button>
              </div>
            </Card>
          )}

          {step === 9 && (
            <Card>
              <p style={S.sub}>Preview</p>
              <div style={{ marginTop: 10 }}>
                <PhoneShell orientation={orientation}>
                  {render?.status === "succeeded" ? (
                    <video src={render.url!} style={S.video} controls autoPlay loop />
                  ) : (
                    <div style={{ opacity: 0.8, fontSize: 13 }}>
                      {render?.status ?? "starting"}{render?.error ? ` — ${render.error}` : ""}
                    </div>
                  )}
                </PhoneShell>
              </div>
              <div style={S.footerRow}>
                <a href={render?.status==="succeeded" ? render.url! : "#"} target="_blank" rel="noreferrer" style={{ ...S.primary, textDecoration: "none", display:"inline-block", pointerEvents: render?.status==="succeeded" ? "auto" : "none", opacity: render?.status==="succeeded" ? 1 : 0.6 }}>
                  {render?.status==="succeeded" ? "Open in new tab" : "Rendering…"}
                </a>
              </div>
            </Card>
          )}

          {/* Chat bar quick entry */}
          <div style={S.chat}>
            <input
              style={S.chatInput}
              value={postDesc}
              onChange={(e)=>setPostDesc(e.target.value)}
              placeholder="Type here… then click Generate"
              onKeyDown={(e)=> { if (e.key==="Enter") setStep(2); }}
            />
            <button style={S.primary} onClick={()=>postDesc ? setStep(2) : null}>Generate</button>
          </div>

          <footer style={S.footer}>© Orion Studio — MVP</footer>
        </div>
      </div>
    </div>
  );
}

function PhoneShell({
  orientation,
  children,
}: {
  children: React.ReactNode;
  orientation: "vertical" | "horizontal" | "square";
}) {
  const dims =
    orientation === "horizontal"
      ? { width: 520, height: 300 }
      : orientation === "square"
      ? { width: 340, height: 340 }
      : { width: 300, height: 520 };
  return (
    <div style={S.phone}>
      <div style={{ width: dims.width, height: dims.height, overflow: "hidden", borderRadius: 14, background: "#000", border: "1px solid rgba(255,255,255,0.12)", display:"grid", placeItems:"center" }}>
        {children}
      </div>
    </div>
  );
}

const S: Record<string, CSSProperties> = {
  page: {
    minHeight: "100svh",
    background: "radial-gradient(60% 60% at 50% 20%, #0b1220 0%, #05080f 60%, #04060b 100%)",
    color: "#e8eefc",
  },
  center: { display: "grid", placeItems: "center", padding: "40px 16px" },
  monitor: { width: "100%", maxWidth: 980, position: "relative" },
  sub: { margin: "0 12px 0", fontSize: 15, lineHeight: 1.5 },
  label: { display: "block", margin: "8px 0 6px", opacity: 0.9 },
  row: { display: "flex", alignItems: "center", gap: 12, marginTop: 8 },
  rowWrap: { display: "flex", flexWrap: "wrap", gap: 10, margin: "8px 0 6px" },
  footerRow: { display: "flex", justifyContent: "space-between", gap: 10, marginTop: 12 },
  primary: {
    background: "linear-gradient(135deg, #7aa2ff 0%, #6ba3ff 100%)",
    color: "#030611",
    border: "none",
    borderRadius: 12,
    padding: "10px 16px",
    fontWeight: 700,
    cursor: "pointer",
  },
  linkBtn: { background: "transparent", color: "#a6bafc", border: "none", cursor: "pointer", padding: "8px 6px" },
  input: { width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, padding: "10px 12px", color: "#e8eefc" },
  textarea: { width: "100%", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10, padding: 10, color: "#e8eefc" },
  chat: { display: "flex", gap: 10, marginTop: 16 },
  chatInput: { flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "12px 14px", color: "#e8eefc" },
  phone: { borderRadius: 22, padding: 16, background: "linear-gradient(160deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))", border: "1px solid rgba(255,255,255,0.12)", display: "grid", placeItems: "center" },
  video: { width: "100%", height: "100%", objectFit: "cover" },
  footer: { marginTop: 16, opacity: 0.7, fontSize: 12 },
};

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: "rgba(0,0,0,0.25)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 14,
        padding: 14,
        marginBottom: 12,
      }}
    >
      {children}
    </div>
  );
}
