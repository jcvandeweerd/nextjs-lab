/**
 * Stroming om willekeurige vormen. De stroomfunctie psi voldoet aan de
 * vergelijking van Laplace en is constant op elk obstakel. We lossen dat
 * iteratief op (successive over-relaxation) en beginnen elk frame bij de vorige
 * oplossing, zodat een bewegend obstakel maar een paar rondes kost.
 */
export type Flow = {
  readonly width: number;
  readonly height: number;
  readonly psi: Float32Array;
  /** 1 waar psi vastligt: de randen en de letters. */
  readonly fixed: Uint8Array;
};

const OMEGA = 1.88;

export function createFlow(width: number, height: number): Flow {
  const psi = new Float32Array(width * height);
  const fixed = new Uint8Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      psi[i] = y;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) fixed[i] = 1;
    }
  return { width, height, psi, fixed };
}

/** Eén ronde over het rooster. Geeft de grootste verandering terug, als maat voor convergentie. */
export function relax({ width, height, psi, fixed }: Flow) {
  let largest = 0;
  for (let y = 1; y < height - 1; y++)
    for (let i = y * width + 1, end = i + width - 2; i < end; i++) {
      if (fixed[i]) continue;
      const here = psi[i]!;
      const mean = (psi[i - 1]! + psi[i + 1]! + psi[i - width]! + psi[i + width]!) / 4;
      const change = OMEGA * (mean - here);
      psi[i] = here + change;
      if (change > largest) largest = change;
      else if (-change > largest) largest = -change;
    }
  return largest;
}

/** Snelheid is de rotatie van psi: (dpsi/dy, -dpsi/dx). */
export function velocityAt({ width, height, psi }: Flow, x: number, y: number) {
  const cx = Math.min(Math.max(Math.round(x), 1), width - 2);
  const cy = Math.min(Math.max(Math.round(y), 1), height - 2);
  const i = cy * width + cx;
  return [(psi[i + width]! - psi[i - width]!) / 2, (psi[i - 1]! - psi[i + 1]!) / 2] as const;
}
