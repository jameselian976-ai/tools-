"use client";

import { useState } from "react";
import { Film, Sparkles, Clapperboard, ImagePlus, History, Settings2, WandSparkles, Download, CircleHelp, Play, LoaderCircle, ArrowUpRight, Image as ImageIcon, Video, ChevronDown } from "lucide-react";

type VideoJob = { id: string; prompt: string; status: string; videoUrl?: string; modelId?: string };
type ImageResult = { url: string; prompt: string };

export default function Home() {
  const [tool, setTool] = useState<"image" | "video">("image");
  const [mode, setMode] = useState<"text" | "image">("text");
  const [prompt, setPrompt] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [duration, setDuration] = useState("5");
  const [imageSize, setImageSize] = useState("landscape_4_3");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [videoJob, setVideoJob] = useState<VideoJob | null>(null);
  const [imageResult, setImageResult] = useState<ImageResult | null>(null);
  const [history, setHistory] = useState<VideoJob[]>([]);

  async function generateImage() {
    setError("");
    if (prompt.trim().length < 3) { setError("Write a more detailed prompt first."); return; }
    setBusy(true); setImageResult(null);
    try {
      const response = await fetch("/api/images", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt, imageSize }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Image generation could not start.");
      setImageResult({ url: data.imageUrl, prompt });
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(false); }
  }

  async function generateVideo() {
    setError("");
    if (prompt.trim().length < 3) { setError("Write a more detailed prompt first."); return; }
    if (mode === "image" && !imageUrl.trim()) { setError("Add a publicly accessible starting image URL."); return; }
    setBusy(true); setVideoJob(null);
    try {
      const response = await fetch("/api/generations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode, prompt, imageUrl: mode === "image" ? imageUrl : undefined, aspectRatio, duration }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not start generation.");
      const current: VideoJob = { id: data.requestId, prompt, status: "IN_QUEUE", modelId: data.modelId };
      setVideoJob(current); setHistory(old => [current, ...old]);
      for (let attempt = 0; attempt < 90; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 4000));
        const statusResponse = await fetch(`/api/generations/${encodeURIComponent(current.id)}?modelId=${encodeURIComponent(current.modelId!)}`);
        const statusData = await statusResponse.json();
        if (!statusResponse.ok) throw new Error(statusData.error || "Could not check generation status.");
        if (statusData.status === "COMPLETED") {
          const completed = { ...current, status: "COMPLETED", videoUrl: statusData.videoUrl || undefined };
          setVideoJob(completed); setHistory(old => old.map(item => item.id === current.id ? completed : item)); return;
        }
        if (statusData.status === "FAILED") throw new Error("Generation failed. Please try again.");
        const updated = { ...current, status: statusData.status || "IN_PROGRESS" };
        setVideoJob(updated); setHistory(old => old.map(item => item.id === current.id ? updated : item));
      }
      throw new Error("Generation is taking longer than expected. Please check back.");
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); setVideoJob(old => old ? { ...old, status: "ERROR" } : old); }
    finally { setBusy(false); }
  }

  const examples = ["A tiny astronaut exploring a glowing mushroom forest, cinematic lighting", "Luxury perfume bottle on black marble, dramatic studio photography", "A futuristic Tokyo street in the rain, neon reflections, 35mm film"];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#"><span className="brand-icon"><Film size={19}/></span><span>seedance<span className="brand-accent"> studio</span></span></a>
        <div className="nav-label">WORKSPACE</div>
        <button className={tool === "image" ? "nav-item active" : "nav-item"} onClick={() => {setTool("image");setError("");}}><ImagePlus size={17}/> Image generator <span className="nav-new">NEW</span></button>
        <button className={tool === "video" ? "nav-item active" : "nav-item"} onClick={() => {setTool("video");setError("");}}><Clapperboard size={17}/> Video generator</button>
        <div className="nav-item muted"><History size={17}/> History</div>
        <div className="nav-item muted"><Settings2 size={17}/> Settings</div>
        <div className="sidebar-spacer"/>
        <div className="upgrade-card"><div className="upgrade-icon"><Sparkles size={16}/></div><strong>Your creative studio</strong><p>One workspace for images, motion and big ideas.</p><span className="plan-label">CREATOR WORKSPACE</span></div>
        <div className="profile-row"><div className="avatar">S</div><div><strong>Studio account</strong><small>Free workspace</small></div><ChevronDown size={15}/></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="breadcrumbs">Workspace <span>/</span> <b>{tool === "image" ? "Image generator" : "Video generator"}</b></div><div className="top-actions"><span className="status-indicator"><i/> Studio ready</span><div className="top-avatar">S</div></div></header>
        <section className="hero">
          <div className="hero-copy"><div className="eyebrow"><span/> THE AI CREATION WORKSPACE</div><h1>{tool === "image" ? <>Imagine it.<br/><span>Create it.</span></> : <>Bring your ideas<br/><span>into motion.</span></>}</h1><p>{tool === "image" ? "Turn your words into beautiful, original images. Describe what you imagine and let AI bring it to life." : "Create cinematic AI videos from a simple prompt or a starting image."}</p></div>
          <div className="hero-art"><div className="art-glow"/><div className="art-card art-back"><span>CREATIVE / 02</span></div><div className="art-card art-front"><div className="art-orb"/><span>IMAGINE<br/>WHAT'S NEXT</span><small>SEEDANCE STUDIO</small></div><div className="art-sparkle"><Sparkles size={20}/></div></div>
        </section>

        <div className="tool-switch"><button className={tool === "image" ? "tool-option chosen" : "tool-option"} onClick={() => {setTool("image");setError("");}}><ImageIcon size={17}/> Image creation</button><button className={tool === "video" ? "tool-option chosen" : "tool-option"} onClick={() => {setTool("video");setError("");}}><Video size={17}/> Video creation</button></div>

        <div className="workspace-grid">
          <section className="panel creator-panel">
            <div className="panel-heading"><div><div className="panel-kicker">YOUR CREATIVE BRIEF</div><h2>{tool === "image" ? "Create an image" : "Create a video"}</h2></div><span className="step-badge">01 / PROMPT</span></div>
            {tool === "video" && <div className="mode-tabs"><button className={mode === "text" ? "mode-tab selected" : "mode-tab"} onClick={() => setMode("text")}><WandSparkles size={15}/> Text to video</button><button className={mode === "image" ? "mode-tab selected" : "mode-tab"} onClick={() => setMode("image")}><ImagePlus size={15}/> Image to video</button></div>}
            <label className="field-label" htmlFor="prompt">Describe what you want to create</label>
            <textarea id="prompt" value={prompt} onChange={e => setPrompt(e.target.value)} placeholder={tool === "image" ? "A surreal glass greenhouse floating above the clouds at sunrise, soft golden light, intricate details, editorial photography..." : "A cinematic tracking shot through a futuristic city at golden hour, atmospheric lighting..."} maxLength={2500}/>
            <div className="prompt-footer"><span>{prompt.length} / 2500</span><span>Be specific for better results</span></div>
            {tool === "video" && mode === "image" && <><label className="field-label" htmlFor="imageUrl">Starting image URL</label><input id="imageUrl" value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="https://your-image-url.jpg" type="url"/></>}
            <div className="suggestion-title">NEED A LITTLE INSPIRATION?</div><div className="suggestions">{examples.map((example,i)=><button key={i} onClick={()=>setPrompt(example)}>{example}</button>)}</div>
            <div className="settings-row">
              {tool === "image" ? <div className="setting"><label htmlFor="imageSize">Image format</label><select id="imageSize" value={imageSize} onChange={e=>setImageSize(e.target.value)}><option value="landscape_4_3">Landscape · 4:3</option><option value="landscape_16_9">Widescreen · 16:9</option><option value="portrait_4_3">Portrait · 3:4</option><option value="portrait_16_9">Vertical · 9:16</option><option value="square">Square · 1:1</option></select></div> : <><div className="setting"><label htmlFor="ratio">Aspect ratio</label><select id="ratio" value={aspectRatio} onChange={e=>setAspectRatio(e.target.value)}><option value="16:9">Landscape · 16:9</option><option value="9:16">Portrait · 9:16</option><option value="1:1">Square · 1:1</option></select></div><div className="setting"><label htmlFor="duration">Duration</label><select id="duration" value={duration} onChange={e=>setDuration(e.target.value)}><option value="4">4 seconds</option><option value="5">5 seconds</option><option value="6">6 seconds</option><option value="8">8 seconds</option><option value="10">10 seconds</option><option value="15">15 seconds</option><option value="20">20 seconds</option><option value="30">30 seconds</option><option value="auto">Auto</option></select></div></>}
            </div>
            <button className="generate-button" onClick={tool === "image" ? generateImage : generateVideo} disabled={busy}>{busy ? <><LoaderCircle size={17} className="spin"/> Creating your {tool}...</> : <><Sparkles size={17}/> Generate {tool} <ArrowUpRight size={16}/></>}</button>
            {error && <div className="error-message">{error}</div>}
            <p className="secure-note"><Settings2 size={13}/> Your prompts are sent securely. API credentials stay on the server.</p>
          </section>

          <section className="panel preview-panel">
            <div className="panel-heading"><div><div className="panel-kicker">THE RESULT</div><h2>Creation preview</h2></div><span className="live-badge"><i/> LIVE CANVAS</span></div>
            <div className="preview-canvas">
              {tool === "image" && imageResult ? <><img className="generated-image" src={imageResult.url} alt={imageResult.prompt}/><a className="download-button" href={imageResult.url} target="_blank" rel="noreferrer" download><Download size={15}/> Download image</a></> :
               tool === "video" && videoJob?.videoUrl ? <><video src={videoJob.videoUrl} controls playsInline/><a className="download-button" href={videoJob.videoUrl} download><Download size={15}/> Download video</a></> :
               tool === "video" && videoJob ? <div className="empty-state"><div className="loader-orbit"><LoaderCircle size={26} className={busy ? "spin" : ""}/></div><h3>{videoJob.status.replaceAll("_"," ")}</h3><p>Your video is being created. This canvas will update when it is ready.</p></div> :
               <div className="empty-state"><div className="canvas-icon">{tool === "image" ? <ImagePlus size={25}/> : <Play size={25}/>}</div><span className="canvas-overline">YOUR CANVAS</span><h3>Your next idea starts here</h3><p>{tool === "image" ? "Your generated image will appear here in all its detail." : "Your generated video and playback controls will appear here."}</p><div className="canvas-hint"><Sparkles size={13}/> Waiting for your imagination</div></div>}
            </div>
            <div className="preview-bottom"><span><span className="tiny-dot"/> Output preview</span><span>{tool === "image" ? "AI IMAGE" : "AI VIDEO"} · FAL.AI</span></div>
          </section>
        </div>
        {tool === "video" && <section className="history-panel"><div className="history-heading"><div><div className="panel-kicker">YOUR WORK</div><h2>Recent generations</h2></div><History size={18}/></div>{history.length ? history.slice(0,4).map(item=><div className="history-item" key={item.id}><span className="history-thumb"><Video size={16}/></span><span className="history-prompt">{item.prompt}</span><span className="history-status">{item.status.replaceAll("_"," ")}</span></div>) : <p className="history-empty">Your recent video creations will show up here.</p>}</section>}
        <footer className="footer"><span><Film size={14}/> SEEDANCE STUDIO</span><span>Made for ideas that move.</span><span><CircleHelp size={14}/> Help & support</span></footer>
      </main>
    </div>
  );
}
