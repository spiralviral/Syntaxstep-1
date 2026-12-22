import { StyleRenderCtx, hash2, specAt, waveAt } from './types';

/** 257 — L-System Dance: self-rewriting branching grammar swaying with red axioms */
export function drawLsystemSyntaxTree(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const baseY = my + h * 0.92;
  const maxDepth = Math.min(8, Math.round(5 + complexity * 3));
  const angleSpread = 0.28 + frame.midEnergy * 0.44 + frame.tonePulse * 0.18 + Math.sin(phase * 0.9) * 0.16;
  const len0 = h * (0.175 + frame.subPulse * 0.055) * vectorScale;

  const whiteP = new Path2D();
  const redP = new Path2D();

  const branch = (x: number, y: number, ang: number, len: number, depth: number) => {
    const sp = specAt(frame, (maxDepth - depth) / maxDepth);
    const sway = Math.sin(phase * 1.6 + depth * 0.8 + frame.phaseCorrelation * 0.5) * (0.04 + sp * 0.18 + frame.clickPulse * 0.1);
    const x2 = x + Math.cos(ang + sway) * len;
    const y2 = y + Math.sin(ang + sway) * len;
    if (depth <= 1) {
      redP.moveTo(x, y);
      redP.lineTo(x2, y2);
      return;
    }
    whiteP.moveTo(x, y);
    whiteP.lineTo(x2, y2);
    const nextLen = len * (0.7 + sp * 0.06);
    branch(x2, y2, ang - angleSpread, nextLen, depth - 1);
    branch(x2, y2, ang + angleSpread, nextLen, depth - 1);
  };

  branch(cx, baseY, -Math.PI * 0.5, len0, maxDepth);
  // Symmetric mirror root grammar
  branch(cx, my + h * 0.08, Math.PI * 0.5, len0 * 0.55, Math.max(4, maxDepth - 1));

  ctx.strokeStyle = pal.fgHigh;
  ctx.lineWidth = Math.max(1.2, 2.0 * s);
  ctx.stroke(whiteP);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.5, 2.6 * s);
  ctx.stroke(redP);
}

/** 258 — AST Choreography: dancing syntax tree firing red signal packets along edges */
export function drawParseAstChoreography(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, currentStep, vectorScale } = rc;
  const levels = Math.round(4 + complexity * 1.5);
  const edgeP = new Path2D();
  const activeStep = Math.max(0, currentStep);
  const nodes: Array<{ x: number; y: number; lvl: number; idx: number }> = [];

  for (let l = 0; l < levels; l++) {
    const count = 1 << l;
    const y = my + h * (0.5 + ((l / Math.max(1, levels - 1)) - 0.5) * 0.72 * vectorScale);
    for (let i = 0; i < count; i++) {
      const sp = specAt(frame, (i / Math.max(1, count)) * 0.85);
      const bob = Math.sin(phase * 2.2 + l * 1.1 + i * 0.8) * (10 + sp * 28 + frame.subPulse * 14) * s;
      const x = mx + w * (0.5 + (((i + 0.5) / count) - 0.5) * vectorScale);
      nodes.push({ x, y: y + bob, lvl: l, idx: i });
    }
  }

  // Edges + traveling red syntax tokens
  for (let n = 0; n < nodes.length; n++) {
    const parent = nodes[n];
    if (parent.lvl >= levels - 1) continue;
    const childStart = (1 << (parent.lvl + 1)) - 1 + parent.idx * 2;
    for (const cIdx of [childStart, childStart + 1]) {
      const ch = nodes[cIdx];
      if (!ch) continue;
      edgeP.moveTo(parent.x, parent.y);
      edgeP.lineTo(ch.x, ch.y);
      const t = (phase * 1.9 + parent.lvl * 0.35 + parent.idx * 0.2) % 1;
      const px = parent.x + (ch.x - parent.x) * t;
      const py = parent.y + (ch.y - parent.y) * t;
      if ((parent.idx + cIdx + activeStep) % 3 === 0) {
        ctx.fillStyle = pal.accent;
        ctx.fillRect(px - 4 * s, py - 4 * s, 8 * s, 8 * s);
      }
    }
  }
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.stroke(edgeP);

  // Node glyphs (diamond / square / circle)
  for (let n = 0; n < nodes.length; n++) {
    const nd = nodes[n];
    const sp = specAt(frame, n / Math.max(1, nodes.length));
    const hot = sp > 0.5 || n % 8 === activeStep % 8;
    const r = (6 + sp * 8 + (nd.lvl === 0 ? 8 : 0)) * s;
    ctx.fillStyle = hot ? pal.accent : pal.bg;
    ctx.strokeStyle = hot ? pal.accent : pal.fgHigh;
    ctx.lineWidth = Math.max(1.4, 2.2 * s);
    ctx.fillRect(nd.x - r, nd.y - r, r * 2, r * 2);
    ctx.strokeRect(nd.x - r, nd.y - r, r * 2, r * 2);
    ctx.fillStyle = hot ? pal.fgHigh : pal.fgHigh;
    ctx.fillRect(nd.x - 2 * s, nd.y - 2 * s, 4 * s, 4 * s);
  }
}

/** 259 — Turing Tape Loop: infinite binary tape around a Lissajous figure-8 */
export function drawTuringTapeHelix(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const rx = w * 0.34 * vectorScale * (0.94 + frame.subPulse * 0.12);
  const ry = h * 0.3 * vectorScale * (0.94 + frame.midEnergy * 0.16);
  const cells = Math.round(44 + complexity * 28);
  const headIdx = Math.floor((phase * 8 + frame.bytePulse * 7) % cells);

  // Connecting figure-8 tape rail
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.2, 2.0 * s);
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const t = (i / 120) * Math.PI * 2;
    const x = cx + Math.sin(t) * rx;
    const y = cy + Math.sin(t * 2) * ry * 0.58;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  for (let i = 0; i < cells; i++) {
    const t = (i / cells) * Math.PI * 2 + phase * 0.32;
    const x = cx + Math.sin(t) * rx;
    const y = cy + Math.sin(t * 2) * ry * 0.58;
    const tx = Math.cos(t) * rx;
    const ty = Math.cos(t * 2) * ry * 1.16;
    const ang = Math.atan2(ty, tx);
    const sp = specAt(frame, i / cells);
    const bit = ((i * 7 + Math.floor(phase * 3)) % 2 === 1) || sp > 0.48;
    const isHead = i === headIdx;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    const cw = (isHead ? 22 : 14) * s;
    const ch = (isHead ? 32 : 20 + sp * 14) * s;
    ctx.fillStyle = isHead ? pal.accent : bit ? pal.fgHigh : pal.bg;
    ctx.strokeStyle = isHead ? pal.fgHigh : pal.fgHigh;
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);
    ctx.strokeRect(-cw * 0.5, -ch * 0.5, cw, ch);

    if (isHead) {
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.moveTo(0, -ch * 0.9);
      ctx.lineTo(-9 * s, -ch * 0.58);
      ctx.lineTo(9 * s, -ch * 0.58);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

/** 260 — Markov Automaton: directed state machine ring firing red transition arcs */
export function drawMarkovStateOrbit(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, currentStep, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const R = Math.min(w, h) * 0.33 * vectorScale * (0.92 + frame.subPulse * 0.14);
  const count = Math.round(10 + complexity * 6);
  const active = (Math.max(0, currentStep) + Math.floor(frame.bytePulse * 3)) % count;

  const pts = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI * 0.5 + phase * 0.12 + frame.phaseCorrelation * 0.2;
    const rr = R * (1 + specAt(frame, i / count) * 0.22);
    return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, a };
  });

  // All weighted Markov transition chords
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const j = (i + 3 + (i % 2)) % count;
    const p1 = pts[i], p2 = pts[j];
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo(cx, cy, p2.x, p2.y);
  }
  ctx.stroke();

  // Active blazing transition arc
  const next = (active + 3 + (active % 2)) % count;
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(2.4, 4.2 * s);
  ctx.beginPath();
  ctx.moveTo(pts[active].x, pts[active].y);
  ctx.quadraticCurveTo(cx, cy, pts[next].x, pts[next].y);
  ctx.stroke();

  // State nodes
  for (let i = 0; i < count; i++) {
    const p = pts[i];
    const isAct = i === active || i === next;
    const r = (isAct ? 14 : 8) * s + specAt(frame, i / count) * 6 * s;
    ctx.fillStyle = isAct ? pal.accent : pal.bg;
    ctx.strokeStyle = isAct ? pal.fgHigh : pal.fgHigh;
    ctx.lineWidth = Math.max(1.5, 2.2 * s);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

/** 261 — Langton Swarm: emergent trail walkers laying pure B/W/R symmetry highways */
export function drawLangtonAntSwarm(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, seedOffset, pal, s, complexity, vectorScale, energyFlux } = rc;
  const cols = Math.round((44 + complexity * 24) / Math.max(0.65, vectorScale));
  const rows = Math.max(24, Math.round(cols * (h / Math.max(1, w))));
  const cw = w / cols;
  const ch = h / rows;

  const whiteP = new Path2D();
  const redP = new Path2D();
  const steps = Math.round(280 + complexity * 240 + frame.subPulse * 90);

  for (let ant = 0; ant < 4; ant++) {
    let x = Math.floor(cols * (0.25 + (ant % 2) * 0.5));
    let y = Math.floor(rows * (0.25 + Math.floor(ant / 2) * 0.5));
    let dir = (ant + Math.floor(phase * 1.4 + frame.bytePulse * 3)) % 4;
    for (let k = 0; k < steps; k++) {
      const turn = hash2(x + Math.floor(phase * 2 + energyFlux * 4), y + ant * 17, seedOffset) > 0.5 - frame.subPulse * 0.12 ? 1 : 3;
      dir = (dir + turn) % 4;
      if (dir === 0) x = (x + 1) % cols;
      else if (dir === 1) y = (y + 1) % rows;
      else if (dir === 2) x = (x + cols - 1) % cols;
      else y = (y + rows - 1) % rows;

      if (k > steps - 42 || (ant === 0 && frame.subPulse > 0.4 && k % 3 === 0)) {
        redP.rect(mx + x * cw, my + y * ch, cw * 0.92, ch * 0.92);
      } else {
        whiteP.rect(mx + x * cw, my + y * ch, cw * 0.88, ch * 0.88);
      }
    }
    // Ant head beacon
    ctx.fillStyle = pal.accent;
    ctx.fillRect(mx + x * cw - 4 * s, my + y * ch - 4 * s, cw + 8 * s, ch + 8 * s);
  }
  ctx.fillStyle = pal.fgHigh;
  ctx.fill(whiteP);
  ctx.fillStyle = pal.accent;
  ctx.fill(redP);
}

/** 262 — Petri Token Dance: bipartite concurrency net firing red tokens across bars */
export function drawPetriTokenNet(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const places = Math.round(5 + complexity * 2);
  const transitions = places - 1;
  const px = (i: number) => mx + ((i + 0.5) / places) * w;

  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1.4, 2.0 * s);

  for (let i = 0; i < places; i++) {
    const x = px(i);
    const sp = specAt(frame, i / places);
    for (let row = 0; row < 2; row++) {
      const y = my + h * (row === 0 ? 0.3 : 0.7);
      const r = Math.min(w / places * 0.26, 32 * s) * vectorScale * (0.88 + sp * 0.26 + frame.subPulse * 0.14);

      // Connect to transition bars
      if (i < transitions) {
        const tx = (px(i) + px(i + 1)) * 0.5;
        const ty = my + h * 0.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(tx, ty);
        ctx.lineTo(px(i + 1), my + h * (row === 0 ? 0.7 : 0.3));
        ctx.stroke();

        // Moving token dot
        const u = (phase * 1.4 + i * 0.28 + row * 0.5) % 1;
        const mxP = u < 0.5 ? x + (tx - x) * (u * 2) : tx + (px(i + 1) - tx) * ((u - 0.5) * 2);
        const myP = u < 0.5 ? y + (ty - y) * (u * 2) : ty + (my + h * (row === 0 ? 0.7 : 0.3) - ty) * ((u - 0.5) * 2);
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.arc(mxP, myP, 6 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Place circle
      ctx.fillStyle = pal.bg;
      ctx.strokeStyle = sp > 0.48 ? pal.accent : pal.fgHigh;
      ctx.lineWidth = Math.max(2, 3 * s);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Token count pips inside place
      const pips = Math.max(1, Math.min(4, Math.round(1 + sp * 3)));
      ctx.fillStyle = sp > 0.48 ? pal.accent : pal.fgHigh;
      for (let k = 0; k < pips; k++) {
        const pa = (k / pips) * Math.PI * 2 + phase;
        ctx.beginPath();
        ctx.arc(x + Math.cos(pa) * r * 0.42, y + Math.sin(pa) * r * 0.42, 4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Central transition firing bars
  for (let i = 0; i < transitions; i++) {
    const tx = (px(i) + px(i + 1)) * 0.5;
    const hot = frame.subPulse > 0.45 && (i + Math.floor(phase * 2)) % 2 === 0;
    ctx.fillStyle = hot ? pal.accent : pal.fgHigh;
    ctx.fillRect(tx - 5 * s, my + h * 0.5 - 32 * s, 10 * s, 64 * s);
  }
}

/** 263 — BNF Railroad Syntax tracks switching live token marbles through red gates */
export function drawBnfRailroadSyntax(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const lanes = Math.max(4, Math.round((5 + complexity * 4) / Math.max(0.65, vectorScale)));
  const gap = h / (lanes + 1);

  for (let i = 0; i < lanes; i++) {
    const y = my + (i + 1) * gap;
    const sp = specAt(frame, i / lanes);
    const loopW = w * (0.18 + sp * 0.34 + frame.subPulse * 0.1);
    const lx = mx + w * (0.14 + (((i * 0.17) + frame.bytePulse * 0.08) % 0.48));
    const hot = sp > 0.44 || (frame.clickPulse > 0.48 && i % 2 === 0);

    ctx.strokeStyle = pal.fgHigh;
    ctx.lineWidth = Math.max(1.6, 2.4 * s);
    ctx.beginPath();
    ctx.moveTo(mx, y);
    ctx.lineTo(mx + w, y);
    // Branch bypass loop
    ctx.moveTo(lx, y);
    ctx.lineTo(lx + 18 * s, y - gap * 0.44);
    ctx.lineTo(lx + loopW - 18 * s, y - gap * 0.44);
    ctx.lineTo(lx + loopW, y);
    ctx.stroke();

    // Terminal rule box on main rail
    ctx.fillStyle = hot ? pal.accent : pal.bg;
    ctx.strokeStyle = hot ? pal.accent : pal.fgHigh;
    ctx.fillRect(lx + loopW * 0.3, y - 12 * s, loopW * 0.4, 24 * s);
    ctx.strokeRect(lx + loopW * 0.3, y - 12 * s, loopW * 0.4, 24 * s);

    // Moving marble token along rail
    const u = ((phase * (0.32 + i * 0.06)) % 1);
    const mxP = mx + u * w;
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(mxP, y - (u > (lx - mx) / w && u < (lx + loopW - mx) / w && hot ? gap * 0.44 : 0), 6.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** 264 — CA Drum Cylinder: 3D wrapped elementary cellular automaton spinning on beat */
export function drawElementaryRuleCylinder(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, patch, vectorScale } = rc;
  const cx = mx + w * 0.5;
  const cy = my + h * 0.5;
  const radX = Math.min(w * 0.33, 300 * s) * vectorScale * (0.94 + frame.subPulse * 0.12);
  const cylH = h * 0.66 * vectorScale;
  const cols = 32;
  const rows = 20;
  const rule = (patch.visual.automataRule || 110) ^ (frame.bytePulse > 0.55 ? 18 : 0);

  let state = new Uint8Array(cols);
  state[Math.floor(cols * 0.5)] = 1;
  state[Math.floor(cols * 0.25)] = 1;

  for (let r = 0; r < rows; r++) {
    const y = cy - cylH * 0.5 + (r / rows) * cylH;
    const ch = (cylH / rows) * 0.86;
    for (let c = 0; c < cols; c++) {
      const ang = (c / cols) * Math.PI * 2 + phase * 0.55 + frame.phaseCorrelation * 0.35;
      const z = Math.sin(ang);
      if (z < -0.15) continue;
      if (state[c] === 1) {
        const x = cx + Math.cos(ang) * radX;
        const cw = Math.max(2, (radX * 2 * Math.PI) / cols * (0.45 + z * 0.5));
        ctx.fillStyle = r === Math.floor(phase * 6) % rows || (frame.bytePulse > 0.35 && c % 4 === 0) || frame.subPulse > 0.62 ? pal.accent : pal.fgHigh;
        ctx.fillRect(x - cw * 0.5, y, cw, ch);
      }
    }
    const next = new Uint8Array(cols);
    for (let c = 0; c < cols; c++) {
      const pat = (state[(c + cols - 1) % cols] << 2) | (state[c] << 1) | state[(c + 1) % cols];
      next[c] = (rule >> pat) & 1;
    }
    state = next;
  }
}

/** 265 — Artin 6-Braid: mathematical 6-strand over/under crossings weaving on beats */
export function drawBraidGroupDance(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, complexity, vectorScale } = rc;
  const strands = 6;
  const segs = Math.round(7 + complexity * 5);
  const segW = w / segs;
  const ys = (idx: number) => my + h * (0.5 + (((idx + 1) / (strands + 1)) - 0.5) * Math.min(1, vectorScale * 0.96));
  const order = [0, 1, 2, 3, 4, 5];

  for (let seg = 0; seg < segs; seg++) {
    const x0 = mx + seg * segW;
    const x1 = x0 + segW;
    const swapA = (seg + Math.floor(phase * 1.6 + frame.bytePulse * 2)) % (strands - 1);
    const swapB = swapA + 1;
    const sp = specAt(frame, seg / segs);
    const wv = waveAt(frame.leftTime, seg / segs) * (18 + frame.subPulse * 22) * s;

    for (let i = 0; i < strands; i++) {
      const cur = order[i];
      const next = i === swapA ? order[swapB] : i === swapB ? order[swapA] : cur;
      const y0 = ys(i) + wv;
      const y1 = ys(i === swapA ? swapB : i === swapB ? swapA : i) + wv;
      const isOver = i === swapA;
      const hot = isOver && (sp > 0.45 || frame.clickPulse > 0.45);

      if (isOver) {
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = Math.max(8, 16 * s);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x0 + segW * 0.5, y0, x0 + segW * 0.5, y1, x1, y1);
        ctx.stroke();
      }
      ctx.strokeStyle = hot || next === 0 ? pal.accent : pal.fgHigh;
      ctx.lineWidth = Math.max(3, (isOver ? 7.5 : 4.5) * s);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(x0 + segW * 0.5, y0, x0 + segW * 0.5, y1, x1, y1);
      ctx.stroke();
    }
    const tmp = order[swapA];
    order[swapA] = order[swapB];
    order[swapB] = tmp;

    // Generator marker tick at swap midpoint
    ctx.fillStyle = pal.accent;
    ctx.fillRect(x0 + segW * 0.5 - 2 * s, my + 8 * s, 4 * s, 12 * s);
  }
}

/** 266 — Sorting Network: live comparator dance swapping FFT bars across red gates */
export function drawSortingNetworkBars(rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h, frame, phase, pal, s, vectorScale, energyFlux } = rc;
  const wires = 16;
  const stages = 14;
  const wireY = (i: number) => my + h * (0.5 + (((i + 0.7) / (wires + 0.4)) - 0.5) * Math.min(1, vectorScale * 0.96));
  const vals = Array.from({ length: wires }, (_, i) => specAt(frame, (i / wires) * 0.85));

  // Horizontal wire rails
  ctx.strokeStyle = pal.fg;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.beginPath();
  for (let i = 0; i < wires; i++) {
    ctx.moveTo(mx, wireY(i));
    ctx.lineTo(mx + w, wireY(i));
  }
  ctx.stroke();

  // Odd-even comparator stages with live red swap gates
  const activeStage = Math.floor((phase * 4.5 + frame.subPulse * 3 + energyFlux * 2) % stages);
  for (let st = 0; st < stages; st++) {
    const x = mx + ((st + 0.5) / stages) * w;
    const start = st % 2;
    for (let i = start; i < wires - 1; i += 2) {
      const swap = vals[i] < vals[i + 1];
      if (swap) {
        const tmp = vals[i]; vals[i] = vals[i + 1]; vals[i + 1] = tmp;
      }
      const hot = st === activeStage || (swap && (st < activeStage || frame.clickPulse > 0.45));
      ctx.strokeStyle = hot ? pal.accent : pal.fgHigh;
      ctx.lineWidth = Math.max(1.4, (hot ? 3.2 : 1.6) * s);
      ctx.beginPath();
      ctx.moveTo(x, wireY(i));
      ctx.lineTo(x, wireY(i + 1));
      ctx.stroke();
      ctx.fillStyle = hot ? pal.accent : pal.fgHigh;
      const r = (hot ? 5 : 3.2) * s;
      ctx.fillRect(x - r, wireY(i) - r, r * 2, r * 2);
      ctx.fillRect(x - r, wireY(i + 1) - r, r * 2, r * 2);
    }
  }

  // Output sorted bars on right gutter
  for (let i = 0; i < wires; i++) {
    const bw = Math.max(8, vals[i] * w * 0.08);
    ctx.fillStyle = i < 3 ? pal.accent : pal.fgHigh;
    ctx.fillRect(mx + w - bw, wireY(i) - 5 * s, bw, 10 * s);
  }
}
