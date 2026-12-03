// Asteroid Turret (SPEC §5.1): canvas grid, type a firing angle; Offset and Shield modes.
import { h, mount, btn } from '../ui/dom.js';
import { G, now, markDirty, save, setProblem, difficulty, pending, clearPending } from '../game.js';
import { viewTitle } from '../ui/layout.js';
import { keypad } from '../ui/problem.js';
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';
import { generate } from '../problems/registry.js';
import { parseNumber, gradeMinigame, angleDiff, clamp } from '../systems/grading.js';
import { recordSolve } from '../systems/mastery.js';
import { addXp } from '../systems/jobs.js';
import { add } from '../systems/inventory.js';
import { gearBonus } from '../systems/stats.js';
import { manualMult } from '../systems/modifiers.js';
import { conceptBuff } from '../systems/buffs.js';
import { angleOf } from '../problems/vec-angle.js';
import { fmtNum, pct } from '../format.js';
import { masteryPanel } from '../ui/widgets.js';
import { maybeConcept } from '../ui/concept.js';
import { openManualModal } from '../ui/boss.js';
import { unitsButton } from '../ui/units.js';
import { toast } from '../ui/modal.js';

const DEG = Math.PI / 180;
export function fieldUnlocked(s, key) { return B.engines[s.pod.engine].tier >= B.fields[key].engine; }
// probabilistic rounding so fractional bonuses still pay out on average
function probRound(x, rng) { const f = Math.floor(x); return f + (rng.chance(x - f) ? 1 : 0); }

export const turretView = {
  render(root) {
    const s0 = G.state;
    let rocks = [], turret = { x: 0, y: 0 }, target = null, laser = null, msg = null, raf = 0, shieldP = null, shieldAt = 0;
    const body = h('div');
    root.append(viewTitle('turret', '☄️ Point Defense', h('span.small.dim', 'Security · vec-angle, vec-components, vec-add, dot-product')), body);
    const canvas = h('canvas.game', { width: 640, height: 640 });
    const ctx = canvas.getContext('2d');
    const angIn = h('input.ans', { type: 'text', inputmode: 'decimal', placeholder: 'angle °', autocomplete: 'off' });
    const rngIn = h('input.ans', { type: 'text', inputmode: 'decimal', placeholder: 'range m (optional)', autocomplete: 'off' });
    const msgEl = h('div');
    const mode = () => s0.turret.mode;

    function newWave() {
      const t = now(), R = B.turret.fieldRadius;
      turret = mode() === 'offset' ? { x: G.rng.int(-150, 150), y: G.rng.int(-150, 150) } : { x: 0, y: 0 };
      rocks = [];
      for (let i = 0; i < B.turret.asteroidsPerWave; i++) {
        let x, y, tries = 0;
        do { x = G.rng.int(-R + 30, R - 30); y = G.rng.int(-R + 30, R - 30); tries++; }
        while ((Math.hypot(x - turret.x, y - turret.y) < B.turret.minDist || rocks.some(r => Math.hypot(r.x - x, r.y - y) < 90)) && tries < 200);
        rocks.push({ id: i, x, y, r: G.rng.int(B.turret.rockRadius[0], B.turret.rockRadius[1]), spawn: t + i * 1500, drift: null });
      }
      target = null; pickTarget();
    }
    const alive = () => rocks.filter(r => r.spawn <= now() && now() - r.spawn < B.turret.lifetimeMs && !r.dead);
    function problemFor(r) {
      return mode() === 'offset'
        ? generate('vec-add', G.rng, 2, { mode: 'aim', turret: { x: turret.x, y: turret.y }, target: { x: Math.round(r.x), y: Math.round(r.y) } })
        : generate('vec-angle', G.rng, 2, { x: Math.round(r.x - turret.x) || 1, y: Math.round(r.y - turret.y) || 1 });
    }
    function pickTarget(r) {
      const a = alive();
      if (r) target = r; else if (!target || !a.includes(target)) target = a[0] ?? null;
      if (target) {
        target.p = problemFor(target);
        if (B.fields[s0.turret.field].drift && !target.drift) { const d = G.rng.float(0, 360) * DEG; target.drift = { vx: Math.cos(d) * B.turret.deepDriftSpeed, vy: Math.sin(d) * B.turret.deepDriftSpeed, t: now() }; }
      }
      setProblem(target?.p ?? null);
    }
    function fire(angStr, rangeStr) {
      const s = G.state;
      const a = parseNumber(angStr);
      if (a === null) { toast('Type an angle in degrees.', 'bad'); return null; }
      const live = alive();
      if (!live.length) return null;
      // which rock would the laser hit? smallest angular error among those inside their window
      const win = 1 + gearBonus(s, 'turretWindow');
      let best = null;
      for (const r of live) {
        const dx = r.x - turret.x, dy = r.y - turret.y, dist = Math.hypot(dx, dy);
        const err = angleDiff(a, angleOf(dx, dy)), rad = Math.atan(r.r / dist) / DEG * win;
        if (!best || err - rad < best.err - best.rad) best = { r, err, rad, dist };
      }
      const intended = target && live.includes(target) ? target : best.r;
      const idx = intended;
      const di = { x: idx.x - turret.x, y: idx.y - turret.y };
      const errI = angleDiff(a, angleOf(di.x, di.y));
      const type = mode() === 'offset' ? 'vec-add' : 'vec-angle';
      const acc = clamp(1 - errI / B.turret.tolDeg, 0, 1);
      recordSolve(s, type, acc, (now() - Math.max(idx.spawn, idx.targetAt ?? 0)) / 1000, now());
      const mm = manualMult(s, type);
      laser = { a, until: performance.now() + 500, hit: best.err <= best.rad };
      if (best.err <= best.rad) {
        const r = best.r; r.dead = true;
        const field = B.fields[s.turret.field];
        let ore = B.turret.oreBase, focus = false;
        const rv = parseNumber(rangeStr);
        if (rv !== null && rangeStr.trim()) {
          const re = Math.abs(rv - best.dist) / best.dist;
          focus = re <= B.turret.rangeTol;
          recordSolve(s, 'vec-components', clamp(1 - re / (B.turret.rangeTol * 3), 0, 1), (now() - r.spawn) / 1000, now());
          if (focus) ore *= 2;
        }
        const fast = now() - r.spawn <= B.turret.fastHitMs;
        if (fast) ore += B.turret.fastHitBonus;
        ore *= (1 + gearBonus(s, 'turretOre') + gearBonus(s, 'oreYield')) * (1 + conceptBuff(s, 'turret', now())) * mm.reward;
        const n = Math.max(mm.reward < 1 ? 0 : 1, probRound(ore, G.rng));
        const oreId = G.rng.weighted(Object.entries(field.ore))[0];
        if (n) add(s, oreId, n, { log: oreId === 'exotic_matter' });
        let comet = false;
        if (field.drift && r.drift && G.rng.chance(B.turret.cometHeartChance)) { add(s, 'comet_heart', 1); comet = true; }
        addXp(s, 'turret', Math.round(B.turret.xpPerHit * (0.5 + acc / 2) * mm.xp));
        msg = h('div.result.good', `HIT! +${n} ${itemDef(oreId).icon} ${itemDef(oreId).name}${focus ? ' (range focus ×2)' : ''}${fast ? ' (fast hit +1)' : ''}. Aim error ${fmtNum(best.err, 3)}° (window ±${fmtNum(best.rad, 3)}°).`, comet ? h('b.rare', ' COMET HEART!') : '');
      } else {
        addXp(s, 'turret', B.turret.xpPerMiss * mm.xp);
        msg = h('div.result.bad', `Miss. You fired at ${fmtNum(a, 4)}°; the target was at ${fmtNum(angleOf(di.x, di.y), 4)}° (window ±${fmtNum(Math.atan(idx.r / Math.hypot(di.x, di.y)) / DEG * win, 3)}°).`);
      }
      mount(msgEl, msg);
      angIn.value = ''; rngIn.value = '';
      if (!alive().length && rocks.every(r => r.dead || now() - r.spawn >= B.turret.lifetimeMs || r.spawn <= now())) { /* wave continues until timers expire */ }
      pickTarget();
      markDirty('inv', 'side'); save();
      maybeConcept('turret');
      return best.err <= best.rad;
    }
    // ---- drawing ----
    const W = 640, R = B.turret.fieldRadius, sc = W / (2 * R);
    const X = x => W / 2 + x * sc, Y = y => W / 2 - y * sc;
    function draw() {
      const t = now();
      for (const r of rocks) if (r.drift && !r.dead) { const dt = (t - r.drift.t) / 1000; r.x += r.drift.vx * dt; r.y += r.drift.vy * dt; r.drift.t = t; }
      if (target?.drift && target.p) { const np = problemFor(target); if (np.prompt !== target.p.prompt) { target.p = np; setProblem(np); } }
      ctx.fillStyle = '#050318'; ctx.fillRect(0, 0, W, W);
      ctx.strokeStyle = '#1c1650'; ctx.lineWidth = 1; ctx.font = 'bold 19px Verdana, sans-serif'; ctx.fillStyle = '#a0a6e0';
      for (let g = -R; g <= R; g += 100) {
        ctx.beginPath(); ctx.moveTo(X(g), 0); ctx.lineTo(X(g), W); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, Y(g)); ctx.lineTo(W, Y(g)); ctx.stroke();
        if (g !== 0 && g !== R && g !== -R) { ctx.fillText(String(g), X(g) + 3, Y(0) + 21); ctx.fillText(String(g), X(0) + 3, Y(g) - 2); }
      }
      ctx.strokeStyle = '#6a7cff'; ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(W, Y(0)); ctx.moveTo(X(0), 0); ctx.lineTo(X(0), W); ctx.stroke();
      ctx.fillStyle = '#c3caff'; ctx.fillText('+x (m)', W - 82, Y(0) - 8); ctx.fillText('+y (m)', X(0) + 6, 20);
      // station centre & turret
      ctx.fillStyle = '#3fd0ff'; ctx.fillRect(X(0) - 4, Y(0) - 4, 8, 8);
      ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(X(turret.x), Y(turret.y), 6, 0, 2 * Math.PI); ctx.fill();
      if (mode() === 'offset') { ctx.fillStyle = '#ff4d6d'; ctx.fillText(`turret (${turret.x}, ${turret.y})`, X(turret.x) + 8, Y(turret.y) + 22); }
      for (const r of rocks) {
        if (r.dead || r.spawn > t) continue;
        const age = t - r.spawn, left = B.turret.lifetimeMs - age;
        if (left <= 0) continue;
        ctx.globalAlpha = left < 3000 ? left / 3000 : 1;
        ctx.fillStyle = r === target ? '#ffe83d' : '#d9a066';
        ctx.beginPath(); ctx.arc(X(r.x), Y(r.y), Math.max(3, r.r * sc), 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = r === target ? '#ffe83d' : '#ffffff';
        const l1 = `(${Math.round(r.x)}, ${Math.round(r.y)}) m`, l2 = `r=${r.r} · ${Math.ceil(left / 1000)}s`;
        const lw = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width), off = r.r * sc + 4;
        const lx = X(r.x) + off + lw > W ? X(r.x) - off - lw : X(r.x) + off; // flip labels left near the right edge
        ctx.fillText(l1, lx, Y(r.y) - 6);
        ctx.fillStyle = '#a0a6e0'; ctx.fillText(l2, lx, Y(r.y) + 18);
        ctx.globalAlpha = 1;
      }
      if (laser && performance.now() < laser.until) {
        ctx.strokeStyle = laser.hit ? '#6dff4a' : '#ff4d6d'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(X(turret.x), Y(turret.y));
        ctx.lineTo(X(turret.x + Math.cos(laser.a * DEG) * 2000), Y(turret.y + Math.sin(laser.a * DEG) * 2000)); ctx.stroke();
      }
      if (rocks.every(r => r.dead || t - r.spawn >= B.turret.lifetimeMs)) newWave();
      else if (target && !alive().includes(target)) pickTarget();
      raf = requestAnimationFrame(draw);
    }
    canvas.addEventListener('click', e => {
      const b = canvas.getBoundingClientRect();
      const x = ((e.clientX - b.left) / b.width * W - W / 2) / sc, y = -((e.clientY - b.top) / b.height * W - W / 2) / sc;
      let best = null, bd = Infinity;
      for (const r of alive()) { const d = Math.hypot(r.x - x, r.y - y); if (d < bd) { bd = d; best = r; } }
      if (best && bd < 80) { best.targetAt = now(); pickTarget(best); }
    });
    const onKey = e => { if (e.key === 'Enter' && (e.target === angIn || e.target === rngIn)) { e.preventDefault(); fire(angIn.value, rngIn.value); angIn.focus(); } };
    angIn.addEventListener('keydown', onKey); rngIn.addEventListener('keydown', onKey);

    // ---- shield calibration ----
    function newShield() { ({ p: shieldP, at: shieldAt } = pending('shield', () => ({ p: generate('dot-product', G.rng, 2, { mode: 'proj' }), at: now() }))); setProblem(shieldP); }
    function shieldSubmit(v) {
      const s = G.state;
      const g = gradeMinigame(shieldP, v);
      if (!g.valid) { toast('Enter a number.', 'bad'); return; }
      clearPending('shield');
      recordSolve(s, 'dot-product', g.accuracy, (now() - shieldAt) / 1000, now());
      const mm = manualMult(s, 'dot-product');
      let line;
      if (g.accuracy > 0) {
        const n = Math.max(1, probRound(B.turret.shieldCoolant * (1 + conceptBuff(s, 'turret', now())) * mm.reward, G.rng));
        add(s, 'coolant', n);
        const crate = G.rng.chance(B.turret.shieldCrateChance);
        if (crate) add(s, 'salvage_crate', 1, { log: true });
        addXp(s, 'turret', Math.round(B.turret.shieldXp * g.accuracy * mm.xp));
        line = h('div.result.good', `Shield held (${pct(g.accuracy)} accuracy). +${n} 🧪 coolant${crate ? ', +1 📦 salvage crate' : ''}. Correct: ${fmtNum(shieldP.answer, 4)} m/s.`);
      } else { addXp(s, 'turret', 1); line = h('div.result.bad', `The debris got through. Correct: ${fmtNum(shieldP.answer, 4)} m/s.`, h('ol.steps', shieldP.steps.map(x => h('li', x)))); }
      newShield(); markDirty('inv', 'side'); save(); layout(line);
      maybeConcept('turret');
    }
    function drawShield(c) {
      const k = c.getContext('2d'), S = 320, m = S / 2;
      k.fillStyle = '#050318'; k.fillRect(0, 0, S, S);
      k.strokeStyle = '#1c1650'; for (let g = 0; g <= S; g += 40) { k.beginPath(); k.moveTo(g, 0); k.lineTo(g, S); k.moveTo(0, g); k.lineTo(S, g); k.stroke(); }
      const { vx, vy, th } = shieldP.params, sc2 = 1.6;
      const nx = Math.cos(th * DEG), ny = Math.sin(th * DEG);
      k.strokeStyle = '#3fd0ff'; k.lineWidth = 6; k.beginPath(); k.moveTo(m - ny * 100, m + nx * 100); k.lineTo(m + ny * 100, m - nx * 100); k.stroke();
      k.lineWidth = 2; k.strokeStyle = '#d27bff'; k.beginPath(); k.moveTo(m, m); k.lineTo(m + nx * 60, m - ny * 60); k.stroke(); k.fillStyle = '#d27bff'; k.fillText('n̂', m + nx * 66, m - ny * 66);
      k.strokeStyle = '#ffb21f'; k.beginPath(); k.moveTo(m, m); k.lineTo(m + vx * sc2, m - vy * sc2); k.stroke(); k.fillStyle = '#ffb21f'; k.fillText('v', m + vx * sc2 + 4, m - vy * sc2);
    }
    function layout(extra) {
      const s = G.state;
      const fieldSel = h('select', { on: { change: e => { s.turret.field = e.target.value; save(); newWave(); layout(); } } },
        Object.entries(B.fields).map(([k, f]) => h('option', { value: k, selected: s.turret.field === k, disabled: !fieldUnlocked(s, k) }, `${f.name}${fieldUnlocked(s, k) ? '' : ` (needs Pod Engine Mk ${['I', 'II', 'III'][f.engine - 1]})`}`)));
      const modes = [['basic', 'Basic', true], ['offset', 'Offset Turret', !!s.unlocks.offsetTurret], ['shield', 'Shield Calibration', !!s.unlocks.shield]];
      const modeSel = h('select', { on: { change: e => { s.turret.mode = e.target.value; save(); if (mode() === 'shield') newShield(); else newWave(); layout(); } } },
        modes.map(([k, l, ok]) => h('option', { value: k, selected: mode() === k, disabled: !ok }, ok ? l : `${l} (locked)`)));
      const types = mode() === 'shield' ? ['dot-product'] : mode() === 'offset' ? ['vec-add', 'vec-components'] : ['vec-angle', 'vec-components'];
      const top = h('div.panel.row', h('span', 'Field:'), fieldSel, h('span', 'Mode:'), modeSel,
        btn('📚 Manual', () => openManualModal(types[0]), 'small'), unitsButton(mode() === 'shield' ? ['m/s'] : ['°', 'm']));
      if (mode() === 'shield') {
        cancelAnimationFrame(raf);
        if (!shieldP) newShield();
        const c = h('canvas.game', { width: 320, height: 320, style: { maxWidth: '320px' } });
        const inp = h('input.ans', { type: 'text', inputmode: 'decimal', placeholder: 'v · n̂', autocomplete: 'off' });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); shieldSubmit(inp.value); } });
        mount(body, top, h('div.panel', h('div.row', { style: { alignItems: 'flex-start' } }, c,
          h('div.col', { style: { flex: 1, minWidth: '240px' } }, h('div.prompt', shieldP.prompt), h('div.row', inp, h('span.unit', 'm/s'), btn('Calibrate', () => shieldSubmit(inp.value), 'primary')),
            h('div.small.dim', `Within ${B.turret.shieldTol * 100}% protects the station: coolant, plus a ${B.turret.shieldCrateChance * 100}% salvage crate chance.`), extra))),
          masteryPanel(types, 'turret'));
        drawShield(c); setTimeout(() => inp.focus(), 0);
        return;
      }
      mount(body, top, h('div.panel', h('div.row', { style: { alignItems: 'flex-start' } }, h('div', { style: { flex: '1 1 400px', maxWidth: '640px' } }, canvas),
        h('div.col', { style: { flex: '1 1 220px' } },
          h('div.small.dim', mode() === 'offset' ? 'Coordinates are relative to the station centre (blue). Your turret (red) is offset: aim along target − turret.' : 'Turret at the origin. Angles are degrees counter-clockwise from +x.'),
          h('div.small.dim', 'Click a rock to target it (yellow). Hit window = atan(r / distance). Range within 5% doubles the ore. Hits within 6 s of spawning give +1 ore.'),
          h('label', 'Angle (°)'), angIn, h('label', 'Range (m, optional)'), rngIn,
          btn('FIRE (Enter)', () => { fire(angIn.value, rngIn.value); angIn.focus(); }, 'danger'),
          keypad(() => document.activeElement === rngIn ? rngIn : angIn, () => { fire(angIn.value, rngIn.value); angIn.focus(); }), msgEl))),
        masteryPanel(types, 'turret'));
      if (extra) mount(msgEl, extra);
      cancelAnimationFrame(raf); raf = requestAnimationFrame(draw);
      setTimeout(() => angIn.focus(), 0);
    }
    if (!fieldUnlocked(s0, s0.turret.field)) s0.turret.field = 'near';
    if (s0.turret.mode === 'offset' && !s0.unlocks.offsetTurret || s0.turret.mode === 'shield' && !s0.unlocks.shield) s0.turret.mode = 'basic';
    if (mode() !== 'shield') newWave();
    layout();
    return {
      destroy() { cancelAnimationFrame(raf); },
      autoplay() {
        if (mode() === 'shield') { shieldSubmit(String(shieldP.answer)); return true; }
        // wait for a live rock: force-spawn all now
        for (const r of rocks) r.spawn = Math.min(r.spawn, now());
        pickTarget();
        if (!target) { newWave(); for (const r of rocks) r.spawn = now(); pickTarget(); }
        const r = target; const d = Math.hypot(r.x - turret.x, r.y - turret.y);
        return fire(String(angleOf(r.x - turret.x, r.y - turret.y)), String(d));
      },
    };
  },
};
