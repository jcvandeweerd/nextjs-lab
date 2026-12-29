/**
 * Potentiaalstroming rond cirkels. Een eiland met straal R is een dipool:
 *   psi (stroomfunctie) = y - som( dy * R^2 / r^2 )
 * Elke waarde van psi is een stroomlijn. De SVG-poster (server) en de shader
 * (client) lezen dezelfde eilanden, zodat de overgang tussen beide niet opvalt.
 */
export type Island = {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly label?: string;
  readonly href?: `#${string}`;
};

export type Field = {
  readonly width: number;
  readonly height: number;
  /** Het eerste eiland is het hoofdeiland en draagt de titel. */
  readonly islands: readonly [Island, ...Island[]];
};

export const LINE_GAP = 23;

export const fields = {
  liggend: {
    width: 1600,
    height: 1000,
    islands: [
      { x: 570, y: 505, r: 335 },
      { x: 1105, y: 265, r: 92, label: "React", href: "#react" },
      { x: 1330, y: 440, r: 106, label: "Next.js", href: "#nextjs" },
      { x: 1095, y: 690, r: 116, label: "TypeScript", href: "#typescript" },
      { x: 1370, y: 765, r: 80, label: "Vercel", href: "#vercel" },
    ],
  },
  staand: {
    width: 800,
    height: 1400,
    islands: [
      { x: 400, y: 635, r: 292 },
      { x: 215, y: 235, r: 74, label: "React", href: "#react" },
      { x: 545, y: 215, r: 92, label: "Next.js", href: "#nextjs" },
      { x: 235, y: 1060, r: 100, label: "TypeScript", href: "#typescript" },
      { x: 560, y: 1075, r: 76, label: "Vercel", href: "#vercel" },
    ],
  },
} as const satisfies Record<string, Field>;

export type Variant = keyof typeof fields;
export const variants = Object.keys(fields) as Variant[];
export const isVariant = (value: string): value is Variant => value in fields;

const psi = (islands: readonly Island[], x: number, y: number) =>
  islands.reduce((sum, i) => {
    const dx = x - i.x;
    const dy = y - i.y;
    return sum - (dy * i.r * i.r) / (dx * dx + dy * dy);
  }, y);

const velocity = (islands: readonly Island[], x: number, y: number) => {
  let u = 1;
  let v = 0;
  for (const i of islands) {
    const dx = x - i.x;
    const dy = y - i.y;
    const r2 = dx * dx + dy * dy;
    const k = (i.r * i.r) / (r2 * r2);
    u += k * (dy * dy - dx * dx);
    v -= 2 * k * dx * dy;
  }
  const speed = Math.hypot(u, v) || 1;
  return [u / speed, v / speed] as const;
};

/** Volgt een stroomlijn van links naar rechts met de middelpuntmethode. */
function trace({ width, height, islands }: Field, startY: number, step = 14) {
  let x = -40;
  let y = startY;
  // Relatieve, afgeronde stappen: fijn genoeg voor vloeiende lijnen en goed te comprimeren.
  let px = Math.round(x);
  let py = Math.round(y);
  let path = `M${px} ${py}l`;
  for (let n = 0; n < 400 && x < width + 40; n++) {
    if (islands.some((i) => Math.hypot(x - i.x, y - i.y) < i.r - 6)) break;
    const [u1, v1] = velocity(islands, x, y);
    const [u2, v2] = velocity(islands, x + (u1 * step) / 2, y + (v1 * step) / 2);
    x += u2 * step;
    y += v2 * step;
    const nx = Math.round(x);
    const ny = Math.round(y);
    path += `${nx - px} ${ny - py} `;
    px = nx;
    py = ny;
    if (y < -300 || y > height + 300) break;
  }
  return path.trimEnd();
}

export function streamlines(field: Field) {
  const paths: string[] = [];
  const count = Math.ceil(field.height / LINE_GAP);
  for (let n = -6; n < count + 6; n++) {
    const target = (n + 0.5) * LINE_GAP;
    let y = target;
    for (let i = 0; i < 8; i++) y += target - psi(field.islands, -40, y);
    paths.push(trace(field, y));
  }
  return paths.join("");
}
