"use client";
import { useMemo } from "react";

export default function ControlsPanel({ params, setParams }) {
  const set = (k, v) => setParams((p) => ({ ...p, [k]: v }));

  const randomize = () => {
    setParams((p) => ({
      ...p,
      slices: Math.floor(6 + Math.random() * 42),
      rotationSpeed: +(Math.random() * 0.9).toFixed(2),
      sensitivity: +(1.1 + Math.random() * 0.9).toFixed(2),
      smoothing: +(Math.random() * 0.9).toFixed(2),
      bloom: +(Math.random() * 0.8).toFixed(2),
      zoom: +(0.8 + Math.random() * 1.4).toFixed(2),
      lineWidth: +(0.8 + Math.random() * 2.2).toFixed(2),
      colorMode: ["neon","rainbow","fire","cool","mono"][Math.floor(Math.random()*5)],
      mirror: Math.random() > 0.3,
    }));
  };

  return (
    <div>
      <div className="section">
        <h2>Visual</h2>
        <div className="row">
          <label>Slices: {params.slices}</label>
          <input type="range" min={6} max={60} value={params.slices} onChange={(e)=>set("slices", +e.target.value)} />
        </div>
        <div className="row">
          <label>Rotation: {params.rotationSpeed.toFixed(2)}</label>
          <input type="range" min={0} max={2} step={0.01} value={params.rotationSpeed} onChange={(e)=>set("rotationSpeed", +e.target.value)} />
        </div>
        <div className="row">
          <label>Zoom: {params.zoom.toFixed(2)}</label>
          <input type="range" min={0.5} max={2.0} step={0.01} value={params.zoom} onChange={(e)=>set("zoom", +e.target.value)} />
        </div>
        <div className="row">
          <label>Line: {params.lineWidth.toFixed(2)}</label>
          <input type="range" min={0.5} max={4} step={0.1} value={params.lineWidth} onChange={(e)=>set("lineWidth", +e.target.value)} />
        </div>
        <div className="row">
          <label>Bloom: {params.bloom.toFixed(2)}</label>
          <input type="range" min={0} max={1} step={0.01} value={params.bloom} onChange={(e)=>set("bloom", +e.target.value)} />
        </div>
        <div className="row">
          <label>Mirror</label>
          <input type="checkbox" checked={params.mirror} onChange={(e)=>set("mirror", e.target.checked)} />
        </div>
        <div className="row">
          <label>Colors</label>
          <select value={params.colorMode} onChange={(e)=>set("colorMode", e.target.value)}>
            <option value="neon">Neon</option>
            <option value="rainbow">Rainbow</option>
            <option value="fire">Fire</option>
            <option value="cool">Cool</option>
            <option value="mono">Mono</option>
          </select>
        </div>
        <div className="row">
          <button onClick={randomize}>Randomize</button>
        </div>
      </div>

      <div className="section">
        <h2>Audio Reactivity</h2>
        <div className="row">
          <label>Sensitivity: {params.sensitivity.toFixed(2)}</label>
          <input type="range" min={1.0} max={2.0} step={0.01} value={params.sensitivity} onChange={(e)=>set("sensitivity", +e.target.value)} />
        </div>
        <div className="row">
          <label>Smoothing: {params.smoothing.toFixed(2)}</label>
          <input type="range" min={0} max={0.99} step={0.01} value={params.smoothing} onChange={(e)=>set("smoothing", +e.target.value)} />
        </div>
        <div className="row">
          <label>Beat Reactive</label>
          <input type="checkbox" checked={params.beatReactive} onChange={(e)=>set("beatReactive", e.target.checked)} />
        </div>
      </div>
    </div>
  );
}
