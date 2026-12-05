"use client";

import { useState } from "react";
import { Film, Sparkles, Clapperboard, ImagePlus, History, Settings2, WandSparkles, Download, CircleHelp, Play, LoaderCircle } from "lucide-react";

type Job = { id: string; prompt: string; status: string; videoUrl?: string; modelId?: string };

export default function Home() {
  const [mode, setMode] = useState<"text" | "image">("text");
  const [prompt, setPrompt] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [duration, setDuration] = useState("5");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [job, setJob] = useState<Job | null>(null);
  const [history, setHistory] = useState<Job[]>([]);

  async function generate() {
    setError("");
    if (prompt.trim().length < 3) { setError("Please write a prompt with at least 3 characters."); return; }
    if (mode === "image" && !imageUrl.trim()) { setError("Add a publicly accessible image URL first."); return; }
    setBusy(true);
    setJob(null);
    try {
      const response = await fetch("/api/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, prompt, imageUrl: mode === "image" ? imageUrl : undefined, aspectRatio, duration })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not start generation.");
      const current: Job = { id: data.requestId, prompt, status: "IN_QUEUE", modelId: data.modelId };
      setJob(current);
      setHistory(old => [current, ...old]);
      for (let attempt = 0; attempt < 90; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 4000));
        const statusResponse = await fetch(`/api/generations/${encodeURIComponent(current.id)}?modelId=${encodeURIComponent(current.modelId!)}`);
        const statusData = await statusResponse.json();
        if (!statusResponse.ok) throw new Error(statusData.error || "Could not check generation status.");
        if (statusData.status === "COMPLETED") {
          const completed = { ...current, status: "COMPLETED", videoUrl: statusData.videoUrl || undefined };
          setJob(completed);
          setHistory(old => old.map(item => item.id === current.id ? completed : item));
          setBusy(false);
          return;
        }
        if (statusData.status === "FAILED") throw new Error("Generation failed. Please try again.");
        const updated = { ...current, status: statusData.status || "IN_PROGRESS" };
        setJob(updated);
        setHistory(old => old.map(item => item.id === current.id ? updated : item));
      }
      throw new Error("This generation is taking longer than expected. Check back later.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setJob(old => old ? { ...old, status: "ERROR" } : old);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><Film size={19} /></span> seedance<span style={{color:"#a99cff"}}>studio</span></div>
        <div className="nav-label">WORKSPACE</div>
        <div className="nav-item active"><Clapperboard size={16}/> Create video</div>
        <div className="nav-item"><History size={16}/> Generation history</div>
        <div className="nav-item"><Settings2 size={16}/> Settings</div>
        <div className="side-bottom">
          <div style={{display:"flex",gap:8,alignItems:"center",fontSize:12,fontWeight:700,marginBottom:8}}><Sparkles size={15} color="#aa9cff"/> Seedance 2.5</div>
          <div style={{fontSize:11,color:"#8490a8",lineHeight:1.6}}>Create cinematic clips from a text prompt or a starting image.</div>
        </div>
      </aside>

      <main className="main">
        <div className="topbar">
          <div style={{display:"flex",alignItems:"center",gap:9,color:"#8d97ae",fontSize:12}}><span style={{color:"#c7bdff"}}>Studio</span><span>/</span><span>Create</span></div>
          <div className="status-pill"><span className="dot"/> API setup required</div>
        </div>

        <div style={{marginBottom:28}}>
          <div className="eyebrow">AI VIDEO WORKSPACE</div>
          <h1>Bring your ideas<br/>into motion.</h1>
          <p className="subtitle">Create cinematic AI videos with Seedance 2.5. Describe a scene, set your style, and generate.</p>
        </div>

        <div className="workspace">
          <section className="panel">
            <h2 className="panel-title">Create a video</h2>
            <p className="panel-sub">Configure your generation below</p>

            <div className="mode-tabs">
              <button className={`mode-tab ${mode === "text" ? "selected" : ""}`} onClick={() => setMode("text")}><WandSparkles size={14} style={{display:"inline",verticalAlign:"middle",marginRight:7}}/>Text to video</button>
              <button className={`mode-tab ${mode === "image" ? "selected" : ""}`} onClick={() => setMode("image")}><ImagePlus size={14} style={{display:"inline",verticalAlign:"middle",marginRight:7}}/>Image to video</button>
            </div>

            <label className="field-label" htmlFor="prompt">Describe your video</label>
            <textarea id="prompt" value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="A cinematic aerial shot over a futuristic city at golden hour, flying cars weaving between glass skyscrapers..." maxLength={2500}/>
            <div className="field-hint">{prompt.length}/2500 characters · Be descriptive for better results</div>

            {mode === "image" && <><label className="field-label" htmlFor="imageUrl">Starting image URL</label><input id="imageUrl" value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="https://example.com/your-image.jpg" type="url"/><div className="field-hint">Use a publicly accessible image URL (JPG, PNG or WebP).</div></>}

            <div className="two-fields">
              <div><label className="field-label" htmlFor="ratio">Aspect ratio</label><select id="ratio" value={aspectRatio} onChange={e => setAspectRatio(e.target.value)}><option value="16:9">Landscape · 16:9</option><option value="9:16">Portrait · 9:16</option><option value="1:1">Square · 1:1</option></select></div>
              <div><label className="field-label" htmlFor="duration">Duration</label><select id="duration" value={duration} onChange={e => setDuration(e.target.value)}><option value="4">4 seconds</option><option value="5">5 seconds</option><option value="6">6 seconds</option><option value="8">8 seconds</option><option value="10">10 seconds</option><option value="15">15 seconds</option><option value="20">20 seconds</option><option value="30">30 seconds</option><option value="auto">Auto</option></select></div>
            </div>

            <button className="generate" onClick={generate} disabled={busy}>{busy ? <><LoaderCircle size={15} className="spin" style={{display:"inline",verticalAlign:"middle",marginRight:8}}/>Generating…</> : <><Sparkles size={15} style={{display:"inline",verticalAlign:"middle",marginRight:8}}/>Generate video</>}</button>
            {error && <div className="error">{error}</div>}
            <div className="notice"><strong>Setup note:</strong> Real generation requires your fal.ai API key to be added as the server secret <code>FAL_KEY</code>. The key is never requested in this browser or exposed to visitors.</div>
          </section>

          <section className="panel">
            <h2 className="panel-title">Preview</h2>
            <p className="panel-sub">Your generated video will appear here</p>
            <div className="preview">
              {job?.videoUrl ? <><video src={job.videoUrl} controls playsInline/><a href={job.videoUrl} download className="generate" style={{display:"inline-block",textDecoration:"none",marginTop:14}}><Download size={14} style={{display:"inline",verticalAlign:"middle",marginRight:7}}/>Download video</a></> : job ? <><div className="preview-icon"><LoaderCircle size={25} className={busy ? "spin" : ""}/></div><h3>{job.status.replaceAll("_"," ")}</h3><p>Your request has been sent to Seedance. This panel will update when the result is ready.</p></> : <><div className="preview-icon"><Play size={23}/></div><h3>Your canvas is ready</h3><p>Once you generate a video, the playable preview and download link will show up here.</p></>}
            </div>
            <div className="history">
              <div style={{display:"flex",alignItems:"center",gap:8,margin:"20px 0 10px",fontSize:13,fontWeight:700}}><History size={15} color="#a99cff"/> Recent generations</div>
              {history.length === 0 ? <div className="history-row"><span>No generations yet</span><small>—</small></div> : history.slice(0,4).map(item => <div className="history-row" key={item.id}><div><strong>{item.prompt.slice(0,38)}{item.prompt.length > 38 ? "…" : ""}</strong><small>{item.id.slice(0,12)}</small></div><small>{item.status.replaceAll("_"," ")}</small></div>)}
            </div>
          </section>
        </div>
        <div style={{display:"flex",justifyContent:"center",gap:7,alignItems:"center",color:"#68738a",fontSize:10,marginTop:25}}><CircleHelp size={13}/> Seedance Studio · Powered by fal.ai · API key stays server-side</div>
      </main>
      <style jsx global>{`.spin{animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}