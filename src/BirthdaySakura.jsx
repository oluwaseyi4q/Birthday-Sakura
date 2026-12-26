import { useEffect, useRef, useState } from "react";

const W = 540;
const H = 600;
const DURATION = 12; // seconds to full bloom

// Happy Birthday (public domain): [frequency, beats]
const TUNE = [
  [392, 0.75], [392, 0.25], [440, 1], [392, 1], [523, 1], [494, 2],
  [392, 0.75], [392, 0.25], [440, 1], [392, 1], [587, 1], [523, 2],
  [392, 0.75], [392, 0.25], [784, 1], [659, 1], [523, 1], [494, 1], [440, 2],
  [698, 0.75], [698, 0.25], [659, 1], [523, 1], [587, 1], [523, 2],
];

function playTune(audio) {
  let at = audio.currentTime + 0.3;
  for (const [freq, beats] of TUNE) {
    const length = beats * 0.55;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.18, at + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + length);
    at += length;
  }
}

function fireworks(ctx, t) {
  const since = t - DURATION * 0.75;
  if (since < 0) return;
  const spots = [[90, 90], [280, 55], [150, 45], [370, 120], [60, 190], [480, 210]];
  const colors = ["#ffd166", "#ff8fab", "#8ecaff", "#b9fbc0"];
  for (let i = 0; i < 3; i++) {
    const clock = since + i * 0.7;
    const burst = Math.floor(clock / 2.1);
    const age = (clock % 2.1) / 2.1;
    const [x, y] = spots[(burst * 3 + i) % spots.length];
    const radius = ease(age) * 62;
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = colors[(burst + i) % colors.length];
    for (let k = 0; k < 28; k++) {
      const angle = (k / 28) * Math.PI * 2;
      ctx.fillText(
        k % 2 ? "*" : "+",
        x + Math.cos(angle) * radius,
        y + Math.sin(angle) * radius + age * age * 30
      );
    }
  }
  ctx.globalAlpha = 1;
}

const PINKS = ["#ffe9f0", "#ffc4d6", "#f79ab8", "#d96b91"];
const BARK = ["#8a5a4a", "#6b4238", "#a9735c"];

const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => 1 - Math.pow(1 - clamp(v), 3);

function random(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const bezier = (p0, p1, p2, u) => [
  (1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0],
  (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1],
];

function buildScene() {
  const r = random(2026);
  const bark = [];
  const blossoms = [];

  // start/end are fractions of the growth timeline
  const limb = (p0, p1, p2, width, start, end, count) => {
    for (let i = 0; i < count; i++) {
      const u = i / count;
      const [x, y] = bezier(p0, p1, p2, u);
      const w = width * (1 - u * 0.7);
      bark.push({
        x: x + (r() - 0.5) * w,
        y: y + (r() - 0.5) * w * 0.4,
        born: start + (end - start) * u,
        ch: "|/\\()"[Math.floor(r() * 5)],
        color: BARK[Math.floor(r() * BARK.length)],
        sway: Math.max(0, (480 - y) / 480),
      });
    }
  };

  const fork = [285, 330];
  limb([230, 560], [320, 450], fork, 46, 0, 0.25, 850);

  // [control, tip] for each arching bough
  const boughs = [
    [[180, 170], [70, 250]],
    [[230, 100], [130, 130]],
    [[300, 90], [250, 95]],
    [[360, 90], [390, 130]],
    [[420, 180], [470, 250]],
    [[190, 270], [110, 330]],
    [[390, 270], [440, 340]],
  ];

  boughs.forEach(([ctrl, tip], b) => {
    const start = 0.2 + b * 0.025;
    limb(fork, ctrl, tip, 16, start, start + 0.25, 220);

    // weeping strands hanging from the bough
    for (let s = 0; s < 15; s++) {
      const u = 0.25 + r() * 0.75;
      const [x, y] = bezier(fork, ctrl, tip, u);
      const length = 50 + r() * 150;
      const drift = (x - fork[0]) * 0.12 + (r() - 0.5) * 20;
      const born = start + 0.25 * u;
      const n = Math.floor(length / 3.2);

      for (let i = 0; i < n; i++) {
        const v = i / n;
        const px = x + drift * v + (r() - 0.5) * 13;
        const py = Math.min(y + length * v * v * 0.4 + length * v * 0.6, 535) + (r() - 0.5) * 8;
        blossoms.push({
          x: px,
          y: py,
          born: born + v * 0.3 + r() * 0.08,
          ch: "*@o%&+"[Math.floor(r() * 6)],
          color: PINKS[Math.floor(r() * PINKS.length)],
          sway: 0.3 + v * 1.4,
          phase: b + s * 0.4,
        });
      }
    }
  });

  const stars = Array.from({ length: 260 }, () => ({
    x: r() * W,
    y: r() * H,
    ch: r() > 0.9 ? "+" : ".",
    phase: r() * 6.28,
  }));

  const petals = Array.from({ length: 140 }, () => ({
    x: 60 + r() * 420,
    y: 140 + r() * 260,
    speed: 18 + r() * 30,
    phase: r() * 6.28,
    offset: r() * 20,
    color: PINKS[Math.floor(r() * 3)],
  }));

  return { bark, blossoms, stars, petals };
}

function draw(ctx, scene, t) {
  const g = t / DURATION;
  const wind = Math.sin(t * 0.9) * 4 + Math.sin(t * 2.3) * 1.5;

  ctx.globalAlpha = 1;
  ctx.fillStyle = "#070a18";
  ctx.fillRect(0, 0, W, H);

  // moon
  ctx.fillStyle = "#f4ecd4";
  ctx.shadowColor = "#f4ecd4";
  ctx.shadowBlur = 40;
  ctx.beginPath();
  ctx.arc(455, 85, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = "10px monospace";
  ctx.fillStyle = "#cfd8ff";
  for (const s of scene.stars) {
    ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 1.4 + s.phase));
    ctx.fillText(s.ch, s.x, s.y);
  }

  // ground
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = "#7c6478";
  for (let x = 20; x < W; x += 7) {
    ctx.fillText("~", x, 563 + Math.sin(x * 0.08 + t) * 2);
  }

  ctx.globalAlpha = 1;
  ctx.font = "bold 11px monospace";
  for (const p of scene.bark) {
    if (g < p.born) continue;
    ctx.fillStyle = p.color;
    ctx.fillText(p.ch, p.x + wind * p.sway * 0.4, p.y);
  }

  ctx.font = "bold 10px monospace";
  for (const p of scene.blossoms) {
    const open = ease((g - p.born) * 9);
    if (!open) continue;
    ctx.globalAlpha = open * 0.95;
    ctx.fillStyle = p.color;
    const dx = (wind + Math.sin(t * 1.8 + p.phase) * 3) * p.sway;
    ctx.fillText(open < 0.5 ? "." : p.ch, p.x + dx, p.y);
  }

  // falling petals, then petals resting on the ground
  const fall = clamp((g - 0.55) * 3);
  if (fall > 0) {
    for (const p of scene.petals) {
      const elapsed = t - DURATION * 0.55 - p.offset * 0.4;
      if (elapsed < 0) continue;
      const travel = 560 - p.y;
      const d = (elapsed * p.speed) % (travel + 80);
      const landed = d > travel;
      const x = p.x + Math.sin(Math.min(d, travel) * 0.04 + p.phase) * 18 + d * 0.12;
      ctx.globalAlpha = landed ? 1 - (d - travel) / 80 : fall;
      ctx.fillStyle = p.color;
      ctx.fillText(landed ? "_" : "'", x, landed ? 560 : p.y + d);
    }
  }
  ctx.globalAlpha = 1;

  ctx.font = "bold 14px monospace";
  fireworks(ctx, t);
}

export default function BirthdaySakura({
  name = "Naomi",
  from = "Seyi",
  message = "May this year bloom for you: good health, big wins and plenty of joy.",
}) {
  const canvasRef = useRef(null);
  const audioRef = useRef(null);
  const [run, setRun] = useState(0); // 0 = not opened yet
  const [typed, setTyped] = useState(0);

  const wish = `${message}${from ? `\n\nWith love, ${from}` : ""}`;

  const open = () => {
    audioRef.current?.close();
    audioRef.current = new (window.AudioContext || window.webkitAudioContext)();
    playTune(audioRef.current);
    setTyped(0);
    setRun((n) => n + 1);
  };

  useEffect(() => () => audioRef.current?.close(), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    const scene = buildScene();
    if (!run) {
      draw(ctx, scene, 0);
      return;
    }

    const start = performance.now();
    let frame;
    const tick = (now) => {
      const t = Math.max(0, (now - start) / 1000);
      draw(ctx, scene, t);
      setTyped(Math.max(0, Math.floor((t - DURATION * 0.7) * 18)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run]);

  const showCard = run > 0 && typed > 0;

  return (
    <div style={styles.page} onClick={open}>
      <canvas ref={canvasRef} style={styles.canvas} />
      {!run && <button style={styles.button}>🎁 Tap to open, {name}</button>}
      {run > 0 && (
        <div style={{ ...styles.card, opacity: showCard ? 1 : 0 }}>
          <h1 style={styles.title}>Happy Birthday, {name}! 🎂</h1>
          <p style={styles.wish}>{wish.slice(0, typed)}</p>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 16,
    boxSizing: "border-box",
    background: "#070a18",
    cursor: "pointer",
  },
  canvas: { width: "100%", maxWidth: 480, aspectRatio: `${W} / ${H}` },
  button: {
    padding: "14px 24px",
    border: 0,
    borderRadius: 999,
    background: "#ff8fab",
    color: "#2a0a16",
    font: "bold 16px system-ui, sans-serif",
    cursor: "pointer",
  },
  card: {
    width: "100%",
    maxWidth: 480,
    minHeight: 170,
    textAlign: "center",
    transition: "opacity 1s",
    fontFamily: "Georgia, serif",
  },
  title: { margin: "0 0 8px", color: "#ffc4d6", fontSize: 28 },
  wish: {
    margin: 0,
    color: "#f4ecd4",
    fontSize: 17,
    lineHeight: 1.6,
    whiteSpace: "pre-wrap",
  },
};
