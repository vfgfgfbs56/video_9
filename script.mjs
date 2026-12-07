// script.mjs — reads the user's script (guion.md): every caption is the user's line, word for word, with its own id.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));

export const SPK = {
  'Demi': null, 'Ladrón': 'ladron', 'Gato': 'gato', 'Astrónoma': 'astronoma', 'Científica': 'cientifica',
  'Estados Unidos': 'USA', 'Suiza': 'CHE', 'Austria': 'AUT', 'Kazajistán': 'KAZ', 'Bolivia': 'BOL', 'Nepal': 'NPL', 'Etiopía': 'ETH',
  'Australia': 'AUS', 'Nueva Zelanda': 'NZL', 'Brasil': 'BRA', 'Sudáfrica': 'ZAF', 'Indonesia': 'IDN', 'Japón': 'JPN', 'Francia': 'FRA',
  'China': 'CHN', 'Italia': 'ITA', 'España': 'ESP', 'Canadá': 'CAN', 'Ucrania': 'UKR', 'Bélgica': 'BEL', 'Alemania': 'DEU',
  'Países Bajos': 'NLD', 'Reino Unido': 'GBR', 'Irlanda': 'IRL', 'Rusia': 'RUS', 'Polonia': 'POL', 'Lituania': 'LTU', 'Letonia': 'LVA',
  'Estonia': 'EST', 'Islandia': 'ISL', 'Noruega': 'NOR', 'Finlandia': 'FIN', 'Suecia': 'SWE', 'Dinamarca': 'DNK',
};
export const SPEAKERS = { ladron: { name: 'Ladrón' }, gato: { name: 'Gato' }, astronoma: { name: 'Astrónoma' }, cientifica: { name: 'Científica' } };

const md = fs.readFileSync(path.join(here, 'guion.md'), 'utf8').split('\n');
export const LINES = {};      // id -> { id, n, who, name, text, screen, sec }
export const SECTIONS = [];   // { title, from, to, beats }
let sec = null;
for (const row of md) {
  const h = row.match(/^### (\d\d:\d\d) · (.+)$/); if (h) { sec = { title: h[2], from: null, to: null, beats: [] }; SECTIONS.push(sec); continue; }
  const m = row.match(/^\| (\d\d:\d\d) \| (\d\d:\d\d) \| (L\d{3})? *\| (?:\*\*(.+?)\*\*|—) \| (.*?) \| (.*?) \|$/); if (!m || !sec) continue;
  const [, , , id, name, text, screen] = m;
  if (!id) { sec.beats.push({ after: sec.to, screen }); continue; }
  if (!(name in SPK)) throw new Error('unknown speaker ' + name);
  const n = +id.slice(1); LINES[id] = { id, n, who: SPK[name], name, text: text.trim(), screen: screen.trim(), sec: SECTIONS.length - 1 };
  sec.from ??= id; sec.to = id;
}
export const ids = (a, b) => { const out = []; for (let n = +a.slice(1); n <= +b.slice(1); n++) out.push('L' + String(n).padStart(3, '0')); return out; };
const N_ = Object.keys(LINES).length; if (N_ !== 786) throw new Error('script lines: ' + N_);
