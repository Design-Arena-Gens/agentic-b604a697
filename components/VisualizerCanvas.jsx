"use client";
import { useEffect, useMemo, useRef, useState } from "react";

export default function VisualizerCanvas({ params, audioElRef, isPlaying }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);
  const audioContextRef = useRef(null);
  const sourceRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const freqArrayRef = useRef(null);
  const energyHistoryRef = useRef([]);
  const lastBeatRef = useRef(0);
  const [ready, setReady] = useState(false);

  // Setup audio graph when audio element becomes available
  useEffect(() => {
    const audioEl = audioElRef?.current;
    if (!audioEl) return;

    let disposed = false;

    const ensure = async () => {
      if (!audioContextRef.current) {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        audioContextRef.current = ctx;
      }
      const ctx = audioContextRef.current;

      // Create or reuse nodes
      if (!analyserRef.current) {
        analyserRef.current = ctx.createAnalyser();
        analyserRef.current.fftSize = 2048;
        analyserRef.current.minDecibels = -90;
        analyserRef.current.maxDecibels = -10;
      }
      analyserRef.current.smoothingTimeConstant = params.smoothing;

      if (!sourceRef.current) {
        try {
          sourceRef.current = ctx.createMediaElementSource(audioEl);
        } catch (e) {
          // If already connected or duplicate, ignore
        }
      }

      try {
        sourceRef.current?.disconnect();
      } catch {}

      try {
        sourceRef.current?.connect(analyserRef.current);
        analyserRef.current.connect(ctx.destination);
      } catch {}

      const analyser = analyserRef.current;
      dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
      freqArrayRef.current = new Uint8Array(analyser.frequencyBinCount);

      setReady(true);
    };

    ensure();

    return () => {
      disposed = true;
    };
  }, [audioElRef, params.smoothing]);

  // Resize handler
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const setSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    };
    setSize();
    const ro = new ResizeObserver(setSize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  // Draw loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx2d = canvas?.getContext("2d");
    if (!canvas || !ctx2d) return;

    let start = performance.now();

    const drawBasePattern = (ctx, t, center, avg, peak, bins) => {
      const [cx, cy] = center;
      const radius = Math.min(canvas.width, canvas.height) * 0.5 * params.zoom;
      const baseHue = (t * 0.02 * 360) % 360;

      // Background subtle fade
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgba(2,4,10,0.12)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();

      const strokes = 3 + Math.floor(params.bloom * 6);
      for (let s = 0; s < strokes; s++) {
        const alpha = 0.35 / (s + 1);
        const lw = params.lineWidth * (1 + s * 0.6);
        ctx.lineWidth = lw;
        ctx.globalAlpha = alpha;
        ctx.beginPath();

        const spokes = 90;
        for (let i = 0; i <= spokes; i++) {
          const fIndex = Math.floor((i / spokes) * (bins.length - 1));
          const v = bins[fIndex] / 255;
          const amp = 0.2 + v * 0.8;
          const theta = (i / spokes) * Math.PI * 2 + t * 0.0007;
          const r = radius * (0.4 + 0.25 * Math.sin(theta * 3 + t * 0.002) + 0.35 * amp);
          const x = cx + Math.cos(theta) * r;
          const y = cy + Math.sin(theta) * r;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }

        // Color schemes
        const hueShift = peak * 120;
        let h = (baseHue + hueShift + s * 10) % 360;
        let sat = 80;
        let light = 50;
        switch (params.colorMode) {
          case "rainbow": h = (baseHue + iTime(t) * 90 + s * 15) % 360; sat = 90; light = 60; break;
          case "fire": h = 10 + peak * 30; sat = 95; light = 55 + avg * 10; break;
          case "cool": h = 180 + peak * 60; sat = 70; light = 55; break;
          case "mono": h = 250; sat = 5; light = 80 - peak * 30; break;
          default: // neon
            sat = 100; light = 60;
        }
        ctx.strokeStyle = `hsl(${h} ${sat}% ${light}%)`;
        ctx.stroke();
      }
    };

    const iTime = (t) => t * 0.001;

    const draw = (now) => {
      const t = now - start;
      const analyser = analyserRef.current;
      if (analyser) {
        analyser.getByteTimeDomainData(dataArrayRef.current);
        analyser.getByteFrequencyData(freqArrayRef.current);
      }
      const bins = freqArrayRef.current || new Uint8Array(1024);

      // Compute average & peak
      let sum = 0, peak = 0;
      for (let i = 0; i < bins.length; i++) { sum += bins[i]; if (bins[i] > peak) peak = bins[i]; }
      const avg = sum / bins.length / 255;
      const peakN = peak / 255;

      // Beat detection on low frequencies
      const beat = detectBeat(bins, analyserRef.current?.context?.sampleRate || 44100, params.sensitivity);

      // Kaleidoscope render
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width, h = canvas.height;
      ctx2d.save();
      ctx2d.scale(1,1); // keep explicit

      // Clear lightly to keep trails (handled in base pattern)
      const cx = w / 2, cy = h / 2;

      const slices = Math.max(2, Math.floor(params.slices));
      const rotation = (iTime(t) * params.rotationSpeed + (beat ? 0.05 : 0)) * Math.PI * 2;
      const baseBins = bins;

      for (let i = 0; i < slices; i++) {
        ctx2d.save();
        ctx2d.translate(cx, cy);
        ctx2d.rotate((i / slices) * Math.PI * 2 + rotation);
        if (params.mirror && i % 2 === 1) ctx2d.scale(-1, 1);
        ctx2d.translate(-cx, -cy);

        drawBasePattern(ctx2d, t + i * 13.37, [cx, cy], avg, beat ? Math.min(1, peakN * 1.2) : peakN, baseBins);

        ctx2d.restore();
      }

      ctx2d.restore();

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.slices, params.mirror, params.rotationSpeed, params.bloom, params.zoom, params.lineWidth, params.colorMode, params.sensitivity]);

  // Auto-resume audio context on play toggle
  useEffect(() => {
    if (!isPlaying) return;
    const resume = async () => {
      try {
        await audioContextRef.current?.resume();
      } catch {}
    };
    resume();
  }, [isPlaying]);

  // Beat detection helper
  const detectBeat = (bins, sampleRate, sensitivity) => {
    if (!bins || bins.length === 0) return false;
    // Low frequency band ~ 20-200Hz
    const nyquist = sampleRate / 2;
    const lowHz = 20, highHz = 200;
    const lowIndex = Math.max(0, Math.floor((lowHz / nyquist) * bins.length));
    const highIndex = Math.min(bins.length - 1, Math.floor((highHz / nyquist) * bins.length));
    let energy = 0;
    for (let i = lowIndex; i <= highIndex; i++) energy += bins[i] * bins[i];
    const normEnergy = energy / (highIndex - lowIndex + 1) / (255 * 255);

    const hist = energyHistoryRef.current;
    const windowSize = 43; // ~0.7s at 60fps
    if (hist.length >= windowSize) hist.shift();
    hist.push(normEnergy);

    const avg = hist.reduce((a, b) => a + b, 0) / hist.length;
    const variance = hist.reduce((a, b) => a + (b - avg) * (b - avg), 0) / hist.length;
    const c = (-0.0025714 * variance) + 1.5142857; // adaptive threshold factor
    const threshold = avg * c * sensitivity;

    const now = performance.now();
    const minInterval = 120; // ms

    if (normEnergy > threshold && now - lastBeatRef.current > minInterval) {
      lastBeatRef.current = now;
      return true;
    }
    return false;
  };

  return <canvas ref={canvasRef} className="canvas" />;
}
