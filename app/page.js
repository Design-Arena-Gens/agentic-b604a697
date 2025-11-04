"use client";
import { useRef, useState, useEffect, useMemo } from "react";
import VisualizerCanvas from "../components/VisualizerCanvas";
import ControlsPanel from "../components/ControlsPanel";

export default function Page() {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sourceType, setSourceType] = useState("none"); // none | file | url | mic
  const [audioUrlInput, setAudioUrlInput] = useState("");
  const [params, setParams] = useState({
    slices: 24,
    mirror: true,
    rotationSpeed: 0.2,
    sensitivity: 1.35,
    smoothing: 0.7,
    bloom: 0.35,
    zoom: 1.0,
    lineWidth: 1.6,
    colorMode: "neon",
    beatReactive: true
  });

  const onPickFile = (file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.load();
      setSourceType("file");
    }
  };

  const onPickUrl = () => {
    if (!audioUrlInput) return;
    if (audioRef.current) {
      audioRef.current.src = audioUrlInput;
      audioRef.current.load();
      setSourceType("url");
    }
  };

  const onTogglePlay = async () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      try {
        await audioRef.current.play();
        setIsPlaying(true);
      } catch (e) {
        // ignore
      }
    }
  };

  const onStop = () => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    setIsPlaying(false);
  };

  return (
    <div className="container">
      <aside className="sidebar">
        <div className="brand">
          <h1>Hypnotic Kaleidoscope</h1>
          <span className="badge">Visualizer</span>
        </div>

        <div className="section">
          <h2>Audio Source</h2>
          <div className="row">
            <label className="small">Upload</label>
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => onPickFile(e.target.files?.[0])}
            />
          </div>
          <div className="row">
            <input
              placeholder="https://... audio url"
              value={audioUrlInput}
              onChange={(e) => setAudioUrlInput(e.target.value)}
            />
            <button onClick={onPickUrl}>Load URL</button>
          </div>
          {/* Mic capture optional in future */}
          <div className="row" style={{ marginTop: 10 }}>
            <button className="primary" onClick={onTogglePlay} disabled={!audioRef.current || !audioRef.current.src}>
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button className="ghost" onClick={onStop}>Stop</button>
          </div>
          <div className="small" style={{ marginTop: 8, opacity: 0.7 }}>
            Tip: Load a song (file or URL), then press Play.
          </div>
        </div>

        <ControlsPanel params={params} setParams={setParams} />

        <div className="section small" style={{opacity:0.6}}>
          Built for Canvas + WebAudio. Works offline with local files.
        </div>
      </aside>

      <main className="canvasWrap">
        <VisualizerCanvas params={params} audioElRef={audioRef} isPlaying={isPlaying} />
        <div className="overlay" />
        <div className="footer">by <a className="link" href="https://vercel.com" target="_blank" rel="noreferrer">Vercel-ready</a></div>
        <audio ref={audioRef} crossOrigin="anonymous" style={{ display: "none" }} />
      </main>
    </div>
  );
}
