// Dove si trovano, sulla carta di una mod, le parti che cambiano con il grado (vedi RankedCard in ModCard.tsx).
// Le misure sono su una carta riportata a 250x360.
import sharp from 'sharp';

const W = 250;
const H = 360;
const median = (a) => a.sort((x, y) => x - y)[a.length >> 1];

// Larghezza approssimata di un testo, per sapere su quante righe va a capo nella carta.
const widthOf = (text, size) =>
  size *
  [...text].reduce(
    (sum, c) =>
      sum + (/[il.,:'|!]/.test(c) ? 0.28 : /[fjrt ()-]/.test(c) ? 0.36 : /[mwMW%]/.test(c) ? 0.86 : /[A-Z0-9+]/.test(c) ? 0.6 : 0.54),
    0
  );

function linesOf(text, size, max) {
  let count = 0;
  for (const line of text.split('\n')) {
    let width = 0;
    count++;
    for (const word of line.split(' ')) {
      const w = widthOf(word, size);
      if (width && width + w + 0.36 * size > max) {
        count++;
        width = w;
      } else width += w + (width ? 0.36 * size : 0);
    }
  }
  return count;
}

// Nelle cornici normali il testo cresce di 19 punti a riga; un nome su due righe ne aggiunge altri 23.
const onGrid = (y) => [238, 215].some((base) => Math.abs(((base - y + 9.5) % 19) - 9.5) <= 1.5);

// Altezza del centro del costo: cambia con la cornice, e nei set con l'emblema.
const SET_COST_Y = {
  Hawk: 43.5, Amar: 46, Augur: 38, Boreal: 45.5, Ashen: 41.5, Gladiator: 39.5, Hunter: 46, Boneblade: 36.5, Alliance: 35.5,
  Mecha: 39.5, Raptor: 46.5, Nira: 32, Spider: 45, Sacrifice: 35.5, Femur: 38.5, Strain: 45, Synth: 36.5, Tek: 38, Umbra: 35.5,
  Vigilante: 39,
};

/** Cornici diverse dalla normale: misure in CARD_FRAMES (ModCard.tsx). */
function frameOf(name, compat) {
  if (/^Galvanized/.test(name)) return ['galvanized', 41];
  if (/^Archon /.test(name)) return ['archon', 38.7];
  if (/^Amalgam/.test(name)) return ['amalgam', 39];
  if (/^Peculiar/.test(name)) return ['peculiar', 43];
  if (/tome/i.test(compat)) return ['tome', 41];
  return [undefined, 31.7];
}

// Carte in cui la ricerca automatica sbaglia, corrette a mano.
const TEXT_TOP = {
  "Boreal's Contempt": 153, 'Galvanized Scope': 131, 'Galvanized Shot': 150, 'Mecha Empowered': 114, 'Peculiar Bloom': 196,
  'Signal Flare': 181, "Truth's Flame": 46,
};

/** `text` è tutto quello che c'è scritto sotto il nome, tranne il bonus del set. */
export async function measureCard(file, { name, compat, text, setName, setText }) {
  const data = await sharp(file).removeAlpha().resize(W, H, { fit: 'fill' }).raw().toBuffer();
  const at = (x, y) => (y * W + x) * 3;
  const samples = [[], [], []];
  for (let y = 262; y < 292; y++)
    for (let x = 34; x < 216; x += 2) for (let k = 0; k < 3; k++) samples[k].push(data[at(x, y) + k]);
  const back = samples.map(median);

  const light = (x, from, to) => {
    let sum = 0;
    for (let y = from; y <= to; y++) sum += data[at(x, y)] + data[at(x, y) + 1] + data[at(x, y) + 2];
    return sum / 3 / (to - from + 1);
  };
  // Parte della riga che ha il colore di fondo del testo.
  const clear = Array.from({ length: H }, (_, y) => {
    let n = 0;
    for (let x = 36; x < 214; x++) if (back.every((c, k) => Math.abs(data[at(x, y) + k] - c) < 32)) n++;
    return n / 178;
  });

  const narrow = /^Galvanized/.test(name);
  const expected =
    290 -
    (linesOf(text, narrow ? 15.5 : 18, narrow ? 170 : 200) + (setText ? linesOf(setText, 18, 200) : 0)) * (narrow ? 16.5 : 18.6) -
    linesOf(name, narrow ? 20 : 22.5, narrow ? 165 : 190) * (narrow ? 19 : 22) -
    8 -
    (setText ? 16 : 0);

  // Il testo comincia dove l'illustrazione finisce con un bordo netto e sotto c'è una striscia vuota.
  let top = Math.round(expected);
  let best = 0;
  const [frame, costY] = frameOf(name, compat);
  const grid = !setName && !frame;
  for (let y = 44; y < 250; y++) {
    if (grid && !onGrid(y)) continue;
    let edge = 0;
    for (let x = 36; x < 214; x += 2) if (light(x, y - 4, y - 2) - light(x, y + 1, y + 3) > 6) edge++;
    let above = 0;
    for (let k = 3; k < 25; k++) above += clear[y - k] / 22;
    const score =
      (0.1 + edge / 89) *
      (1.15 - above) *
      Math.min(clear[y + 3], clear[y + 4], clear[y + 5], clear[y + 6]) ** 4 *
      Math.exp(-(((y - expected) / (grid ? 24 : 15)) ** 2) / 2);
    if (score > best) {
      best = score;
      top = y;
    }
  }
  const hex = '#' + back.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
  return {
    frame,
    card: [TEXT_TOP[name] ?? top, setName ? (SET_COST_Y[setName] ?? 39) : costY, hex],
    doubt: !TEXT_TOP[name] && Math.abs(top - expected) > 45,
  };
}
