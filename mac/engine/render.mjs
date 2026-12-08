#!/usr/bin/env node
// render.mjs — story file -> mp4 (1920x1080, 30 fps, h264 + AAC). Long-form ready: parallel chunked encoding.
//   node render.mjs <story.mjs> [--out x.mp4] [--workers N] [--preview] [--scale 0.5]
//        [--sheet [everyNframes]] [--stills 1.5,4,7.2] [--from s] [--to s] [--no-audio] [--timeline]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import * as core from './core.mjs';
import * as draw from './draw.mjs';
import * as anim from './anim.mjs';
import * as props from './props.mjs';
import * as map from './map.mjs';
import { panda, cameo, POSES, EXPRS, HELD } from './panda.mjs';
import * as P3D from './panda3d.mjs';   // v1.14.1: the 3D Pancho (generated from panda.mjs by tools/build_panda3d.py)
import { SETS, setNoiseTile } from './sets.mjs';
import { CAP, layout, drawCaption, autoDur, plain } from './captions.mjs';
import { renderThumbnails, TK } from './thumbs.mjs';
import { outroOverlay } from './outro.mjs';
import * as scene3d from './scenes3d.mjs';

const { clamp, lerp, ease, track, noise1, rgba, TAU } = core;
export const K = { scene3d, ...core, ...draw, ...props, el: anim.el, panda, cameo, POSES, EXPRS, HELD, SETS, CAP, TK, panel3d: props.panel3d, factInsert: props.factInsert, banner3d: props.banner3d, evidence: props.evidence, flagBadge: props.flagBadge, world: map.world, face: map.face, grada: map.grada, country: map.country, countries: map.countries, MAPPAL: map.MAPPAL, FACE_EXPRS: map.FACE_EXPRS };
// every element remembers which K factory made it (frame QA names it: "tag", "card", "headline" …)
{ const tagMaker = (r, name) => { if (r && typeof r === 'object') { if (Array.isArray(r)) r.forEach(x => tagMaker(x, name)); else if (r._el && !r.maker) r.maker = name; } return r; };
  for (const [name, fn] of Object.entries(K)) if (typeof fn === 'function' && /^[a-z]/.test(name) && !['el', 'world'].includes(name)) K[name] = (...a) => tagMaker(fn(...a), name); }
await map.preloadFlags();

// ---------------- CLI ----------------
const argv = process.argv.slice(2);
const flag = (n, d) => { const i = argv.indexOf('--' + n); if (i < 0) return d; const v = argv[i + 1]; return v === undefined || v.startsWith('--') ? true : v; };
const storyPath = path.resolve(argv.find(a => !a.startsWith('--') && /\.m?js$/.test(a)) || '');
if (!fs.existsSync(storyPath)) { console.error('usage: node render.mjs <story.mjs> [--sheet] [--stills t1,t2] [--preview] [--workers N] [--out x.mp4]'); process.exit(1); }
const ENGINE = path.dirname(fileURLToPath(import.meta.url));
let FFMPEG = process.env.FFMPEG; if (!FFMPEG) { try { FFMPEG = (await import('ffmpeg-static')).default; } catch { } } if (!FFMPEG || !fs.existsSync(FFMPEG)) FFMPEG = 'ffmpeg';
const PY = process.env.PANDA_PY || [path.join(os.homedir(), 'panda-videos/.venv/bin/python'), path.join(ENGINE, '../.venv/bin/python')].find(p => fs.existsSync(p)) || 'python3';

const mod = await import(pathToFileURL(storyPath).href);
const story = typeof mod.default === 'function' ? mod.default(K) : mod.default;
const slug = story.slug || path.basename(storyPath).replace(/\.m?js$/, '');
// v1.13: the New Year theme is a yes/no the user answers for every episode (SKILL.md asks it). It must be set explicitly.
if (story.newYear !== true && story.newYear !== false) { if (!flag('worker', null)) console.error('[lint] story.newYear is not set: ask the user "¿Tema de Año Nuevo? (sí / no)" and set newYear: true | false in the story.'); if (!flag('worker', null) && !flag('timeline') && !flag('qa')) process.exit(1); }
core.THEME.newYear = story.newYear === true;
// faceHats: 'winter' (New Year idea: santa / beanie / ushanka) | 'party' | fn(key) => hat | undefined — per-face `hat` always wins
if (story.faceHats) { const H = { winter: ['santa', 'beanie', 'ushanka'], party: ['party', 'santa', 'crown'] }[story.faceHats]; globalThis.__PANDA_FACEHATS = typeof story.faceHats === 'function' ? story.faceHats : H ? (k => H[[...String(k)].reduce((a, ch) => a + ch.charCodeAt(0), 0) % H.length]) : null; }

const PACE = story.pace ?? 'tight';        // 'tight' (default): no dead air — long holds, pauses and slow starts are clamped
const TIGHT = PACE !== 'relaxed';
const LIVELY = (story.dynamics ?? 'lively') !== 'calm'; globalThis.__PANDA_LIVELY = LIVELY;   // 'lively' (default): auto push-ins, punch-ins on '!', Pancho gestures while talking
anim.setEntrances(story.entrances ?? 'vary');   // un-specified entrances vary across a premium set (flip, rise, whoosh, swing…)
const outDir = path.resolve(path.dirname(storyPath), 'out'); fs.mkdirSync(outDir, { recursive: true });
const preview = !!flag('preview');
const sample = !!flag('sample');   // v1.13: 480p sample for approval (fast), then the 4K final render
// output resolution: 4K by default (2× the 1080p stage, sharp flags/text); story.resolution '1080p' | '1440p' | '2160p'; --scale overrides
const RES = { '1080p': 1, '1440p': 4 / 3, '2160p': 2, '4k': 2 };
const scale = Number(flag('scale', sample ? 480 / 1080 : preview ? 0.5 : (RES[String(story.resolution ?? '2160p').toLowerCase()] ?? 2)));
const W = Math.round(1920 * scale / 2) * 2, H = Math.round(1080 * scale / 2) * 2, k = H / 1080;
const FPS = 30;
const isWorker = flag('worker', null) !== null;

// ---------------- voice (optional) ----------------
// The user's recordings go in <story dir>/voice_takes/ — any names, any number of lines per file, flat or one folder per
// speaker (or files named by id: L012.wav, "L024-L031.mp3"). voice_split.py transcribes and force-aligns every take,
// cuts it between words (seamless crossfade joins where the words run together, cuts in the silence where there is a real
// pause) and writes <story dir>/voice/Lxxx.wav + _flow.json (the take's own rhythm). It re-runs whenever a take is newer.
// Ready-made per-line files can also be dropped straight into voice/ (L001.wav …). voice_prep.py then levels them.
const voiceDir = path.resolve(String(flag('voice', path.join(path.dirname(storyPath), 'voice'))));
const takesDir = path.resolve(String(flag('takes', path.join(path.dirname(storyPath), 'voice_takes'))));
const voiceOut = path.join(outDir, 'voice');
// the voice line list is an internal file (no script files for the user since v1.13); legacy name still read
const SCRIPT_CSV = (() => { const legacy = path.join(outDir, `${slug}_guion_voz.csv`); return fs.existsSync(legacy) && !fs.existsSync(path.join(outDir, '.voice_lines.csv')) ? legacy : path.join(outDir, '.voice_lines.csv'); })();
const AUDIO_RE = /\.(wav|mp3|m4a|aac|flac|ogg|aiff?|caf|webm|mp4|mov)$/i;
const newestAudio = dir => { let m = 0; const walk = d => { for (const f of fs.readdirSync(d)) { if (f.startsWith('.')) continue; const p = path.join(d, f); const st = fs.statSync(p); if (st.isDirectory()) walk(p); else if (AUDIO_RE.test(f)) m = Math.max(m, st.mtimeMs); } }; walk(dir); return m; };
let VOICE = {};
if (!isWorker && !flag('no-voice') && fs.existsSync(takesDir) && newestAudio(takesDir) > 0) {
  const scriptCsv = SCRIPT_CSV;
  const stamp = path.join(voiceDir, '_flow.json');
  if (!fs.existsSync(scriptCsv)) { console.error(`[voice] ${scriptCsv} not found: run once without voice (or with --no-voice) to export the script first.`); process.exit(1); }
  if (flag('resplit') || !fs.existsSync(stamp) || newestAudio(takesDir) > fs.statSync(stamp).mtimeMs) {
    const VPY = process.env.PANDA_VOICE_PY || [path.join(os.homedir(), 'panda-videos/.voice/bin/python'), path.join(os.homedir(), 'panda-videos/.align/bin/python')].find(p => fs.existsSync(p));
    if (!VPY) { console.error('[voice] the voice splitter needs the voice tools: bash setup.sh --voice (one time, ≈1.5 GB: torch, torchaudio, faster-whisper)'); process.exit(1); }
    console.log(`[voice] splitting the takes in ${takesDir} …`);
    const r = spawnSync(VPY, [path.join(ENGINE, '../audio/voice_split.py'), takesDir, scriptCsv, voiceDir], { stdio: 'inherit', env: { ...process.env, FFMPEG } });
    if (r.status !== 0) { console.error('[voice] splitting failed'); process.exit(1); }
  }
}
const hasVoiceFiles = fs.existsSync(voiceDir) && fs.readdirSync(voiceDir).some(f => AUDIO_RE.test(f));
if (hasVoiceFiles && !flag('no-voice')) {
  if (!isWorker) {
    const scriptCsv = SCRIPT_CSV;
    if (!fs.existsSync(scriptCsv)) { console.error(`[voice] ${scriptCsv} not found: run once without voice files (or with --no-voice) to export the script, then add the recordings.`); process.exit(1); }
    const r = spawnSync(PY, ['-I', path.join(ENGINE, '../audio/voice_prep.py'), voiceDir, scriptCsv, voiceOut], { stdio: 'inherit', env: { ...process.env, FFMPEG } });
    if (r.status !== 0) { console.error('[voice] preparation failed'); process.exit(1); }
  }
  const mf = path.join(voiceOut, 'manifest.json'); if (fs.existsSync(mf)) VOICE = JSON.parse(fs.readFileSync(mf, 'utf8')).lines || {};
}
const readJ = (f, d) => { const p_ = path.join(voiceDir, f); return fs.existsSync(p_) ? JSON.parse(fs.readFileSync(p_, 'utf8')) : d; };
// _flow.json: { L024: { next: 'L025', mode: 'flow'|'pause', gap } } — voice-to-voice = this clip's length + gap, exactly as in the take.
// 'flow' (the sentence continues without a breath) is never stretched; a 'pause' may grow (minimum caption hold, story pauses).
const VFLOW = readJ('_flow.json', {});
const VTAIL = readJ('_tails.json', {}), VJOIN = new Set(readJ('_joins.json', []));   // legacy (pre-1.11 voice folders)
const SENT_END = /[.!?…:;]["»”)]?\s*$/;
const VOICED = Object.keys(VOICE).length > 0;
const lines = []; let lineNo = 0;
const GAP = CAP.gapFrames / FPS;   // captions (and voice) start after the 5 blank frames

// ---------------- timeline ----------------
const TRANS = { dissolve: 8, cut: 0, dip: 24, iris: 26, push: 14, flash: 6, blizzard: 24 };   // blizzard (v1.13): a gust of snow sweeps across and swaps the scene under the white-out   // frames (dissolve = measured 8-9 linear)
const flatScenes = [];
for (const ch of story.chapters || [{ scenes: story.scenes }]) for (const sc of ch.scenes) flatScenes.push({ ...sc, chapter: ch.title });
// v1.13: every episode ends with Pancho asking to like, subscribe and turn on the bell — LIVE on the last real scene of the
// episode (no separate end screen): the outro lines are appended to that scene's captions, the 3D buttons + cursor clicks are
// laid over it, and the Pancho already in the scene does the gestures (one is added on the right if the scene has none).
// story.outro = false turns it off, story.outro = { caps } changes the 5 lines.
if (story.outro !== false && flatScenes.length) { const last = flatScenes[flatScenes.length - 1], n = (last.caps || []).length, ov = outroOverlay(n, typeof story.outro === 'object' ? story.outro : {}), oe = last.els;
  last.caps = [...(last.caps || []), ...ov.caps]; delete last.dur; last.punch = [...(last.punch || []), ...ov.punch]; last._outroActs = ov.acts; last._outroAt = 'c' + n;
  last.els = (K, S) => { const base = [].concat(oe ? oe(K, S) : []).flat(6).filter(Boolean); const hasPanda = base.some(e => e && e.kind === 'panda'); return [...base, ...ov.els(K, S, !hasPanda)]; }; }
const scenes = flatScenes.map((s, i) => ({ ...s, index: i }));
const cues = [];
const mctx = createCanvas(16, 16).getContext('2d');
// painted extent of one element at scene time t (camera at rest), in 1920×1080 stage px; null if invisible
const MQ = 0.12, MPX = Math.round(1920 * MQ / 2), MPY = Math.round(1080 * MQ / 2), MCV = createCanvas(Math.round(1920 * MQ) + 2 * MPX, Math.round(1080 * MQ) + 2 * MPY), MCX = MCV.getContext('2d');
function measureEl(e, sc, t) {
  if (!anim.stateAt(e, t)) return null; const saveCam = sc._cam; sc._cam = { x: 960, y: 540, zoom: 1, rot: 0, sx: 0, sy: 0 };
  MCX.setTransform(1, 0, 0, 1, 0, 0); MCX.clearRect(0, 0, MCV.width, MCV.height); MCX.translate(MPX, MPY); MCX.scale(MQ, MQ);
  try { anim.drawEl(MCX, e, t, sc); } catch { sc._cam = saveCam; return null; } sc._cam = saveCam;
  const d = MCX.getImageData(0, 0, MCV.width, MCV.height).data, Wc = MCV.width; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 3, p_ = 0; i < d.length; i += 4, p_++) if (d[i] > 30) { const px = p_ % Wc, py = (p_ / Wc) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
  return x1 < 0 ? null : { x0: (x0 - MPX) / MQ, y0: (y0 - MPY) / MQ, x1: (x1 + 1 - MPX) / MQ, y1: (y1 + 1 - MPY) / MQ };
}
// label pointers land ON the object: a tag's arrow (to: [dx, dy]) that ends in empty space is snapped to the nearest
// painted pixel of a non-text object (within 260 px), a few px inside its edge. snap: false keeps the given point.
function snapPointers(sc) {
  const tags = sc.list.filter(e => Array.isArray(e.to) && e.maker === 'tag' && !e.hud && e.snap !== false); if (!tags.length) return;
  for (const tg of tags) {
    const tq = Math.min(sc.dur - 0.05, tg._in.t + tg._in.dur + 0.5), Wc = MCV.width, Hc = MCV.height, U = new Uint8Array(Wc * Hc);
    for (const e of sc.list) { if (e === tg || e.bg || e.hud || e.kind === 'panda' || e.kind === 'bubble' || ['tag', 'headline', 'chip', 'banner3d', 'arrow'].includes(e.maker) || !anim.stateAt(e, tq)) continue;
      MCX.setTransform(1, 0, 0, 1, 0, 0); MCX.clearRect(0, 0, Wc, Hc); MCX.translate(MPX, MPY); MCX.scale(MQ, MQ); sc._cam = { x: 960, y: 540, zoom: 1, rot: 0, sx: 0, sy: 0 };
      try { anim.drawEl(MCX, e, tq, sc); } catch { continue; } const d = MCX.getImageData(0, 0, Wc, Hc).data; for (let i = 3, p_ = 0; i < d.length; i += 4, p_++) if (d[i] > 120) U[p_] = 1; }
    const st = anim.stateAt(tg, tq) || tg; const px = (st.x + tg.to[0]) * MQ + MPX, py = (st.y + tg.to[1]) * MQ + MPY;
    const at = (x, y) => x >= 0 && y >= 0 && x < Wc && y < Hc && U[(y | 0) * Wc + (x | 0)];
    if (at(px, py)) continue; let best = null; const R = 260 * MQ;
    for (let y = Math.max(0, py - R | 0); y < Math.min(Hc, py + R); y++) for (let x = Math.max(0, px - R | 0); x < Math.min(Wc, px + R); x++) if (U[y * Wc + x]) { const d2 = (x - px) ** 2 + (y - py) ** 2; if (!best || d2 < best.d2) best = { x, y, d2 }; }
    if (!best) continue; const dx = best.x - px, dy = best.y - py, dl = Math.hypot(dx, dy) || 1;
    tg.to[0] += (dx + dx / dl * 1.2) / MQ; tg.to[1] += (dy + dy / dl * 1.2) / MQ; }
}
let acc = 0;
for (const sc of scenes) {
  const setDef = typeof sc.set === 'function' ? sc.set(K) : (SETS[sc.set || 'day'] || SETS.day)(sc.setOpts || {});
  sc.setDef = setDef; sc.isMap = !!setDef.isMap;
  // v1.15 MAP CAMERA = SPEAKER PATH (default on every map scene whose camera is not a hand-made path of 2+ keys; scene or
  // story `speakPath: false` turns it off, `speakPath: { zMin, zMax }` sets the close-up range, default 1.5 … 2.8).
  // The camera goes close to the country that talks, holds there while it talks, and in the short breath before the
  // next country's line glides DIRECTLY to it (pan + zoom in one move). It never backs out to the whole map between
  // speakers; only a big deletion wave (> 4 countries) is watched from the wide view.
  if (sc.isMap && sc.speakPath === undefined) { const sp0 = story.speakPath; sc.speakPath = sp0 === false ? false : (sc.cam === undefined || (Array.isArray(sc.cam) && sc.cam.length <= 1) || (sc.cam && typeof sc.cam === 'object' && !Array.isArray(sc.cam))) ? (typeof sp0 === 'object' ? { ...sp0 } : {}) : false; }
  if (sc.isMap && sc.speakPath) { if (sc.cam === undefined) sc.cam = [{ t: 0, x: 960, y: 470, zoom: 1 }]; else if (!Array.isArray(sc.cam)) sc.cam = [{ t: 0, ...sc.cam }]; if (sc.speakCam === undefined) sc.speakCam = false;
    // a breath (0.5 s) before a new country speaks: the camera makes its move in that pause, never during the line
    if (story.speakBreath !== false) { const cs = (sc.caps || []).map(c => typeof c === 'string' ? { text: c } : { ...c }); const isC = c => c && c.who && c.who !== 'pancho' && !story.speakers?.[c.who] && c.bubble !== false && map.country(c.who);
      cs.forEach((c, i) => { const n = cs[i + 1]; if (isC(n) && n.who !== c.who && c.voiceTail === undefined && c.at === undefined) c.voiceTail = 0.5; }); sc.caps = cs; } }
  // map continuity: a map scene that follows a map scene FLIES there from the previous camera (no cut, no dissolve).
  // One direct cubic ease-in-out glide straight to the new framing (pan and zoom together, no pull-back first).
  const prevSc = scenes[sc.index - 1]; sc._travel = null; sc.travel = 0;
  if (sc.isMap && prevSc?.isMap && prevSc.endCam && sc.travel !== false && Array.isArray(sc.cam) && sc.cam.length) {
    // the camera does NOT wait for the previous scene to finish: it leaves ~1 s into the last line, while deletions,
    // sobs and exits are still playing (they continue on the map during the flight). Override with lead: seconds | 0.
    const lc = prevSc.caps?.[prevSc.caps.length - 1]; const lead = sc.lead !== undefined ? Math.max(0, Math.min(prevSc.dur - 0.1, +sc.lead || 0)) : (lc ? clamp(prevSc.dur - (lc.t1 - 0.35), 0, 0.7) : 0);
    const fc = camAt(prevSc, prevSc.dur - lead, true); const from = { x: fc.x, y: fc.y, zoom: fc.zoom }, to = { x: 960, y: 540, zoom: 1, ...sc.cam[0] };
    const zf = Math.min(from.zoom, to.zoom), dScr = Math.hypot(to.x - from.x, to.y - from.y) * zf, dz = Math.abs(Math.log(to.zoom / from.zoom));
    if (dScr > 30 || dz > 0.04) { const dur = Math.min(3.2, Math.max(1.2, 1.1 + 0.55 * Math.log2(1 + dScr / 450) + 0.3 * dz));
      sc._travel = { from, to, dur, lead }; sc.travel = dur; sc.enter = 'cut'; } }
  sc.enter = sc.index === 0 ? (sc.enter || 'cut') : (sc.enter || story.defaultEnter || (sc.isMap && prevSc?.isMap ? 'cut' : 'dissolve'));
  // no blinding transitions: dips to black, irises and white flashes become a soft dissolve (story.transitions: 'legacy' keeps them)
  if (['dip', 'iris', 'flash'].includes(sc.enter) && story.transitions !== 'legacy') sc.enter = 'dissolve';
  sc.transF = TRANS[sc.enter] ?? 9;
  const overlap = sc._travel ? sc._travel.lead : sc.enter === 'dissolve' || sc.enter === 'push' || sc.enter === 'flash' || sc.enter === 'blizzard' ? sc.transF / FPS : 0;
  sc.start = Math.max(0, acc - overlap);
  // captions
  // pace (v1.13): the voice starts quickly; during a camera flight Pancho already talks (a country bubble waits for the arrival)
  const firstWho = (() => { const c0 = (sc.caps || [])[0]; return c0 && typeof c0 === 'object' && c0.who && c0.who !== 'pancho' && !story.speakers?.[c0.who]; })();
  let ct = sc.capStart ?? (sc.travel ? (TIGHT && !firstWho ? sc.travel * 0.6 : sc.travel + 0.1) : sc.index === 0 ? 0.35 : sc.enter === 'dip' || sc.enter === 'iris' ? sc.transF / 2 / FPS + 0.2 : TIGHT ? 0.2 : 0.35);
  if (TIGHT && sc.capStart !== undefined) { const lim = sc.travel ? sc.travel + 0.5 : 0.9; if (sc.capStart > lim) { ct = lim; if (!isWorker && !flag('quiet-lint')) console.warn(`[pace] scene ${sc.index}: capStart ${sc.capStart} s → ${lim.toFixed(2)} s (no silent openings; story.pace: 'relaxed' keeps it)`); } }
  // a sentence that continues from the previous scene keeps the take's timing: the first line starts exactly where the voice
  // continues (the scene change happens under the running voice, never as a hole in the middle of a sentence)
  const fc0 = prevSc?._flowNext; const c0_ = (sc.caps || [])[0];
  if (fc0 && c0_ && sc.capStart === undefined && (typeof c0_ === 'string' || c0_.at === undefined)) ct = Math.max(0, fc0.t - GAP - sc.start);
  else if (fc0 && !isWorker && !flag('quiet-lint')) console.warn(`[lint] scene ${sc.index}: capStart/at breaks the voice that flows in from the previous scene (${fc0.id})`);
  const nCaps = (sc.caps || []).length;
  sc.caps = (sc.caps || []).map((c, ci) => { const o = typeof c === 'string' ? { text: c } : c; if (o.at !== undefined) ct = o.at;
    const id = 'L' + String(++lineNo).padStart(3, '0'); const v = VOICE[id];
    // dialogue: { text, who: 'FRA' } = that country speaks (speech bubble at its face, its mouth moves); who:'pancho' or none = Pancho narrates
    const cust = o.who && story.speakers?.[o.who]; const spk0 = o.who && o.who !== 'pancho' && !cust ? map.country(o.who) : null; const spk = spk0 && o.bubble !== false ? spk0 : null; const speaker = cust ? o.who : spk0 ? (spk0.a3 || spk0.en) : 'pancho';   // story.speakers = non-country voices (bottom caption); bubble:false = a country speaks without a map bubble
    // with a recorded line the caption holds exactly as long as the voice (+ blank gap before, 0.25 s after); otherwise reading time
    // with a recorded line the caption holds exactly as long as the voice. Inside one take the next line starts where the take
    // continues (_flow.json): 'flow' = exact (never stretched), 'pause' = the take's own pause (may grow, never shrink)
    const nid = 'L' + String(lineNo + 1).padStart(3, '0'); const fl = v && VFLOW[id] && VFLOW[id].next === nid && VOICE[nid] ? VFLOW[id] : null;
    const keep = fl && (fl.mode === 'flow' || !SENT_END.test(plain(o.text)));   // the sentence goes on: no extra time
    if (keep && (o.pause || o.voiceTail) && !isWorker && !flag('quiet-lint')) console.warn(`[lint] ${id}: pause/voiceTail ignored — the voice flows into ${nid} without a breath`);
    let d;
    const vt = o.voiceTail ?? VTAIL[id] ?? (TIGHT ? 0.12 : 0.25), gapP = fl && !keep && TIGHT ? Math.min(fl.gap, 0.45) : fl?.gap;   // reading pauses of the take: at most 0.45 s
    if (fl) d = keep ? v.dur + fl.gap : Math.max(0.75, v.dur + gapP + (o.voiceTail ?? 0));
    else if (v) d = VJOIN.has(id) ? GAP + v.dur + vt : Math.max(0.9, GAP + v.dur + vt);
    else d = o.dur ?? autoDur(o.text);
    if (keep && ci === nCaps - 1) sc._flowNext = { id: nid, t: sc.start + ct + GAP + d };
    if (v) cues.push({ t: sc.start + ct + GAP, kind: 'voice', file: v.wav, id, x: 960, gain: 0 });
    lines.push({ id, scene: sc.index, chapter: sc.chapter ?? '', text: plain(o.text), t0: sc.start + ct + GAP, t1: sc.start + ct + d, target: +(d - GAP).toFixed(2), voiced: !!v, env: v?.env, mute: o.talk === false, speaker, speakerName: cust ? cust.name : spk0 ? spk0.es : (story.hostName ?? 'Pancho'), spkKey: cust || spk0 ? speaker : null }); if (!isWorker && !flag('quiet-lint') && o.text.replace(/[*_~^|]/g, '').length > CAP.maxChars) console.warn(`[lint] scene ${sc.index}: caption longer than ${CAP.maxChars} chars (split it): "${o.text}"`);
    const r = { text: o.text, who: spk ? speaker : null, whoC: spk, by: cust || spk0 ? speaker : null, t0: ct, t1: ct + d, lay: layout(mctx, o.text), fx: o.fx ? { fx: o.fx, mode: o.mode } : (o.mode ? { mode: o.mode } : null) }; if (o.invert) r.lay.invert = true; ct += d + (keep ? 0 : (TIGHT ? Math.min(0.5, o.pause ?? 0) : (o.pause ?? 0))); return r; });
  const capEnd = sc.caps.length ? sc.caps[sc.caps.length - 1].t1 : 0;
  if (sc._flowNext && sc.dur !== undefined && sc.dur > capEnd + 0.05 && !isWorker && !flag('quiet-lint')) console.warn(`[lint] scene ${sc.index}: explicit dur leaves a hole in a sentence that continues in the next scene (${sc._flowNext.id})`);
  if (TIGHT && sc.tail !== undefined && sc.tail > 0.6) { if (!isWorker && !flag('quiet-lint')) console.warn(`[pace] scene ${sc.index}: tail ${sc.tail} s → 0.6 s`); sc.tail = 0.6; }
  if (TIGHT && sc.dur !== undefined && !sc._flowNext) { const lim = Math.max(sc.caps.length ? capEnd + 0.8 : 2.2, sc.allowHold ?? 0); if (sc.dur > lim + 0.01) { if (!isWorker && !flag('quiet-lint')) console.warn(`[pace] scene ${sc.index}: dur ${sc.dur} s → ${lim.toFixed(2)} s (silent hold)`); sc.dur = lim; } }
  sc.dur = sc.dur ?? (sc._flowNext ? Math.max(1.5, capEnd) : Math.max(1.5, capEnd + (sc.tail ?? (TIGHT ? 0.3 : 0.45))));
  acc = sc.start + sc.dur;
  // with music on (default) there is NO constant wind/room bed: a scene asks for ambience only at a moment that needs it (ambience: 'wind')
  sc.ambience = sc.ambience !== undefined ? sc.ambience : (story.music === false ? setDef.ambience : ['fireplace'].includes(setDef.ambience) ? setDef.ambience : core.THEME.newYear && !sc.isMap && sc.snow !== false && (sc.snow || ['day', 'night', 'snow', 'bamboo', 'beach'].includes(sc.set)) ? 'winter' : null);   // v1.13: the fire crackles and winter air blows under the music
  if (sc.ambience === 'winter' && sc.ambienceGain === undefined) sc.ambienceGain = -4;
  const T0r = anim.makeResolver(sc);
  // in a scene that starts with a camera flight, plain numbers count from the ARRIVAL (refs like 'c0+0.4' are already after it)
  const T = sc.travel ? (x, d) => (typeof x === 'number' ? x + sc.travel : T0r(x, d)) : T0r;
  sc.T = T;
  const S = { index: sc.index, dur: sc.dur, caps: sc.caps, start: sc.start, T, W: 1920, H: 1080, travel: sc.travel };   // S.travel = seconds of the arrival flight
  // v1.14.1: the 3D Pancho stands in every scene EXCEPT map scenes (there he stays the classic 2D Pancho). K.cameo /
  // K.panda resolve per scene; override with scene `panda: '2d' | '3d'` or story `panda3d: false` (2D everywhere).
  sc.panda3d = sc.panda ? sc.panda === '3d' : story.panda3d !== false && !sc.isMap;
  const KS = { ...K, panda2d: panda, cameo2d: cameo, panda3d: P3D.panda, cameo3d: P3D.cameo, ...(sc.panda3d ? { panda: P3D.panda, cameo: P3D.cameo } : {}) };
  const built = [].concat(sc.els ? sc.els(KS, S) : []).flat(6).filter(Boolean);
  if (setDef.worldHost) for (const e of built) if (e && e.kind === 'panda' && e.worldHost !== false) e.hud = false;
  // room scenes: information cards sit BETWEEN Pancho (left) and the tree / shelf (right), large and close to him — a card that
  // would cover the tree is slid left (its right edge stays ≤ 1440); keep cards ≥ 600 px wide there (story `x`/`w` still win when inside)
  if (setDef.worldHost) for (const e of built) if (e && ['card', 'factInsert', 'evidence'].includes(e.maker) && !e.hud) { const hw = (e.w ?? 640) / 2; if (e.x + hw > 1440) { e.x = 1440 - hw; } if (e.x - hw < 560) e.x = 560 + hw; }   // room: Pancho sits IN the room (moves with the camera, chair stays on the floor)
  // v1.13 weather: snow that STOPS falling (flakes already in the air fall out of frame, never vanish), storms with thunder
  { const outdoor = typeof sc.set === 'string' ? ['day', 'night', 'snow', 'bamboo', 'beach'].includes(sc.set) : false;
    const snowOpt = sc.snow !== undefined ? sc.snow : (core.THEME.newYear && outdoor) || sc.set === 'snow';
    if (snowOpt) { const so = typeof snowOpt === 'object' ? snowOpt : {}; built.push(props.snowfall({ ...so, g0: sc.start + (so.at !== undefined ? T0r(so.at) : -30), g1: so.until !== undefined ? sc.start + T0r(so.until) : 1e9 })); sc._snow = true; }
    else if (prevSc?._snow && sc.snow !== false) built.push(props.snowfall({ g0: -30, g1: sc.start + 0.1 }));   // previous scene snowed: it stops, the flakes still fall out
    for (const st_ of [].concat(sc.storm || [])) { const so = typeof st_ === 'object' ? st_ : { t: st_ }; built.push(...props.storm(so)); } }
  // v1.14.3: a country speaking from a GRADA TV inset talks in the inset (mouth moves) — its lines are subtitles, no map bubble
  { const gr = built.filter(e => e && e.kind === 'grada'); if (gr.length) for (const c of sc.caps) if (c.whoC && gr.some(g => g.faceKey === c.who && c.t0 + 0.05 >= T0r(g.at ?? 0) && (g.until === undefined || c.t0 < T0r(g.until)))) {
      // still a speaker on the map: the camera pushes in and the (deleted) country rises while it talks in the inset
      const last = (sc._gradaSpk ||= [])[sc._gradaSpk.length - 1]; if (last && last.key === c.who && c.t0 - last.t1 < 0.4) last.t1 = c.t1; else sc._gradaSpk.push({ key: c.who, c: c.whoC, t0: c.t0, t1: c.t1 });
      c.who = null; c.whoC = null; } }
  { let run = null; sc.caps.forEach((c, i) => { // consecutive lines of one speaker = one bubble that morphs between lines
      const t1 = i === sc.caps.length - 1 ? sc.dur - 0.3 : c.t1;
      if (c.whoC && run && run.who === c.who && sc.caps[i - 1]?.who === c.who) run.segs.push({ text: c.text, t0: c.t0 + GAP, t1 });
      else if (c.whoC) { run = { who: c.who, c: c.whoC, size: c.size, segs: [{ text: c.text, t0: c.t0 + GAP, t1 }] }; built.push(run); } else run = null; });
    // v1.14.2: a country that speaks rises out of the map (3D lift) for its whole line(s) and sinks back after; the next
    // speaker climbs out as the previous one climbs back in (scene option speakLift: false turns it off; a number = height px)
    const mst = setDef.isMap && setDef.state; if (mst && sc.speakLift !== false) { const hL = typeof sc.speakLift === 'number' ? sc.speakLift : 24;
      for (const r of built) if (r && r.segs && !r._el) mst.lifts.push({ cs: new Set([r.c.en]), t0: r.segs[0].t0 - 0.15, t1: r.segs[r.segs.length - 1].t1, h: hL });
      for (const g of sc._gradaSpk || []) mst.lifts.push({ cs: new Set([g.c.en]), t0: g.t0 - 0.15, t1: g.t1, h: hL }); }   // deleted countries rise too (as grey slabs)
    for (let i = 0; i < built.length; i++) if (built[i] && built[i].segs && !built[i]._el) built[i] = props.dialogBubble(built[i]); }
  // caption-driven els (speech bubbles) already carry scene-local caption times: never shift them by the arrival flight
  sc.list = [...setDef.layers, ...built].map((e, i) => { e._i = i; return anim.bake(e, sc, e.bg || e.capTimed ? T0r : T, cues); });
  if (sc._outroActs) { const t0 = T0r(sc._outroAt); for (const e of sc.list) if (e.kind === 'panda' && e._acts && e._in.t < t0) {
      const acts = sc._outroActs.map(q => ({ ...q, t: T0r(q.t), sfx: false })); e._acts = [...e._acts.filter(q => q.t < t0 - 0.05), ...acts].sort((p_, q_) => p_.t - q_.t);
      e._emotes = e._acts.filter(q => q.emote).map(q => ({ kind: q.emote, t: q.t, dur: q.emoteDur ?? 1.6 })); for (const q of acts) if (q.emote) cues.push({ t: sc.start + q.t, kind: 'sparkle', x: e.x, gain: -6 });
      if (e._out && e._out.t < sc.dur - 0.3) e._out.t = sc.dur - 0.25; } }
  sc.sorted = [...sc.list].sort((a, b) => (a.z - b.z) || (a._i - b._i));
  snapPointers(sc);
  // camera keys
  const c0 = { x: 960, y: 540, zoom: 1, rot: 0 };
  if (sc.cam === 'drift') sc.camKeys = [{ t: 0, ...c0 }, { t: sc.dur, ...c0, zoom: 1.035, ease: 'sine' }];
  else if (Array.isArray(sc.cam)) { let last = { ...c0 }; sc.camKeys = sc.cam.map(q => { const t = T(q.t ?? 0); const kq = { ...last, ...q, t }; last = kq; return kq; }); if (sc.camKeys[0].t > 0) sc.camKeys.unshift({ ...c0, ...sc.cam[0], t: 0 }); }
  else sc.camKeys = [{ t: 0, ...c0, ...(sc.cam || {}) }];
  const camGiven = sc.cam !== undefined;
  if (sc.isMap && sc.speakPath && sc.camKeys.length) {   // v1.15 speaker path (see the rule where sc.isMap is set)
    const sp = sc.speakPath === true ? {} : sc.speakPath, base = { ...sc.camKeys[0], rot: 0 };
    const zLo = Math.max(base.zoom * 1.25, sp.zMin ?? 1.5), zHi = Math.max(zLo, sp.zMax ?? 2.8);
    const faces = new Map(sc.list.filter(e => e.kind === 'face').map(e => [e.faceKey, e]));
    // close framing of one speaker: zoom from the country's size, its face a little right of / below centre
    const frame = who => { const c = map.country(who); if (!c) return null; const f = faces.get(who); const [x, y] = f ? (f.faceHome || [f.x, f.y]) : c.label;
      const z = clamp(1080 / (Math.sqrt(c.area) * 2.6 + 170), zLo, zHi); return { x: x - 70 / z, y: y - 30 / z, zoom: z, rot: 0 }; };
    const evs = [];
    for (const c of sc.caps) { if (!c.whoC) continue; const fr = frame(c.who); if (!fr) continue; const L = evs[evs.length - 1];
      if (L && L.who === c.who && c.t0 - L.t1 < 2.5) L.t1 = c.t1; else evs.push({ who: c.who, t0: c.t0 + GAP, t1: c.t1, fr }); }
    const km = sc.setDef?.state?.killAt; if (km && km.size) { const kts = [...km.entries()].filter(([, v]) => v > 0.2 && v < sc.dur).sort((a, b) => a[1] - b[1]); let w = null;
      for (const [en, k] of kts) { if (w && k - w.last < 1.5) { w.last = k; w.cs.push(en); } else { w = { kill: true, t0: k, last: k, cs: [en] }; evs.push(w); } } for (const e of evs) if (e.kill) e.t1 = e.last + 1.3; }
    evs.sort((a, b) => a.t0 - b.t0);
    const tr = sc._travel ? sc._travel.dur : 0; let cur = base, start = base, tc = tr, prevEnd = tr; const ks = [];
    // deletions: a few countries (≤ 4) are watched from where the camera already is when they are in frame, else from a
    // close framing of just them; only a big wave goes to the wide view
    const killFrame = e => { const cs = e.cs.map(q => map.country(q)).filter(Boolean); if (!cs.length || cs.length > 4) return base;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const c of cs) { const r = Math.min(60, Math.sqrt(c.area) * 0.5 + 8); x0 = Math.min(x0, c.label[0] - r); x1 = Math.max(x1, c.label[0] + r); y0 = Math.min(y0, c.label[1] - r); y1 = Math.max(y1, c.label[1] + r); }
      const hw = 960 / cur.zoom, hh = 540 / cur.zoom; if (x0 > cur.x - hw * 0.85 && x1 < cur.x + hw * 0.85 && y0 > cur.y - hh * 0.8 && y1 < cur.y + hh * 0.6) return cur;
      const z = clamp(Math.min(1500 / (x1 - x0), 640 / (y1 - y0)), Math.max(1, base.zoom), zHi); return { x: (x0 + x1) / 2 - 70 / z, y: (y0 + y1) / 2 - 30 / z, zoom: z, rot: 0 }; };
    // one smooth inOut move (0.85-1.7 s by distance) that ARRIVES 0.15 s after the line starts and may start 0.3 s before
    // the previous line ends — so the move happens in the breath between the two lines
    const go = (fr, tB, minD = 0.9) => { const dist = Math.hypot(fr.x - cur.x, fr.y - cur.y) * Math.min(fr.zoom, cur.zoom) + Math.abs(Math.log(fr.zoom / cur.zoom)) * 600;
      if (dist < 4) { cur = fr; return; } const d = clamp(0.85 + dist / 1400, minD, 1.7); let tA = Math.max(tc, tB - d, prevEnd - 0.3); if (tB < tA + 0.75) tB = tA + 0.75;
      ks.push({ t: tA, ...cur }, { t: tB, ...fr, ease: 'inOut' }); cur = fr; tc = tB; };
    evs.forEach((e, i) => {
      if (i === 0 && !ks.length) { cur = start = e.kill ? killFrame(e) : e.fr; prevEnd = e.t1; return; }   // the scene opens on its first subject: the flight from the previous map goes straight there
      if (e.kill) { const kf = killFrame(e); if (kf !== cur) go(kf, Math.max(tc + 0.8, e.t0 - 0.15)); prevEnd = Math.max(prevEnd, e.t1); return; }
      go(e.fr, e.t0 + 0.15); prevEnd = Math.max(prevEnd, e.t1); });
    sc.camKeys = [{ t: 0, ...start }, ...ks, { t: Math.max(sc.dur, tc + 0.01), ...cur, ease: 'sine' }];
    for (let i = 1; i < sc.camKeys.length; i++) if (sc.camKeys[i].t <= sc.camKeys[i - 1].t) sc.camKeys[i].t = sc.camKeys[i - 1].t + 0.01;
  }
  // v1.15 3D-SET CAMERA = STILL (default on every scene that is not a map; story/scene `camStyle: 'free'` restores the old
  // moving camera). The set and everything in it stay in frame: no auto-fit zoom, no push-ins on '!', and every camera
  // key the story writes is reduced to a tiny push (≤ 5 % zoom, pans × 0.3, clamped so the frame edge never shows).
  // A scene without its own camera gets one slow 3 % push with a 6 px drift. Nothing at the top is ever cropped.
  sc._still = !sc.isMap && (sc.camStyle ?? story.camStyle ?? 'still') === 'still';
  if (!sc.isMap && !sc._still && sc.cam === undefined && sc.fill !== false && !setDef.noFit && story.setFill !== false) {   // auto-fit: non-map scenes frame their content (default ×1.35 max)
    // measured, not guessed: every object is drawn (camera at rest) at the moment it has settled, and its real painted
    // extent is used — a statue's torch or a long label can never be framed out by the auto-zoom
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, side = 0;
    for (const e of sc.list) { if (!e || e.bg || e.fit === false) continue; if (e.kind === 'panda' || e.kind === 'bubble') { if (e.hud && e.kind === 'panda') side = e.x < 960 ? -1 : 1; continue; } if (e.hud) continue;
      const ts = [Math.min(sc.dur - 0.05, e._in.t + e._in.dur + 0.05), Math.min(sc.dur - 0.05, Math.max(e._in.t + e._in.dur + 0.05, (e._out ? e._out.t - 0.05 : sc.dur - 0.1)))];
      for (const tq of ts) { const b_ = measureEl(e, sc, tq); if (!b_) continue; x0 = Math.min(x0, b_.x0); y0 = Math.min(y0, b_.y0); x1 = Math.max(x1, b_.x1); y1 = Math.max(y1, b_.y1); } }
    if (x1 > x0 && (x0 < -2 || y0 < -2 || x1 > 1922 || y1 > 1082)) x1 = x0;   // content already larger than the frame: never zoom in (frame QA reports it)
    if (x1 > x0) { x0 = Math.max(0, x0 - 40); x1 = Math.min(1920, x1 + 40); y0 = Math.max(0, y0 - 40); y1 = Math.min(1080, y1 + 30);   // 40 px of air around the content
      const ax0 = side < 0 ? 470 : 110, ax1 = side > 0 ? 1450 : 1810, ay0 = 60, ay1 = 905;   // area free of Demi and the caption band
      const z = Math.min((ax1 - ax0) / (x1 - x0), (ay1 - ay0) / (y1 - y0), story.setFill ?? 1.35);
      if (z > 1.06) { let cx_ = (x0 + x1) / 2 - ((ax0 + ax1) / 2 - 960) / z, cy_ = (y0 + y1) / 2 - ((ay0 + ay1) / 2 - 540) / z;
        cx_ = clamp(cx_, 960 / z, 1920 - 960 / z); cy_ = clamp(cy_, 540 / z, 1080 - 540 / z);
        sc.camKeys = [{ t: 0, x: cx_, y: cy_, zoom: z * (LIVELY ? 0.95 : 0.975), rot: 0 }, { t: sc.dur, x: cx_, y: cy_, zoom: z, rot: 0, ease: 'sine' }]; sc._fit = +z.toFixed(2); } } }
  // lively sets (v1.13): a scene without its own camera never just sits — a slow push-in (or pull-out) with a small pan
  if (LIVELY && !sc.isMap && !sc._still && !camGiven && !sc._fit && sc.liveCam !== false) { const dir = sc.index % 3 === 2 ? -1 : 1, px = (sc.index % 2 ? 1 : -1) * 18;
    const a = { t: 0, x: 960 - px, y: 540, zoom: dir > 0 ? 1.0 : 1.06, rot: 0 }, b = { t: sc.dur, x: 960 + px, y: 535, zoom: dir > 0 ? 1.06 : 1.0, rot: 0, ease: 'sine' }; sc.camKeys = [a, b]; }
  if (sc._still) { const softKey = q => { const z0 = q.zoom ?? 1, z = 1 + Math.min(0.05, Math.max(0, (z0 - 1) * 0.25)), mx = 960 * (1 - 1 / z), my = 540 * (1 - 1 / z);
      return { ...q, zoom: z, x: 960 + clamp(((q.x ?? 960) - 960) * 0.3, -mx, mx), y: 540 + clamp(((q.y ?? 540) - 540) * 0.3, -my, my) }; };
    if (!camGiven || sc.cam === 'drift') sc.camKeys = [{ t: 0, ...c0 }, { t: sc.dur, x: 960 + (sc.index % 2 ? 6 : -6), y: 538, zoom: 1.03, rot: 0, ease: 'sine' }];
    else sc.camKeys = sc.camKeys.map(softKey); }
  if (sc._travel) { // prepend the flight; the scene's own keys start when the camera arrives
    const { from, dur } = sc._travel; const own = sc.camKeys;
    const shifted = own.map((q, i) => ({ ...q, t: i === 0 ? dur : Math.max(q.t, dur + 0.01 * i) }));
    const fly = [{ t: 0, x: from.x, y: from.y, zoom: from.zoom, rot: 0 }];
    shifted[0] = { ...shifted[0], ease: 'inOut' };
    sc.camKeys = [...fly, ...shifted];
    cues.push({ t: sc.start, kind: 'cam_move', x: 960, gain: -8, dur });
  }
  { const lk = sc.camKeys[sc.camKeys.length - 1]; sc.endCam = { x: lk.x, y: lk.y, zoom: lk.zoom }; }
  for (let i = 1; i < sc.camKeys.length; i++) { const a = sc.camKeys[i - 1], b = sc.camKeys[i]; const dz = Math.abs(Math.log(b.zoom / a.zoom)), dp = Math.hypot(b.x - a.x, b.y - a.y); if ((dz > 0.12 || dp > 250) && b.sfx !== false) cues.push({ t: sc.start + a.t + (b.t - a.t) * 0.1, kind: 'cam_move', x: 960, gain: -10, dur: b.t - a.t }); }
  { // keep country faces from overlapping at this scene's closest zoom
    const fs_ = sc.list.filter(e => e.kind === 'face'); const zMax = Math.max(...sc.camKeys.map(q => q.zoom || 1));
    for (let it = 0; it < 40; it++) for (let i = 0; i < fs_.length; i++) for (let j = i + 1; j < fs_.length; j++) { const a = fs_[i], b = fs_[j]; const ra = (a.faceSize / 2) * Math.pow(zMax, 0.35) / zMax, rb = (b.faceSize / 2) * Math.pow(zMax, 0.35) / zMax; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, need = (ra + rb) * 1.08; if (d < need) { const push = (need - d) / 2; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; } }
    // faces never sit under Pancho or a HUD panel: if a face lands inside one (at the camera of the moment), it steps out
    // sideways/upwards in world space, just far enough (the panda and the HUD always win the spot)
    const zones = sc.list.filter(e => e.hud && (e.kind === 'panda' || e.kind === 'panel3d' || e.keepOut)).map(e => {
      const t0 = e._in.t, t1 = e._out ? e._out.t + e._out.dur : sc.dur;
      if (e.kind === 'panda') { const hh = 330 * Math.abs(e.s ?? 0.78); return { x0: e.x - hh * 0.45, x1: e.x + hh * 0.45, y0: e.y - hh * 1.08, y1: e.y + 12, t0, t1 }; }
      const w_ = e.w ?? 300, h_ = e.h ?? 160; return { x0: e.x - w_ / 2, x1: e.x + w_ / 2, y0: e.y - h_ / 2, y1: e.y + h_ / 2 + 14, t0, t1 }; });
    sc._zones = zones;
    // v1.14.5: a country that SPEAKS keeps its own spot — the speaker close-up frames it away from Pancho and the HUD
    const spkKeys = sc.speakCam === false && !sc.speakPath ? new Set() : new Set([...sc.caps.filter(c => c.whoC).map(c => c.who), ...(sc._gradaSpk || []).map(g => g.key)]);
    if (zones.length) for (const f of fs_) if (!spkKeys.has(f.faceKey)) for (let it = 0; it < 3; it++) { let best = null;
      const ft0 = f._in.t, ft1 = f._out ? f._out.t : sc.dur;
      for (const z of zones) { const a0 = Math.max(ft0, z.t0), a1 = Math.min(ft1, z.t1); if (a1 <= a0) continue;
        for (let k = 0; k <= 4; k++) { const tq = a0 + (a1 - a0) * k / 4, cq = keyCam(sc, tq), zq = cq.zoom, r = (f.faceSize / 2) * Math.pow(zq, 0.35) + 16;
          const sx = 960 + (f.x - cq.x) * zq, sy = 540 + (f.y - cq.y) * zq;
          if (sx + r < z.x0 || sx - r > z.x1 || sy + r < z.y0 || sy - r > z.y1) continue;
          const opts = [[z.x0 - r - sx, 0], [z.x1 + r - sx, 0], [0, z.y0 - r - sy], [0, z.y1 + r - sy]].filter(([dx, dy]) => { const nx = sx + dx, ny = sy + dy; return nx > r && nx < 1920 - r && ny > r && ny < 900 - r; });
          const mv = opts.sort((p_, q_) => Math.hypot(...p_) - Math.hypot(...q_))[0]; if (!mv) continue;
          const wv = [mv[0] / zq, mv[1] / zq]; if (!best || Math.hypot(...wv) > Math.hypot(...best)) best = wv; } }
      if (!best) break; f.x += best[0]; f.y += best[1]; }
    // a face that is partly on screen is never sliced by the frame edge (or hidden under the caption band): it slides in
    for (const f of fs_) { let need = [0, 0]; const ft0 = f._in.t + f._in.dur, ft1 = f._out ? f._out.t : sc.dur;
      for (let k_ = 0; k_ <= 6; k_++) { const tq = ft0 + (ft1 - ft0) * k_ / 6; if (tq > sc.dur) continue; const cq = keyCam(sc, tq), zq = cq.zoom, r = (f.faceSize / 2) * Math.pow(zq, 0.35) + 14;
        const sx = 960 + (f.x - cq.x) * zq, sy = 540 + (f.y - cq.y) * zq; if (sx < -0.5 * r || sx > 1920 + 0.5 * r || sy < -0.5 * r || sy > 1080 + 0.5 * r) continue;   // off screen: leave it
        const dx = sx < r ? r - sx : sx > 1920 - r ? 1920 - r - sx : 0, dy = sy < r ? r - sy : sy > 880 - r ? 880 - r - sy : 0;
        if (Math.abs(dx / zq) > Math.abs(need[0])) need[0] = dx / zq; if (Math.abs(dy / zq) > Math.abs(need[1])) need[1] = dy / zq; }
      const lim = f.faceSize * 1.6; f.x += clamp(need[0], -lim, lim); f.y += clamp(need[1], -lim, lim); }
    // v1.15: a face always stays IN its own country. Whatever moved it (de-overlap, HUD/Pancho zones, frame edge), its
    // centre never leaves the country's inscribed circle around the label point (small countries: it stays on the point)
    for (const f of fs_) if (f.faceHome) { const [hx, hy, ir] = f.faceHome, dx = f.x - hx, dy = f.y - hy, d = Math.hypot(dx, dy), lim = ir * 0.55; if (d > lim) { const k = d > 0 ? lim / d : 0; f.x = hx + dx * k; f.y = hy + dy * k; } }
    for (const e of fs_) { e._tracks.x[0].v = e.x; e._tracks.y[0].v = e.y; }
    // speech bubbles point at the speaker's real face; the living camera leans toward whoever is talking
    const fk = new Map(fs_.map(e => [e.faceKey, e])); sc._leans = [];
    for (const b of sc.list.filter(e => e.kind === 'bubble')) { const f = fk.get(b.whoKey); const [ax, ay] = f ? [f.x, f.y] : b.whoKey && map.country(b.whoKey).label;
      b._anchor = [ax, ay]; b._sc = sc; b._zones = zones; if (f) b._fr0 = f.faceSize / 2; b._others = fs_.filter(o => o !== f).map(o => ({ x: o.x, y: o.y, r0: o.faceSize / 2 })); sc._leans.push({ t0: b._in.t, t1: Math.min(b._out.t + 0.2, sc.dur), x: ax, y: ay, e: b.whoKey ? Math.sqrt(map.country(b.whoKey).area) : 40 }); }
    for (const g of sc._gradaSpk || []) { const f = fk.get(g.key), [ax, ay] = f ? [f.x, f.y] : g.c.label; sc._leans.push({ t0: g.t0, t1: Math.min(g.t1 + 0.2, sc.dur), x: ax, y: ay, e: Math.sqrt(g.c.area) }); }   // v1.14.4: GRADA speakers too
  }
  if (sc._travel && prevSc) { // continuity: what was on screen when the camera leaves stays on the map and exits gracefully mid-flight
    const twinFace = new Map(sc.list.filter(e => e.kind === 'face').map(e => [e.faceKey, e])), twinId = new Map(sc.list.filter(e => e.id).map(e => [e.id, e]));
    const killed = prevSc.setDef.state?.killAt; const pd = prevSc.dur - sc._travel.lead; const carry = [];
    // deletions still in progress keep animating on the new scene's map (blink, drain, debris), shifted to its clock
    const nst = sc.setDef.state; if (killed && nst) { for (const [en, kt] of killed) if (kt > pd - 2 && !nst.killAt.has(en)) nst.killAt.set(en, kt - pd);
      for (const sw of prevSc.setDef.state.sweeps) if (sw.t0 + sw.dur > pd - 0.5) nst.sweeps.push({ ...sw, t0: sw.t0 - pd }); }
    sc._capCarry = { caps: prevSc.caps, pd };
    for (const e of prevSc.list) { if (e.bg || e.kind === 'carry') continue; if (!anim.stateAt(e, pd - 1 / FPS) && e.kind !== 'bubble') continue;
      const dying = e.kind === 'face' && killed?.has(e.faceEn) && killed.get(e.faceEn) <= pd + 0.1;
      const natural = dying || e.kind === 'bubble';   // these finish their own animation (sob + burst, shrink into the face)
      const twin = natural ? null : e.kind === 'face' ? twinFace.get(e.faceKey) : e.id ? twinId.get(e.id) : null;
      if (twin) { twin._in = { type: 'none', t: twin._in.t, dur: 0, p: anim.ENTER.none }; }   // same face/panel continues: no second entrance
      const tEnd = twin ? twin._in.t : natural ? 1e9 : Math.min(0.85, sc.travel * 0.4) + 0.15, OUTD = 0.32;
      const sx = e.hud ? (e.x < 960 ? -1 : 1) : 0;
      carry.push(anim.bake(anim.el({ kind: 'carry', hud: e.hud, par: e.par, z: e.z, x: 0, y: 0, in: 'none', sfx: { in: false }, draw: (ctx, t, me, st, S) => {
        if (twin && t >= tEnd) return; const k = twin || natural ? 0 : clamp((t - tEnd) / OUTD); if (k >= 1) return;
        const Sx = Object.create(S); Sx.talkAt = () => 0; Sx._mapState = prevSc.setDef.state ?? S._mapState; Sx._camAt = prevSc._camAt; const es = anim.stateAt(e, pd + t); if (!es) return;
        ctx.save(); ctx.globalAlpha *= 1 - k * k;
        if (e.hud) ctx.translate(sx * 220 * ease.in(k), 0); else { const px = es.x + es.dx, py = es.y + es.dy, q = 1 - ease.in(k); ctx.translate(px, py); ctx.scale(q, q); ctx.translate(-px, -py); }
        anim.drawEl(ctx, e, pd + t, Sx); ctx.restore(); } }), sc, T0r, []));
      if (!twin && !natural && (e.kind === 'face' || e.hud)) cues.push({ t: sc.start + tEnd, kind: 'swish_soft', x: clamp(e.x, 0, 1920), gain: -14 }); }
    sc.list.push(...carry); sc.sorted = [...sc.list].sort((a, b) => (a.z - b.z) || (a._i - b._i));
  }
  if (LIVELY && sc.autoPunch !== false && !sc._still) { let lastP = -9; for (const c of sc.caps) { const tq = c.t0 + GAP; if (/[!¡]/.test(plain(c.text)) && tq - lastP > 3 && !(sc.punch || []).length) { (sc._autoP ||= []).push({ t: 'start+' + tq.toFixed(3), amt: 0.028 }); lastP = tq; } } if (sc._autoP) sc.punch = [...(sc.punch || []), ...sc._autoP]; }
  sc.punch = (sc.punch || []).map(p => ({ amt: 0.06, ...(typeof p === 'object' ? p : { t: p }), t: T(typeof p === 'object' ? p.t : p) }));
  for (const p of sc.punch) cues.push({ t: sc.start + p.t, kind: 'punch', x: 960, gain: -6 });
  sc.shake = (sc.shake || []).map(p => ({ amp: 10, dur: 0.35, ...(typeof p === 'object' ? p : { t: p }), t: T(typeof p === 'object' ? p.t : p) }));
  for (const p of sc.shake) cues.push({ t: sc.start + p.t, kind: p.sfx || 'thud', x: 960, gain: -4 });
  for (const s of sc.sfx || []) cues.push({ x: 960, gain: 0, ...s, t: sc.start + T(s.t) });
  if (sc.index > 0 && sc.enter !== 'cut') cues.push({ t: sc.start - (sc.enter === 'dip' || sc.enter === 'iris' ? sc.transF / 2 / FPS : 0), kind: { dissolve: 'trans_soft', dip: 'trans_dip', iris: 'iris', push: 'swoosh_big', flash: 'flash', blizzard: 'blizzard' }[sc.enter] || 'trans_soft', x: 960, gain: sc.enter === 'blizzard' ? 0 : -2, dur: sc.transF / FPS });
}
const total = acc; globalThis.__PANDA_TOTAL = total;   // HUD investigation progress reads it
// ---------------- duration gate: episodes are ~20 min unless the user asked for another length ----------------
const targetMin = story.targetMinutes ?? 27;   // v1.13: episodes are 25-30 min
if (!isWorker) { const m = total / 60; console.log(`[length] ${m.toFixed(1)} min (target ${targetMin} min)`);
  if (m < (story.targetMinutes ? targetMin * 0.9 : 25)) console.warn(`[lint] TOO SHORT: ${m.toFixed(1)} min vs target ${targetMin} min. Add story, not padding: more case files, spotlight verdicts on borderline cases, dialogues, fact inserts, recaps and callbacks (see SKILL.md "Length"). Set story.targetMinutes only if the user asked for a different length.`);
  if (m > (story.targetMinutes ? targetMin * 1.25 : 30.5)) console.warn(`[lint] longer than target (${m.toFixed(1)} vs ${targetMin} min): tighten.`); }

// ---------------- Pancho's screen time (he appears at moments, not all the time) ----------------
const pandaSpans = []; for (const sc of scenes) for (const e of sc.list) if (e.kind === 'panda') pandaSpans.push([sc.start + e._in.t, sc.start + (e._out ? e._out.t + e._out.dur : sc.dur)]);
pandaSpans.sort((a, b) => a[0] - b[0]); let pandaTime = 0, cur = null;
for (const [a, b] of pandaSpans) { if (!cur || a > cur[1]) { if (cur) pandaTime += cur[1] - cur[0]; cur = [a, b]; } else cur[1] = Math.max(cur[1], b); } if (cur) pandaTime += cur[1] - cur[0];
const pandaShare = total > 0 ? pandaTime / total : 0;
if (!isWorker) { console.log(`[pancho] on screen ${(pandaShare * 100).toFixed(0)} % of the video (${pandaSpans.length} appearances)`);
  if (pandaShare > (story.pandaMax ?? 0.6)) console.warn(`[lint] Pancho is on screen ${(pandaShare * 100).toFixed(0)} % of the time: he should appear at key moments (hook, questions, discoveries, verdicts, reactions, chapter cards, ending), ≈ 30-55 %. Leave information-heavy scenes to the objects.`);
  if (pandaShare < 0.15 && total > 60) console.warn(`[lint] Pancho is on screen only ${(pandaShare * 100).toFixed(0)} %: give him the hook, the discoveries and the ending.`); }

// ---------------- Pancho's mouth track (0..1 per frame) ----------------
// voiced lines: the recording's own loudness envelope (real lip-sync); silent cut: syllable flaps timed from the caption text
const TALKS = {}; const talkArr = k => (TALKS[k] ??= new Float32Array(Math.ceil(total * FPS) + 2));
for (const l of lines) {
  if (l.mute) continue; const TALK = talkArr(l.speaker);
  const f0 = Math.round(l.t0 * FPS);
  if (l.env) { l.env.forEach((v, i) => { if (f0 + i < TALK.length) TALK[f0 + i] = Math.max(TALK[f0 + i], v); }); continue; }
  const words = l.text.split(/\s+/).filter(Boolean); const syl = w => Math.max(1, (w.toLowerCase().match(/[aeiouáéíóúü]+/g) || []).length);
  const total_syl = words.reduce((a, w) => a + syl(w), 0); const speak = Math.min(l.t1 - l.t0 - 0.25, total_syl / 5.5 + words.length * 0.06);
  if (speak <= 0.1) continue; const per = speak / (total_syl + words.length * 0.35); let tt = l.t0; const r = core.rng(l.id);
  for (const w of words) { for (let k = 0; k < syl(w); k++) { const a = 0.55 + 0.45 * r(); const fa = Math.round(tt * FPS), fb = Math.round((tt + per) * FPS); for (let f = fa; f <= fb && f < TALK.length; f++) { const u = (f - fa) / Math.max(1, fb - fa); TALK[f] = Math.max(TALK[f], a * Math.sin(Math.PI * u)); } tt += per; } tt += per * 0.35; }
}
for (const sc of scenes) sc._camAt = tl => camAt(sc, tl);
for (const sc of scenes) sc.talkAt = (tl, who = 'pancho') => { const A = TALKS[who]; if (!A) return 0; const f = Math.round((sc.start + tl) * FPS); return f >= 0 && f < A.length ? A[f] : 0; };
// ---------------- subtitles + voice script ----------------
function srtTime(t) { const ms = Math.round(t * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s_ = Math.floor(ms / 1000) % 60, x = ms % 1000; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s_).padStart(2, '0')},${String(x).padStart(3, '0')}`; }
function writeSubtitles() {
  // the last caption of a scene stays on screen until the scene ends: subtitles follow the picture
  const ends = lines.map((l, i) => { const nx = lines[i + 1]; const sc = scenes[l.scene]; const lastOfScene = !nx || nx.scene !== l.scene; return lastOfScene ? Math.min(sc.start + sc.dur, nx ? nx.t0 - 0.05 : total) : l.t1; });
  const srt = lines.map((l, i) => `${i + 1}\n${srtTime(l.t0)} --> ${srtTime(Math.max(l.t0 + 0.5, ends[i]))}\n${l.text}\n`).join('\n');
  fs.writeFileSync(path.join(outDir, `${slug}.srt`), srt);
  const q = s_ => '"' + String(s_).replace(/"/g, '""') + '"';
  fs.writeFileSync(SCRIPT_CSV, 'id,capitulo,hablante,inicio,fin,segundos_objetivo,texto\n' + lines.map(l => [l.id, q(l.chapter), q(l.speakerName), l.t0.toFixed(2), l.t1.toFixed(2), l.target, q(l.text)].join(',')).join('\n') + '\n');
  const txt = [`GUION PARA VOZ — ${story.title ?? slug}`, `${lines.length} líneas · duración actual ${(total / 60).toFixed(1)} min`, '',
    'Cómo grabar: lee cada FRASE entera y con naturalidad (una frase puede ocupar varias líneas: L024–L025). Deja una pausa',
    'breve (≈0,5 s) entre frases. Puedes grabar tomas largas (por escena o por personaje) con el nombre que quieras y',
    'ponerlas en la carpeta "voice_takes/" (una subcarpeta por personaje, p. ej. voice_takes/Francia/); el programa las',
    'transcribe y las corta solo entre palabras. También vale un archivo por línea o por rango: L012.wav, "L024-L031.mp3".',
    'Si repites una frase, la toma más nueva sustituye a la anterior. El vídeo se adapta a la duración real de tu voz.', ''];
  let ch = null;
  // one row per spoken phrase: consecutive lines of the same speaker in one scene that do not end the sentence are read together
  for (let i = 0; i < lines.length;) { const l = lines[i]; if (l.chapter !== ch) { ch = l.chapter; txt.push('', `== ${ch || 'ESCENAS'} ==`); }
    let j = i; while (j + 1 < lines.length && lines[j + 1].speaker === l.speaker && lines[j + 1].scene - lines[j].scene <= 1 && lines[j + 1].chapter === l.chapter && !SENT_END.test(lines[j].text)) j++;
    const grp = lines.slice(i, j + 1); const tgt = grp.reduce((a_, g) => a_ + g.target, 0);
    txt.push(`${l.id}${j > i ? '–' + lines[j].id : ''}  [~${tgt.toFixed(1)} s]  ${l.speaker === 'pancho' ? '' : '[' + l.speakerName.toUpperCase() + '] '}${grp.map(g => g.text).join(' ')}`); i = j + 1; }
  if (flag('script')) fs.writeFileSync(path.join(outDir, `${slug}_guion_voz.txt`), txt.join('\n') + '\n');   // only on request (v1.13)
  console.log(`[subs] ${lines.length} lines -> ${slug}.srt${VOICED ? ` (voiced: ${lines.filter(l => l.voiced).length}/${lines.length})` : ''}`);
  if (VOICED) { const miss = lines.filter(l => !l.voiced).map(l => l.id); if (miss.length) console.warn(`[voice] no recording for: ${miss.slice(0, 20).join(', ')}${miss.length > 20 ? ' …' : ''} (these keep reading-time durations)`); }
}
const nFrames = Math.round(total * FPS);
cues.sort((a, b) => a.t - b.t);

function keyCam(sc, t) {
  const ks = sc.camKeys; const tk = p => ks.map(q => ({ t: q.t, v: q[p], ease: q.ease || 'inOut' }));
  // zoom is interpolated on view width (1/zoom), pan and zoom both easeInOutCubic (measured on the map moves)
  const iz = ks.map(q => ({ t: q.t, v: 1 / q.zoom, ease: q.ease || 'inOut' }));
  return { x: track(tk('x'), t), y: track(tk('y'), t), zoom: 1 / track(iz, t), rot: track(tk('rot'), t) };
}
function camAt(sc, t, noDrift = false) {
  const c = keyCam(sc, t);
  const live = sc.liveCam !== false && story.liveCam !== false;
  if (live && sc.isMap) {
    // lean: ease toward the talking country and push in (smooth in/out)
    // speakers back to back (gap < 2 s) keep the lean: the camera glides from one speaker to the next instead of backing out
    if (!sc._leanG) { const Ls = [...(sc._leans || [])].sort((a, b) => a.t0 - b.t0); sc._leanG = []; for (const L of Ls) { const g = sc._leanG[sc._leanG.length - 1]; if (g && L.t0 - g.t1 < 2.0) { g.t1 = Math.max(g.t1, L.t1); g.pts.push(L); } else sc._leanG.push({ t0: L.t0, t1: L.t1, pts: [L] }); } }
    // SPEAKER CLOSE-UP (v1.14.5/1.14.6, as in the reference episodes): when a country talks, the camera flies in close —
    // the speaker's region fills the frame (zoom from the country's size: ≈ ×2 USA, ≈ ×6.5 Spain/Kenya), its face a little
    // right of centre. ONCE CLOSE, IT STAYS CLOSE: the next speaker is reached by a pan AT THE SAME ZOOM (never back out to
    // the whole map and in again). It only leaves the close-up when the story's own camera key takes over (the move to
    // that key replaces it) — otherwise it holds to the end of the scene. Neighbours talking back to back are framed together.
    // Scene `speakCam: false` = off, `speakCam: 0..1` = how far in.
    const kL = sc.speakCam === false ? 0 : typeof sc.speakCam === 'number' ? sc.speakCam : 1;
    if (!sc._chains) { sc._chains = [];
      const own = sc.camKeys.map(k => k.t).filter(tk => tk > (sc.travel || 0) + 0.05).sort((a, b) => a - b);   // the story's own camera moves
      const items = [];
      for (const g of sc._leanG) {
        const xs = g.pts.map(p => p.x), ys = g.pts.map(p => p.y), e = Math.max(...g.pts.map(p => p.e ?? 40)), sx = Math.max(...xs) - Math.min(...xs), sy = Math.max(...ys) - Math.min(...ys);
        const near = sx < 1080 / 3 && sy < 1080 / 4;
        const ext = near ? Math.max(e * 2.2 + 70, sx * 1.35 + 120, sy * 2 + 120) : e * 2.2 + 70;
        items.push({ t0: g.t0, t1: g.t1, z: clamp(1080 / ext, 2.0, 6.5), stops: near ? [{ t0: g.t0, x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 }] : g.pts.map(p => ({ t0: p.t0, x: p.x, y: p.y })) }); }
      // deletions while the camera is close: it pans (same zoom) to where the countries disappear, so they are seen
      const km = sc.setDef?.state?.killAt; if (km && km.size) { const ks = [...km].map(([en, kt]) => ({ kt, c: map.country(en) })).filter(q => q.kt > 0).sort((a, b) => a.kt - b.kt); let cl = null;
        for (const q of ks) { if (cl && q.kt - cl.last < 1.0) { cl.xs.push(q.c.label[0]); cl.ys.push(q.c.label[1]); cl.last = q.kt; } else { cl = { t: q.kt, last: q.kt, xs: [q.c.label[0]], ys: [q.c.label[1]] }; items.push({ kill: cl }); } }
        for (const it of items) if (it.kill) { const k = it.kill, mx = k.xs.reduce((a, b) => a + b, 0) / k.xs.length, my = k.ys.reduce((a, b) => a + b, 0) / k.ys.length; it.t0 = k.t - 0.3; it.t1 = k.last + 1.3; it.stops = [{ t0: k.t - 0.3, x: mx, y: my }]; } }
      items.sort((a, b) => a.t0 - b.t0);
      for (const it of items) { const ch = sc._chains[sc._chains.length - 1];
        if (ch && !own.some(tk => tk > ch.t1 - 1.0 && tk <= it.t0 + 0.5)) { ch.stops.push(...it.stops); ch.t1 = Math.max(ch.t1, it.t1); }   // no story move in between: pan on at the same zoom
        else if (!it.kill) sc._chains.push({ t0: it.t0, t1: it.t1, z: it.z, stops: [...it.stops] }); }   // a close-up chain always starts with a speaker
      for (const ch of sc._chains) { const kb = own.find(tk => tk > ch.t1 - 1.0); if (kb !== undefined) { const ka = Math.max(ch.t1, ...sc.camKeys.map(k => k.t).filter(tk => tk < kb)); ch.out0 = Math.max(ch.t1, ka, kb - 1.6); ch.out1 = kb; } } }
    let lw = 0, lx = 0, ly = 0, lz = 1;
    if (kL > 0) for (const ch of sc._chains) { let w = ease.inOut(clamp((t - ch.t0 + 0.9) / 1.1)); if (ch.out1 !== undefined) w *= 1 - ease.inOut(clamp((t - ch.out0) / Math.max(0.3, ch.out1 - ch.out0)));
      if (w <= lw) continue; lw = w;
      let px = ch.stops[0].x, py = ch.stops[0].y; for (let i = 1; i < ch.stops.length; i++) { const u = ease.inOut(clamp((t - ch.stops[i].t0 + 1.2) / 1.4)); px += (ch.stops[i].x - px) * u; py += (ch.stops[i].y - py) * u; }
      lx = px; ly = py; lz = ch.z; }
    sc._lw = lw;
    if (lw > 0) { const zT = Math.max(c.zoom, 1 + (lz - 1) * kL), tx = lx - (1040 - 960) / zT, ty = ly - (500 - 540) / zT;   // speaker at screen ≈ (1040, 500)
      const w = lw, iz = 1 / c.zoom + (1 / zT - 1 / c.zoom) * w;   // zoom interpolated on view width, like every camera move
      c.x += (tx - c.x) * w; c.y += (ty - c.y) * w; c.zoom = 1 / iz; }
  }
  if (live && !noDrift) {
    // resting camera: when the camera holds still it never freezes. It floats very slowly (≈ ±8 px, 8-17 s cycles) and
    // breathes in and out by ≈ 1 %, too slow and small to notice consciously. It fades out while the camera really moves.
    const a = keyCam(sc, t - 0.3), b = keyCam(sc, t + 0.3);
    const mv = Math.hypot(b.x - a.x, b.y - a.y) * c.zoom + Math.abs(Math.log(b.zoom / a.zoom)) * 1500;
    const w = 1 - ease.inOut(clamp((mv - 2) / 25));
    const G = sc.start + t;   // story time, so the float is continuous across scenes
    // breathing like a hand-held camera at rest: ≈ ±7 px drift, ≈ 0.5 % in/out, 9-20 s cycles — alive, never distracting
    const fk = 1 - 0.5 * (sc._lw || 0); const dx = fk * (5.2 * Math.sin(G * TAU / 17.3) + 1.8 * Math.sin(G * TAU / 9.7 + 1)), dy = fk * 3.6 * Math.sin(G * TAU / 13.1 + 2);
    const br = 0.0028 * fk * (1 - Math.cos(G * TAU / 19));   // 0 … 1.2 % slow breathing
    if (sc.isMap) { c.x += dx / c.zoom; c.y += dy / c.zoom; c.zoom *= 1 + br * w; }
    else { const z = 1 + w * (0.011 + br); c.zoom *= z; c.x += w * dx / c.zoom; c.y += w * dy / c.zoom; }   // sets: zoom ≥ 1.4 % covers the float, edges never show
  }
  for (const p of sc.punch) { const u = (t - p.t) / 0.3; if (u >= 0 && u <= 1) c.zoom *= 1 + p.amt * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (1 - u * 0.4); }
  c.sx = 0; c.sy = 0; for (const s of sc.shake) { const u = (t - s.t) / s.dur; if (u >= 0 && u <= 1) { const a = s.amp * (1 - u); c.sx += a * noise1(t * 40, 1); c.sy += a * noise1(t * 40, 2); } }
  return c;
}

// ---------------- frame drawing ----------------
const NOISE = setNoiseTile((w, h) => createCanvas(w, h));
const PROF = process.env.PANDA_PROFILE ? {} : null; if (PROF) process.on('exit', () => console.error('[profile ms]', Object.fromEntries(Object.entries(PROF).map(([k, v]) => [k, Math.round(v)]))));
function drawScene(ctx, sc, t) {
  const cam = camAt(sc, t); sc._cam = cam;
  globalThis.__SUN3D = sc.setDef?.sun3d ?? null;   // v1.14.1: the 3D Pancho's cast shadow follows THIS set's sun (none on sets without one)
  ctx.save();
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  let curPar = null;
  const setCam = par => {
    if (par === curPar) return; curPar = par;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (par === 'hud') { ctx.scale(k, k); return; }
    const z = 1 + (cam.zoom - 1) * par, cx = 960 + (cam.x - 960) * par, cy = 540 + (cam.y - 540) * par;
    ctx.translate(W / 2 + cam.sx * k, H / 2 + cam.sy * k); ctx.rotate(cam.rot * par); ctx.scale(k * z, k * z); ctx.translate(-cx, -cy);
  };
  for (const e of sc.sorted) { setCam(e.hud ? 'hud' : (e.par ?? 1)); if (PROF) { const t0 = performance.now(); anim.drawEl(ctx, e, t, sc); const k = e.kind || (e.bg ? 'bg' : 'el'); PROF[k] = (PROF[k] || 0) + performance.now() - t0; } else anim.drawEl(ctx, e, t, sc); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // premium finish (STYLE_BOOK §18): soft key light from the top-left + gentle vignette on every scene
  if (story.finish !== false) { const g = ctx.createLinearGradient(0, 0, W * 0.6, H * 0.6); g.addColorStop(0, 'rgba(255,248,230,.07)'); g.addColorStop(1, 'rgba(255,248,230,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }   // light only, never darkens the edges
  const vig = sc.vignette ?? sc.setDef.vignette ?? 0;
  if (vig > 0) { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05); g.addColorStop(0, 'rgba(10,12,30,0)'); g.addColorStop(1, `rgba(10,12,30,${vig})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  // captions (screen space). Last caption of a scene stays until the scene ends (and dissolves with it).
  if (sc._capCarry) { const { caps, pd } = sc._capCarry; const tp = pd + t; for (const c of caps) if (!c.who && tp >= c.t0 && tp < c.t1) drawCaption(ctx, c.lay, tp - c.t0, W, H, 1, c.fx); }
  for (let i = 0; i < sc.caps.length; i++) { const c = sc.caps[i]; const end = i === sc.caps.length - 1 ? sc.dur + 1 : c.t1; if (t >= c.t0 && t < end && !c.who) drawCaption(ctx, c.lay, t - c.t0, W, H, 1, c.fx); }
  if (story.dither) { const pat = ctx.createPattern(NOISE, 'repeat'); ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); }   // off by default: refs measure grain ≈1.6
  ctx.restore();
}
// No logo, badge or avatar is ever drawn on the frame (STYLE_BOOK §7).

const cA = createCanvas(W, H), xA = cA.getContext('2d');
const cB = createCanvas(W, H), xB = cB.getContext('2d');
function renderFrame(f) {
  const t = f / FPS;
  // active scenes: the latest scene whose start <= t is "B"; if inside its entry overlap, A = previous
  let bi = 0; for (let i = 0; i < scenes.length; i++) if (scenes[i].start <= t + 1e-9) bi = i;
  const B = scenes[bi]; const tb = t - B.start; const A = bi > 0 ? scenes[bi - 1] : null;
  const tf = B.transF / FPS;
  if (A && (B.enter === 'dissolve' || B.enter === 'flash') && tb < tf) {
    drawScene(xA, A, t - A.start); drawScene(xB, B, tb);
    const a = clamp((Math.floor(tb * FPS + 1e-6) + 1) / (B.transF + 1)); // linear per-frame alpha (measured)
    xA.save(); xA.globalAlpha = a; xA.drawImage(cB, 0, 0); xA.restore();
    if (B.enter === 'flash') { xA.fillStyle = `rgba(255,255,255,${Math.sin(Math.PI * a) * 0.85})`; xA.fillRect(0, 0, W, H); }
    return cA;
  }
  if (A && B.enter === 'blizzard' && tb < tf) {   // snowstorm: wind-driven snow thickens into a white-out, the scene changes inside it, then it clears
    const u = tb / tf; drawScene(xA, A, t - A.start); drawScene(xB, B, tb);
    const sw = ease.inOut(clamp((u - 0.4) / 0.2)); xA.save(); xA.globalAlpha = sw; xA.drawImage(cB, 0, 0); xA.restore();
    drawBlizzard(xA, u, t); return cA;
  }
  if (A && B.enter === 'push' && tb < tf) {
    drawScene(xA, A, t - A.start); drawScene(xB, B, tb); const u = ease.inOut(tb / tf);
    const out = cB.__out || (cB.__out = createCanvas(W, H)); const xo = out.getContext('2d');
    xo.drawImage(cA, -u * W, 0); xo.drawImage(cB, W - u * W, 0); return out;
  }
  drawScene(xA, B, tb);
  // dip / iris: second half on B's entry; first half on A's exit (tail of previous scene)
  const nxt = scenes[bi + 1];
  const half = (sc) => sc.transF / 2 / FPS;
  const over = (u, kind, sc) => {
    if (kind === 'dip') { xA.fillStyle = rgba(sc.dipColor || '#10142a', clamp(u)); xA.fillRect(0, 0, W, H); }
    else if (kind === 'iris') { const r = (1 - clamp(u)) * Math.hypot(W, H) * 0.55; const cx = (sc.irisAt?.[0] ?? 960) * k, cy = (sc.irisAt?.[1] ?? 540) * k; xA.save(); xA.fillStyle = '#10142a'; xA.beginPath(); xA.rect(0, 0, W, H); xA.arc(cx, cy, Math.max(0, r), 0, Math.PI * 2, true); xA.fill('evenodd'); xA.restore(); }
  };
  if ((B.enter === 'dip' || B.enter === 'iris') && bi > 0 && tb < half(B)) over(1 - ease.inOut(tb / half(B)), B.enter, B);
  if (nxt && (nxt.enter === 'dip' || nxt.enter === 'iris') && tb > B.dur - half(nxt)) over(ease.inOut((tb - (B.dur - half(nxt))) / half(nxt)), nxt.enter, nxt);
  return cA;
}
function rgbaOf(canvas) { return canvas.data(); }
// ---- blizzard overlay (v1.13): frost crystals grow over the glass from the screen edges (fractal dendrites with a soft
// glow, frosted grain toward the borders), billowing snow fog and soft snowflakes in three depths racing across on the wind.
const BZ = (() => { const r = core.rng(77); const P = [...Array(260)].map(() => ({ x: r(), y: r(), d: r() < 0.55 ? 0 : r() < 0.7 ? 1 : 2, v: 0.6 + r() * 0.8, ph: r() * 6 }));
  const N = 256, fc = createCanvas(N, N), g = fc.getContext('2d'), id = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = 0.5 + 0.25 * noise1(x / 22, 3) * noise1(y / 19, 4) + 0.25 * noise1((x + y) / 37, 5); const i = (y * N + x) * 4; id.data[i] = 235; id.data[i + 1] = 242; id.data[i + 2] = 250; id.data[i + 3] = Math.round(255 * clamp(v)); } g.putImageData(id, 0, 0);
  // frost texture (1920x1080 stage, drawn at half res): grain vignette + dendrites from the edges
  const FW = 960, FH = 540, fr = createCanvas(FW, FH), f = fr.getContext('2d');
  const vg = f.createRadialGradient(FW / 2, FH / 2, FH * 0.3, FW / 2, FH / 2, FW * 0.62); vg.addColorStop(0, 'rgba(230,240,250,0)'); vg.addColorStop(0.7, 'rgba(230,240,250,.35)'); vg.addColorStop(1, 'rgba(240,246,252,.9)'); f.fillStyle = vg; f.fillRect(0, 0, FW, FH);
  const branch = (x, y, a, len, w, depth) => { if (depth > 4 || len < 2) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; f.strokeStyle = `rgba(255,255,255,${0.35 + 0.12 * (5 - depth)})`; f.lineWidth = w; f.beginPath(); f.moveTo(x, y); f.lineTo(x2, y2); f.stroke();
    for (const s_ of [-1, 1]) for (let k = 1; k <= 4; k++) { const q = k / 5; branch(x + (x2 - x) * q, y + (y2 - y) * q, a + s_ * (Math.PI / 3), len * 0.38 * (1 - q * 0.5), w * 0.55, depth + 1); }
    branch(x2, y2, a + (r() - 0.5) * 0.5, len * 0.6, w * 0.75, depth + 1); };
  f.lineCap = 'round'; f.shadowColor = 'rgba(200,225,255,.8)'; f.shadowBlur = 3;
  for (let i = 0; i < 220; i++) { const side = i % 4, q = r(), inset = Math.pow(r(), 2) * 70; const [x, y, a] = side === 0 ? [q * FW, inset, Math.PI / 2] : side === 1 ? [q * FW, FH - inset, -Math.PI / 2] : side === 2 ? [inset, q * FH, 0] : [FW - inset, q * FH, Math.PI];
    branch(x, y, a + (r() - 0.5) * 2.2, (10 + r() * 22) * (1 - inset / 140), 1.6, 0); }
  return { P, fog: fc, frost: fr }; })();
function drawBlizzard(ctx, u, t) {
  const peak = Math.exp(-Math.pow((u - 0.5) / 0.22, 2)), dens = Math.sin(Math.PI * clamp(u)), grow = clamp(u * 2.2) * (1 - clamp((u - 0.7) / 0.3));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const pat = ctx.createPattern(BZ.fog, 'repeat');
  for (const [sp, sc_, a] of [[1400, 6 * k, 0.5], [2200, 3.5 * k, 0.4]]) { try { pat.setTransform({ a: sc_, b: 0, c: 0, d: sc_, e: t * sp * k, f: t * sp * 0.2 * k }); } catch { } ctx.globalAlpha = a * dens; ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); }
  ctx.globalAlpha = 0.8 * peak; ctx.fillStyle = '#eaf1f9'; ctx.fillRect(0, 0, W, H);
  // frost crystals growing in from the edges (scale up from the borders as they grow)
  ctx.globalAlpha = 0.95 * grow; const fs_ = 1.25 - 0.25 * grow; ctx.drawImage(BZ.frost, W / 2 - W * fs_ / 2, H / 2 - H * fs_ / 2, W * fs_, H * fs_);
  // snowflakes: soft round flakes, near ones bigger and blurred, all driven by the wind
  for (const p of BZ.P) { const sp = [0.9, 1.6, 2.8][p.d] * p.v, x = ((p.x + t * sp) % 1.15 - 0.075) * W, y = ((p.y + t * sp * 0.22 + Math.sin(t * 3 + p.ph) * 0.01) % 1.1 - 0.05) * H, rr_ = [2, 4, 9][p.d] * k;
    ctx.globalAlpha = dens * [0.7, 0.85, 0.75][p.d]; const g = ctx.createRadialGradient(x, y, 0, x, y, rr_); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rr_ * 1.6, rr_, 0.2, 0, TAU); ctx.fill();
    if (p.d === 1 && p.ph < 1.2) { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + p.ph); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.2 * k; ctx.beginPath(); for (let q = 0; q < 3; q++) { const a = q * Math.PI / 3; ctx.moveTo(-Math.cos(a) * rr_ * 1.8, -Math.sin(a) * rr_ * 1.8); ctx.lineTo(Math.cos(a) * rr_ * 1.8, Math.sin(a) * rr_ * 1.8); } ctx.stroke(); ctx.restore(); } }
  ctx.restore();
}

// ---------------- modes ----------------
const timeline = { slug, total: +total.toFixed(3), frames: nFrames, fps: FPS, scenes: scenes.map(s => ({ i: s.index, chapter: s.chapter, start: +s.start.toFixed(3), dur: +s.dur.toFixed(3), enter: s.enter, set: typeof s.set === 'string' ? s.set : 'custom', ambience: s.ambience, caps: s.caps.map(c => ({ t: +(s.start + c.t0).toFixed(2), text: c.text })) })) };
// music: story.music = 'curious' (default) | 'tense' | 'triumph' | { mood, gain } | false; a scene can switch mood (music: 'tense') or go silent (music: false)
const MCFG = story.music === false ? null : (typeof story.music === 'object' && story.music ? story.music : { mood: typeof story.music === 'string' ? story.music : 'curious' });
// one continuous music bed under the whole video (default, story.musicMode 'continuous'): the same track never stops or
// switches between scenes. story.musicMode = 'moods' lets scenes switch (music: 'tense' | 'triumph' | false).
const MUSIC = MCFG ? (() => { const segs = []; const cont = (story.musicMode ?? 'continuous') === 'continuous'; for (const s of scenes) { const mood = cont ? (MCFG.mood ?? 'curious') : s.music === false ? null : (typeof s.music === 'string' ? s.music : MCFG.mood ?? 'curious'); const t0 = s.start, t1 = s.start + s.dur; const last = segs[segs.length - 1];
  if (last && last.mood === mood) last.t1 = t1; else segs.push({ t0, t1, mood }); } return { mood: MCFG.mood ?? 'curious', gain: MCFG.gain ?? 0, segments: segs }; })() : null;
if (!isWorker) {
  fs.writeFileSync(path.join(outDir, 'timeline.json'), JSON.stringify(timeline, null, 1));
  writeSubtitles();
  const amb = []; for (const s of scenes) { if (!s.ambience) continue; const t0 = s.start, t1 = s.start + s.dur; const last = amb[amb.length - 1]; if (last && last.kind === s.ambience && t0 <= last.t1 + 0.05) last.t1 = t1; else amb.push({ kind: s.ambience, t0, t1, gain: s.ambienceGain ?? 0 }); }
  fs.writeFileSync(path.join(outDir, 'cues.json'), JSON.stringify({ total, fps: FPS, cues, ambience: amb, music: MUSIC, loudness: VOICED ? (story.loudnessVoice ?? -18) : (story.loudness ?? -24), voiced: VOICED, seed: slug }, null, 1));
  { const gaps = []; for (let i = 1; i < lines.length; i++) { const g = lines[i].t0 - lines[i - 1].t1; if (g > 1.0) gaps.push(`${lines[i - 1].t1.toFixed(1)}s (${g.toFixed(1)} s before ${lines[i].id})`); }
    console.log(`[pace] ${PACE}: ${gaps.length} silent gap(s) > 1 s${gaps.length ? ': ' + gaps.slice(0, 12).join(', ') + (gaps.length > 12 ? ' …' : '') : ''}`); }
  console.log(`[story] ${slug}: ${scenes.length} scenes, ${total.toFixed(1)} s (${(total / 60).toFixed(1)} min), ${cues.length} sfx cues`);
  // voice QA: every audible editing defect (cut inside a word, hole inside a sentence, broken join) with its timestamp
  if (VOICED && !flag('no-voice-qa')) spawnSync(PY, ['-I', path.join(ENGINE, '../audio/voice_qa.py'), path.join(outDir, 'cues.json'), SCRIPT_CSV, voiceDir, '--json', path.join(outDir, 'voice_qa.json')], { stdio: ['ignore', 'pipe', 'inherit'] }).stdout?.toString().split('\n').filter(l => l && !/LONGGAP/.test(l)).slice(-40).forEach(l => console.log(l));
}
if (flag('timeline')) process.exit(0);
const doThumbs = () => renderThumbnails({ story, K, outDir, createCanvas, SETS, slug });
if (flag('thumbs')) { doThumbs(); process.exit(0); }

if (flag('qa')) {   // frame inspector (see qa.mjs): out-of-frame, overlaps, caption band, tiny/oversized text, empty frames
  const { runFrameQA } = await import('./qa.mjs'); const { Image } = await import('@napi-rs/canvas');
  runFrameQA({ scenes, anim, camAt, renderFrame, createCanvas, outDir, W, H, k, FPS, CAP, flag, story, loadImageSync: p_ => { const im = new Image(); im.src = fs.readFileSync(p_); return im; } });
  process.exit(0);
}
if (flag('stills')) {
  for (const ts of String(flag('stills')).split(',').map(Number)) { const c = renderFrame(Math.round(ts * FPS)); fs.writeFileSync(path.join(outDir, `still_${ts.toFixed(2)}.png`), c.toBuffer('image/png')); }
  console.log('[stills] ->', outDir); process.exit(0);
}
if (flag('sheet')) {
  const step = Number(flag('sheet')) > 1 ? Number(flag('sheet')) : 15;
  const f0 = Math.round(Number(flag('from', 0)) * FPS), f1 = Math.min(nFrames, Math.round(Number(flag('to', total)) * FPS));
  const tw = 384, th = 216, cols = 6, per = 36; let tiles = [], n = 0;
  const flush = () => { if (!tiles.length) return; const rows = Math.ceil(tiles.length / cols); const S = createCanvas(cols * tw, rows * th); const g = S.getContext('2d'); tiles.forEach(([c, lab], i) => { g.drawImage(c, (i % cols) * tw, Math.floor(i / cols) * th, tw, th); g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect((i % cols) * tw, Math.floor(i / cols) * th, 120, 22); g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.fillText(lab, (i % cols) * tw + 6, Math.floor(i / cols) * th + 16); }); fs.writeFileSync(path.join(outDir, `sheet_${n++}.jpg`), S.toBuffer('image/jpeg', 82)); tiles = []; };
  for (let f = f0; f < f1; f += step) { const c = renderFrame(f); const cp = createCanvas(tw, th); cp.getContext('2d').drawImage(c, 0, 0, tw, th); tiles.push([cp, `${(f / FPS).toFixed(2)}s`]); if (tiles.length === per) flush(); }
  flush(); console.log(`[sheet] ${n} sheet(s) -> ${outDir}`); process.exit(0);
}

function encodeRange(f0, f1, file) {
  return new Promise((res, rej) => {
    const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0',
      '-c:v', 'libx264', '-preset', preview || sample ? 'veryfast' : (process.env.PANDA_PRESET || 'faster'), '-crf', preview ? '24' : sample ? '21' : '16', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-g', '60', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    ff.on('error', rej); ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg exit ' + c))));
    let f = f0;
    const pump = () => { while (f < f1) { const ok = ff.stdin.write(rgbaOf(renderFrame(f))); f++; if (isWorker && f % 300 === 0) process.stdout.write(''); if (!ok) { ff.stdin.once('drain', pump); return; } } ff.stdin.end(); };
    pump();
  });
}

if (isWorker) {
  const [a, b] = String(flag('range')).split(':').map(Number);
  await encodeRange(a, b, String(flag('seg')));
  process.exit(0);
}

// ---------------- full render ----------------
const fFrom = Math.round(Number(flag('from', 0)) * FPS), fTo = Math.min(nFrames, Math.round(Number(flag('to', total)) * FPS));
const nW = Math.max(1, Math.min(Number(flag('workers', Math.max(1, os.cpus().length - 2))), Math.ceil((fTo - fFrom) / 150)));
const segDir = path.join(outDir, 'segs'); fs.rmSync(segDir, { recursive: true, force: true }); fs.mkdirSync(segDir, { recursive: true });
const t0 = Date.now();
const per = Math.ceil((fTo - fFrom) / nW / 30) * 30;
const jobs = [];
for (let i = 0; i < nW; i++) {
  const a = fFrom + i * per, b = Math.min(fTo, a + per); if (a >= b) break;
  const seg = path.join(segDir, `seg_${String(i).padStart(3, '0')}.mp4`);
  const args = [path.join(ENGINE, 'render.mjs'), storyPath, '--worker', String(i), '--range', `${a}:${b}`, '--seg', seg]; if (preview) args.push('--preview'); if (sample) args.push('--sample'); if (flag('scale')) args.push('--scale', String(flag('scale')));
  jobs.push(new Promise((res, rej) => { const p = spawn(process.execPath, args, { stdio: 'inherit' }); p.on('close', c => (c === 0 ? res(seg) : rej(new Error('worker ' + i + ' failed')))); }));
}
console.log(`[render] ${fTo - fFrom} frames on ${jobs.length} workers @ ${W}x${H}…`);
const segs = await Promise.all(jobs);
fs.writeFileSync(path.join(segDir, 'list.txt'), segs.map(s => `file '${s.replace(/'/g, "'\\''")}'`).join('\n'));
const video = path.join(outDir, `${slug}_video.mp4`);
spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(segDir, 'list.txt'), '-c', 'copy', video], { stdio: 'inherit' });
console.log(`[render] video done in ${((Date.now() - t0) / 1000).toFixed(1)} s (${((Date.now() - t0) / 1000 / ((fTo - fFrom) / FPS)).toFixed(2)} s per video-second)`);
const out = path.resolve(String(flag('out', path.join(outDir, `${slug}${sample ? '_480p' : preview ? '_preview' : ''}.mp4`))));
if (flag('no-audio')) { fs.renameSync(video, out); console.log('[done]', out); process.exit(0); }
const wav = path.join(outDir, `${slug}_audio.wav`);
const mixPy = path.join(ENGINE, '../audio/mix.py');
const r = spawnSync(PY, ['-I', mixPy, path.join(outDir, 'cues.json'), wav, '--from', String(fFrom / FPS), '--to', String(fTo / FPS)], { stdio: 'inherit' });
if (r.status !== 0) { console.error('[audio] mixer failed; video without audio at', video); process.exit(1); }
spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', video, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
fs.rmSync(video); fs.rmSync(segDir, { recursive: true, force: true });
if (flag('with-thumbs')) doThumbs();   // thumbnails only on request (v1.13)
console.log('[done]', out);
console.log(`[deliver] ${out}\n[deliver] ${path.join(outDir, slug + '.srt')}  (subtitles)${sample ? '\n[next] show this 480p sample; after the user approves, render the 4K final without --sample' : ''}`);
