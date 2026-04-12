import { useEffect, useRef } from "react";

/* ── Shooting star ──────────────────────────────────────────────────── */
interface Meteor {
  x: number;        // normalised start X
  y: number;        // normalised start Y
  angle: number;    // radians
  maxDist: number;  // total travel in px
  trailLen: number; // visible tail length in px
  life: number;     // 0..1
  decay: number;    // added per frame
  alpha: number;    // peak opacity
  size: number;     // 1 small | 2 medium | 3 large
  r: number; g: number; b: number; // colour
  active: boolean;
}

/* colour palette – index 0-1 cold (common), 2 neutral, 3-4 warm (rare) */
const MC = [
  { r: 200, g: 225, b: 255 },
  { r: 225, g: 240, b: 255 },
  { r: 255, g: 255, b: 255 },
  { r: 255, g: 248, b: 210 },
  { r: 255, g: 225, b: 170 },
];

const MAX_METEORS = 14;

const spawnMeteor = (W: number): Meteor => {
  // size weights: 65% small, 26% medium, 9% large
  const size = Math.random() < 0.65 ? 1 : Math.random() < 0.74 ? 2 : 3;
  const ci   = Math.random() < 0.62 ? Math.floor(Math.random() * 2)
             : Math.random() < 0.80 ? 2
             : Math.random() < 0.60 ? 3 : 4;
  const col  = MC[ci];
  const angle = (Math.PI / 180) * (22 + Math.random() * 32); // 22°–54°
  const life1 = 0.65 + Math.random() * 0.55; // total life ≈ 1/decay frames
  return {
    x:        -0.06 + Math.random() * 1.12,
    y:        -0.04 + Math.random() * 0.54,
    angle,
    maxDist:  W * (0.22 + Math.random() * 0.38) * (size * 0.5 + 0.5),
    trailLen: W * (0.055 + Math.random() * 0.095) * size,
    life:     0,
    decay:    1 / (life1 * 60),
    alpha:    0.68 + Math.random() * 0.32,
    size,
    r: col.r, g: col.g, b: col.b,
    active: true,
  };
};

/* ── Aurora shimmer blob ─────────────────────────────────────────────── */
interface Blob {
  cx: number; cy: number; rx: number; ry: number;
  r: number; g: number; b: number;
  phase: number; speed: number; amp: number;
}

const BLOBS: Blob[] = [
  { cx: 0.38, cy: 0.32, rx: 0.38, ry: 0.22, r: 0,   g: 255, b: 100, phase: 0.0, speed: 0.38, amp: 0.035 },
  { cx: 0.62, cy: 0.25, rx: 0.30, ry: 0.18, r: 0,   g: 210, b: 255, phase: 1.4, speed: 0.52, amp: 0.028 },
  { cx: 0.25, cy: 0.38, rx: 0.28, ry: 0.16, r: 80,  g: 0,   b: 255, phase: 2.8, speed: 0.31, amp: 0.022 },
  { cx: 0.70, cy: 0.40, rx: 0.26, ry: 0.14, r: 200, g: 50,  b: 255, phase: 4.1, speed: 0.44, amp: 0.018 },
  { cx: 0.50, cy: 0.20, rx: 0.45, ry: 0.12, r: 0,   g: 255, b: 160, phase: 0.9, speed: 0.27, amp: 0.025 },
];

const AuroraBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let W = 0, H = 0, raf = 0, t = 0;

    /* ── Load photo ─────────────────────────────────────────────────── */
    const img = new Image();
    img.src = "/aurora.jpg";
    let imgLoaded = false;
    img.onload = () => { imgLoaded = true; };

    /* ── Resize ──────────────────────────────────────────────────────── */
    const resize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("mousemove", (e) => {
      mouse.current = { x: e.clientX / W, y: e.clientY / H };
    }, { passive: true });

    /* ── Twinkling stars (extra, on top of photo) ───────────────────── */
    const STARS = Array.from({ length: 160 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.68,
      r: Math.random() * 1.0 + 0.2,
      ph: Math.random() * Math.PI * 2,
      sp: Math.random() * 0.45 + 0.15,
    }));

    /* ── Shooting stars ──────────────────────────────────────────────── */
    const meteors: Meteor[] = [];
    let nextMeteor = 0;
    let burstLeft  = 0; // rapid-fire burst counter

    /* draw one meteor with tapered trail + corona + sparks */
    const drawMeteor = (m: Meteor) => {
      const hx = m.x * W + Math.cos(m.angle) * m.life * m.maxDist;
      const hy = m.y * H + Math.sin(m.angle) * m.life * m.maxDist;

      // brightness curve: quick ignition → sustained peak → slow fade
      const fade = m.life < 0.14 ? m.life / 0.14
                 : m.life < 0.42 ? 1
                 : 1 - (m.life - 0.42) / 0.58;
      if (fade < 0.008) return;

      const al  = m.alpha * fade;
      const tl  = m.trailLen * Math.max(0.08, fade);  // tail shrinks at end

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      /* ── pass 1: outer diffuse halo (wide trapezoid) ── */
      {
        const hw = (m.size * 4 + 3) * fade;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(m.angle + Math.PI);
        ctx.beginPath();
        ctx.moveTo(0,  hw);
        ctx.lineTo(0, -hw);
        ctx.lineTo(tl, -hw * 0.06);
        ctx.lineTo(tl,  hw * 0.06);
        ctx.closePath();
        const g1 = ctx.createLinearGradient(0, 0, tl, 0);
        g1.addColorStop(0,   `rgba(${m.r},${m.g},${m.b},${(al * 0.22).toFixed(3)})`);
        g1.addColorStop(0.55,`rgba(${m.r},${m.g},${m.b},${(al * 0.08).toFixed(3)})`);
        g1.addColorStop(1,   `rgba(${m.r},${m.g},${m.b},0)`);
        ctx.fillStyle = g1;
        ctx.fill();
        ctx.restore();
      }

      /* ── pass 2: mid-glow (tighter triangle) ── */
      {
        const hw = (m.size * 1.8 + 1.0) * fade;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(m.angle + Math.PI);
        ctx.beginPath();
        ctx.moveTo(0,  hw);
        ctx.lineTo(0, -hw);
        ctx.lineTo(tl, 0);
        ctx.closePath();
        const g2 = ctx.createLinearGradient(0, 0, tl, 0);
        g2.addColorStop(0,   `rgba(${m.r},${m.g},${m.b},${(al * 0.72).toFixed(3)})`);
        g2.addColorStop(0.55,`rgba(${m.r},${m.g},${m.b},${(al * 0.28).toFixed(3)})`);
        g2.addColorStop(1,   `rgba(${m.r},${m.g},${m.b},0)`);
        ctx.fillStyle = g2;
        ctx.fill();
        ctx.restore();
      }

      /* ── pass 3: bright white hairline core ── */
      {
        const tx = hx - Math.cos(m.angle) * tl;
        const ty = hy - Math.sin(m.angle) * tl;
        const cg = ctx.createLinearGradient(tx, ty, hx, hy);
        cg.addColorStop(0,    "rgba(255,255,255,0)");
        cg.addColorStop(0.45, `rgba(255,255,255,${(al * 0.45).toFixed(3)})`);
        cg.addColorStop(1,    `rgba(255,255,255,${al.toFixed(3)})`);
        ctx.strokeStyle = cg;
        ctx.lineWidth  = 0.7 + m.size * 0.5;
        ctx.lineCap    = "round";
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();
      }

      /* ── head corona (3 concentric rings) ── */
      const baseR = (3 + m.size * 4.5) * fade;
      for (let ring = 0; ring < 3; ring++) {
        const rr = baseR * (1 + ring * 1.3);
        const ra = al * [1, 0.40, 0.16][ring];
        const rg = ctx.createRadialGradient(hx, hy, 0, hx, hy, rr);
        rg.addColorStop(0,                        `rgba(255,255,255,${ra.toFixed(3)})`);
        rg.addColorStop(ring === 0 ? 0.28 : 0.50, `rgba(${m.r},${m.g},${m.b},${(ra * 0.38).toFixed(3)})`);
        rg.addColorStop(1,                        `rgba(${m.r},${m.g},${m.b},0)`);
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(hx, hy, rr, 0, Math.PI * 2);
        ctx.fill();
      }

      /* ── orbital sparks (medium / large only) ── */
      if (m.size >= 2 && fade > 0.15) {
        const count = m.size === 2 ? 5 : 10;
        const frame = m.life * 60 * m.size;
        for (let i = 0; i < count; i++) {
          const phi   = (i / count) * Math.PI * 2;
          const drift = Math.sin(frame * 0.10 + phi) * 0.9;
          const spread= 4 + Math.sin(frame * 0.07 + phi * 2.1) * 9;
          const perpA = m.angle - Math.PI / 2 + drift;
          const sx    = hx + Math.cos(perpA) * spread * fade;
          const sy    = hy + Math.sin(perpA) * spread * fade;
          const sa    = al * 0.55 * (0.45 + 0.55 * Math.sin(frame * 0.14 + phi));
          if (sa < 0.02) continue;
          const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 2.5 + fade * 1.5);
          sg.addColorStop(0, `rgba(255,255,255,${sa.toFixed(3)})`);
          sg.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.5 + fade * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      /* ── spawn flash for large meteors ── */
      if (m.size === 3 && m.life < 0.10) {
        const fl = (1 - m.life / 0.10) * 0.55;
        const fg = ctx.createRadialGradient(hx, hy, 0, hx, hy, 40);
        fg.addColorStop(0, `rgba(255,255,255,${fl.toFixed(3)})`);
        fg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(hx, hy, 40, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const tickMeteors = () => {
      /* spawn logic with occasional burst mode */
      if (nextMeteor <= 0) {
        const idx = meteors.findIndex((m) => !m.active);
        const m   = spawnMeteor(W);
        if (idx >= 0) meteors[idx] = m;
        else if (meteors.length < MAX_METEORS) meteors.push(m);

        if (burstLeft > 0) {
          burstLeft--;
          nextMeteor = 18 + Math.random() * 22; // rapid-fire
        } else {
          nextMeteor = 75 + Math.random() * 175;
          // ~8% chance to trigger a burst of 2-4 meteors
          if (Math.random() < 0.08) burstLeft = 2 + Math.floor(Math.random() * 3);
        }
      } else {
        nextMeteor--;
      }

      for (const m of meteors) {
        if (!m.active) continue;
        m.life += m.decay;
        if (m.life >= 1) { m.active = false; continue; }
        drawMeteor(m);
      }
    };

    /* ── Draw photo (cover-fit + subtle parallax) ───────────────────── */
    const drawPhoto = () => {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;

      if (!imgLoaded) {
        ctx.fillStyle = "#010a1a";
        ctx.fillRect(0, 0, W, H);
        return;
      }

      const ia = img.naturalWidth / img.naturalHeight;
      const ca = W / H;
      let dw: number, dh: number, dx: number, dy: number;
      if (ca > ia) {
        dw = W * 1.04; dh = dw / ia;
      } else {
        dh = H * 1.04; dw = dh * ia;
      }
      // Center with slight mouse parallax
      const { x: mx, y: my } = mouse.current;
      dx = (W - dw) / 2 + (mx - 0.5) * (dw - W) * 0.015;
      dy = (H - dh) / 2 + (my - 0.5) * (dh - H) * 0.015;

      ctx.drawImage(img, dx, dy, dw, dh);

      // Slight dark tint to deepen the sky
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = "#000810";
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    };

    /* ── Live aurora shimmer blobs ───────────────────────────────────── */
    const drawShimmer = (now: number) => {
      for (const b of BLOBS) {
        const alpha = b.amp + b.amp * Math.sin(b.phase + now * b.speed);
        if (alpha < 0.004) continue;

        const cx = b.cx * W;
        const cy = b.cy * H;
        const rx = b.rx * W;
        const ry = b.ry * H;
        const r = Math.max(rx, ry);

        ctx.save();
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(cx, cy * (rx / ry), 0, cx, cy * (rx / ry), rx);
        g.addColorStop(0,   `rgba(${b.r},${b.g},${b.b},${alpha.toFixed(3)})`);
        g.addColorStop(0.55,`rgba(${b.r},${b.g},${b.b},${(alpha * 0.4).toFixed(3)})`);
        g.addColorStop(1,   `rgba(${b.r},${b.g},${b.b},0)`);
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy * (rx / ry), r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    /* ── Extra twinkling stars ───────────────────────────────────────── */
    const drawStars = (now: number) => {
      ctx.globalCompositeOperation = "lighter";
      for (const s of STARS) {
        const a = 0.12 + 0.22 * Math.sin(s.ph + now * s.sp);
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
        ctx.fill();
      }
    };

    /* ── Bottom content fade ─────────────────────────────────────────── */
    const drawFade = () => {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;

      // Bottom darkening so UI text is always readable
      const bg = ctx.createLinearGradient(0, H * 0.48, 0, H);
      bg.addColorStop(0, "rgba(0,6,20,0)");
      bg.addColorStop(1, "rgba(0,6,20,0.72)");
      ctx.fillStyle = bg;
      ctx.fillRect(0, H * 0.48, W, H * 0.52);

      // Radial edge vignette
      const rg = ctx.createRadialGradient(W / 2, H * 0.42, H * 0.05, W / 2, H * 0.42, H * 0.95);
      rg.addColorStop(0, "rgba(0,0,0,0)");
      rg.addColorStop(1, "rgba(0,6,20,0.55)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    };

    /* ── Main loop ───────────────────────────────────────────────────── */
    const frame = () => {
      t += 0.004;

      drawPhoto();
      drawShimmer(t);
      drawStars(t);
      tickMeteors();
      drawFade();

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
      style={{ width: "100vw", height: "100dvh" }}
    />
  );
};

export default AuroraBackground;
