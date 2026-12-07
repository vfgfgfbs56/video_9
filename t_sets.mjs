import { makeArt } from './art.mjs';
import { makeArt2 } from './art2.mjs';
import { makeMam } from './mam.mjs';
import { makeMSets } from './msets.mjs';
import { makeSets } from './sets.mjs';
import { makeBSets } from './bsets.mjs';
import { makeBProps } from './bprops.mjs';
export default K => { const A = makeArt(K); const A2 = makeArt2(K, A); const M = makeMam(K, A); const MS = makeMSets(K, A, M); K.__msets2 = MS.M2S; const S0 = makeSets(K, A); const S = makeBSets(K, A); const B = makeBProps(K, A, A2, M);
  const sc = (set, els) => ({ set, dur: 1.2, caps: [], els: () => els });
  const demi = (o = {}) => K.panda({ x: 360, y: 950, s: 0.85, pose: 'inspect', expr: 'determined', at: 0, ...o });
  return { slug: 't_sets', newYear: true, music: false, outro: false, chapters: [{ title: 't', scenes: [
    sc(S.avenida({ time: 'night' }), [B.Obelisco({ x: 1180, y: 900, h: 760, night: true, at: 0 }), B.Clouds({ open: 0.8, night: true, cx: 1180 }), B.Glove({ path: () => ({ x: 1120, y: 120, grip: 0.9 }), side: -1, s: 0.8 }), B.Glove({ path: () => ({ x: 1260, y: 140, grip: 0.9 }), side: 1, s: 0.8 })]),
    sc(S.avenida({ time: 'dawn' }), [B.Hole({ x: 1180, y: 905, at: 0 }), demi({ pose: 'magnify' }), A.Ball('ARG', { x: 1500, y: 900, r: 110, at: 0 }), B.Note({ x: 1000, y: 880, s: 0.45, at: 0 }), B.Termo({ x: 1290, y: 910, s: 0.5, at: 0 }), B.Ticket({ x: 820, y: 900, s: 0.35, part: 'left', at: 0 })]),
    sc(S.avenida({ time: 'day' }), [B.Colectivo({ x: 1250, y: 960, at: 0, lights: true }), B.Colectivero({ x: 520, y: 960, s: 0.9, at: 0 }), B.Colectivito({ x: 1700, y: 1000, peek: [0, 5], at: 0 })]),
    sc(S.avenida({ time: 'fiesta' }), [B.Obelisco({ x: 960, y: 900, h: 760, night: true, at: 0 }), B.Fireworks({ at: 0 }), A.Ball('ARG', { x: 700, y: 900, r: 100, at: 0 }), A.Ball('URY', { x: 1220, y: 900, r: 100, at: 0 })]),
    sc(S.lineup(), ['MEX', 'GTM', 'HND', 'SLV', 'NIC'].map((c, i) => A.Ball(c, { x: 360 + i * 300, y: 880, r: 100, at: 0 }))),
    sc(S.library(), [demi({ pose: 'hold' }), B.Paper({ x: 1150, y: 430, s: 0.9, at: 0, hud: true })]),
    sc(S.pampa(), [B.Obelisco({ x: 0, y: 0, h: 900, at: 0, lift: () => ({ dx: 500, dy: 900, rot: Math.PI / 2 - 0.05 }) }), A.Ball('URY', { x: 1500, y: 900, r: 100, at: 0 }), B.Mate({ x: 1680, y: 920, at: 0, steam: true })]),
    sc(S.mvd(), [B.MvdObelisk({ x: 600, y: 920, at: 0 }), B.Obelisco({ x: 0, y: 0, h: 800, at: 0, lift: () => ({ dx: 820, dy: 930, rot: Math.PI / 2 - 0.02 }) }), A.Ball('URY', { x: 1250, y: 830, r: 90, at: 0 })]),
    sc(S.pitch(), [A.Ball('PRY', { x: 500, y: 900, r: 110, at: 0 }), A.Ball('URY', { x: 1420, y: 900, r: 110, at: 0, flip: true }), B.Bombo({ x: 960, y: 880, at: 0 })]),
    sc(S.mall(), [B.Washington({ x: 1200, y: 900, h: 860, at: 0 }), A.Ball('USA', { x: 1600, y: 900, r: 100, at: 0 })]),
    sc(S.bridge(), [B.Truck({ x: 900, y: 735, s: 0.6, at: 0, spin: 8, lights: true })]),
    sc(S.andes(), [A.Ball('CHL', { x: 700, y: 900, r: 100, at: 0 }), A.Ball('BOL', { x: 1200, y: 900, r: 100, at: 0 }), B.Llama({ x: 1600, y: 950, s: 0.8, at: 0 })]),
    sc(S.salar(), [A.Ball('BOL', { x: 1200, y: 900, r: 100, at: 0 })]),
    sc(S0.lab(), [A2.Cientifica({ x: 1400, y: 960, s: 0.9, at: 0 }), B.Termo({ x: 900, y: 690, s: 0.6, at: 0, steam: true }), B.Ticket({ x: 700, y: 400, s: 0.6, at: 0, hud: true })]),
    sc(MS.grada({ title: 'TRIBUNA DE LOS ELIMINADOS' }), [...['EGY', 'ITA', 'FRA', 'BRA', 'ESP'].map((c, i) => A.Ball(c, { x: 400 + i * 280, y: 626, r: 66, at: 0 })), B.Bombo({ x: 300, y: 820, at: 0 }), B.Bombo({ x: 1650, y: 820, at: 0, seed: 2 })]),
    sc('room', [B.Phone({ x: 1250, y: 520, s: 0.8, mode: 'selfie', at: 0, toy: true }), demi({ pose: 'sitTalk' })]),
  ] }] }; };
