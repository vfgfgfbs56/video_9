// lib.mjs — captions from the user's script + geography + colours for "¿Quién robó Disneyland?"
import { LINES, ids } from './script.mjs';

// ---------------------------------------------------------------- geography (Miller, same as engine/geo/world.json)
const M = p => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * p * Math.PI / 180));
export const geo = (lon, lat) => [(lon + 180) * 1920 / 360, (M(84) - M(lat)) / (M(84) - M(-60)) * 977.4];
export const view = (lon, lat, zoom, sx = 960, sy = 540) => { const [x, y] = geo(lon, lat); return { x: x + (960 - sx) / zoom, y: y + (540 - sy) / zoom, zoom }; };

// ---------------------------------------------------------------- colours
export const C = { ink: '#1c2236', paper: '#fff6e3', red: '#e8323c', green: '#14a85a', gold: '#e8b84a', goldD: '#a87a22', navy: '#16264f',
  sky: '#74acdf', skyD: '#3f7fc0', sun: '#f6b40e', stone: '#e9e2d4', stoneD: '#a89c86', mate: '#6a8a2a' };

// ---------------------------------------------------------------- captions (the user's lines, one caption per line, same order)
const SAID = {};
export const TAILS = {};   // scripted silent beats after a line (seconds), from the screen directions of the guion
import fs from 'fs';
const FLOW = (() => { try { return JSON.parse(fs.readFileSync(new URL('./voice/_flow.json', import.meta.url), 'utf8')); } catch { return {}; } })();
const nextId = id => 'L' + String(+id.slice(1) + 1).padStart(3, '0');
/** natural dialogue rhythm: a short reaction beat after a finished sentence (longer at a change of speaker), never inside a flowing sentence */
function beat(id) { const l = LINES[id], n = LINES[nextId(id)]; if (!n) return undefined; const txt = l.text.replace(/\*/g, '').trim();
  if (/(\.\.\.|…|,)$/.test(txt) || !/[.!?]$/.test(txt)) return undefined; if (FLOW[id]?.mode === 'flow') return undefined;
  const want = n.who !== l.who ? (+process.env.OB_BEAT_X || 0.85) : (+process.env.OB_BEAT_S || 0.55); const f = FLOW[id]; if (f && f.next === n.id) { const r = want - Math.min(Math.max(f.pause ?? 0, f.gap ?? 0), 0.45); return r > 0.02 ? +r.toFixed(2) : undefined; } return want; }
export function caps(a, b, o = {}) {
  return ids(a, b ?? a).map(id => { const l = { ...LINES[id], text: SAID[id] ?? LINES[id].text }; const x = { ...(o.beats === false ? {} : { voiceTail: beat(id) }), ...(TAILS[id] !== undefined ? { voiceTail: TAILS[id] } : {}), ...(o.per?.[id] || {}) }; if (x.voiceTail === undefined) delete x.voiceTail;
    if (!l.who) return { text: l.text, ...x };
    const bubble = o.map && l.who.length === 3 && !(o.noBubble || []).includes(l.who);
    return { text: bubble ? l.text.replace(/\*/g, '') : l.text, who: l.who, ...(bubble ? {} : { bubble: false }), ...x }; });
}
export const speakersOf = (a, b) => [...new Set(ids(a, b).map(i => LINES[i].who).filter(Boolean))];
export const at = (first, id, off = '') => 'c' + (+id.slice(1) - +first.slice(1)) + off;
export const line = id => LINES[id];

// ---------------------------------------------------------------- places of this case
export const ANAHEIM = geo(-117.92, 33.81), TOKYO = geo(139.88, 35.63), CPH = geo(12.57, 55.68), ORESUND = geo(12.75, 55.6), PARIS = geo(2.35, 48.86);
export const latY = lat => geo(0, lat)[1];

// ---------------------------------------------------------------- suspects, clue by clue (194 = every state but the victim, USA)
/** pista 1: no coast (44 landlocked states) */
export const LANDLOCKED = 'AFG AND ARM AUT AZE BLR BTN BOL BWA BFA BDI CAF TCD CZE SWZ ETH HUN KAZ KGZ LAO LSO LIE LUX MWI MLI MDA MNG NPL NER MKD PRY RWA SMR SRB SVK SSD CHE TJK TKM UGA UZB VAT ZMB ZWE'.split(' ');
/** pista 2: coastal states whose capital lies south of the equator (30) */
export const SOUTH = 'AUS NZL BRA ARG CHL PER URY ECU ZAF IDN MDG AGO MOZ NAM TZA KEN COD COG MUS SYC COM PNG SLB VUT FJI TON WSM TUV NRU TLS'.split(' ');
/** pista 3: capital north of the 50th parallel (16 remain) */
export const NORTH16 = 'GBR IRL NLD BEL DEU POL DNK SWE NOR FIN ISL EST LVA LTU RUS UKR'.split(' ');
export const NORDIC = ['DNK', 'SWE', 'NOR', 'FIN', 'ISL'];
export const OUT11 = NORTH16.filter(c => !NORDIC.includes(c));
