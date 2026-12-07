// test story: one scene per set, with a few props
import { makeArt } from '../art.mjs';
import { makeArt2 } from '../art2.mjs';
import { makeBProps } from '../bprops.mjs';
import { makeMam } from '../mam.mjs';
import { makeDLSets } from '../dlsets.mjs';
import { makeDLProps } from '../dlprops.mjs';
export default K => {
  const A = makeArt(K); const A2 = makeArt2(K, A); const M = makeMam(K, A); const B = makeBProps(K, A, A2, M);
  const S = makeDLSets(K, A); const P = makeDLProps(K, A, A2, B);
  const sc = (set, els = () => [], dur = 4.5) => ({ set, dur, allowHold: dur, caps: [], els, cam: [{ t: 0, x: 960, y: 540, zoom: 1 }] });
  return { slug: 'settest', hostName: 'Demi', newYear: true, pace: 'free', targetMinutes: 1, setFill: false, title: 't', music: false, outro: false,
    chapters: [{ title: 'T', scenes: [
      sc(S.park({ time: 'night', mode: 'hook' }), () => [P.Anchor({ cam: S.parkCam() })], 5),
      sc(S.lot({ time: 'dawn', tape: true }), () => [K.panda({ x: 380, y: 950, s: 0.85, pose: 'magnify', expr: 'determined', at: 0.1 }), P.Gato({ x: 1500, y: 950, s: 0.7, at: 0.2 }), P.Popcorn({ x: 1200, y: 960, s: 0.8, at: 0.3 }), P.GolfCart({ x: 900, y: 960, at: 0.2 })]),
      sc(S.vagon({}), () => [P.Train({ vAt: S.vAt, codes: ['CHE', 'AUT', 'KAZ', 'BOL', 'NPL', 'ETH'], u0: 0.12 })]),
      sc(S.feria({}), () => [P.RCBoard({ x: 960, y: 420, n: 1, ans: 'REAL', ansAt: 1.5 }), K.panda({ x: 380, y: 950, s: 0.85, pose: 'present', expr: 'happy', at: 0.1 })]),
      sc(S.tivoli({}), () => [P.ThanksSign({ x: 1200, y: 950, at: 0.2 })]),
      sc(S.obs({}), () => [P.SkyPhone({ x: 1300, y: 500, s: 0.8, photoAt: 0.2, dipperAt: 0.5, arrowAt: 1.5, protractorAt: 2.5 })]),
      sc(S.oresund({ labels: true }), () => [P.Pick({ x: 960, y: 500, s: 1.2, hud: true, uvAt: 1, fullAt: 3 })]),
    ] }] };
};
