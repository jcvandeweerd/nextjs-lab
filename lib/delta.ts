import { type Flow, createFlow, relax, velocityAt } from "./flow";
import { compile } from "./gl";

const MAX_DROPS = 170;
const TRAIL = 30;
const LINE_PX = 15;
/** Binnen een frame van 16,7 ms blijft zo ruimte over voor tekenen en scrollen. */
const SOLVER_BUDGET_MS = 4;
const CONVERGED = 0.002;

const FIELD_VERTEX = `#version 300 es
in vec2 a;
out vec2 uv;
void main(){ uv = vec2(a.x, -a.y) * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

const FIELD_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
uniform sampler2D uPsi, uWord;
uniform vec2 uGrid;
uniform vec3 uPointer;
uniform float uGap;
out vec4 color;

const vec3 WATER = vec3(1., .353, .169);
const vec3 LINE = vec3(1., .72, .61);
const vec3 LAND = vec3(.039, .067, .251);

float cell(ivec2 c){ return texelFetch(uPsi, clamp(c, ivec2(0), ivec2(uGrid) - 1), 0).r; }
float sampled(vec2 p){
  vec2 f = floor(p), t = p - f;
  ivec2 c = ivec2(f);
  return mix(mix(cell(c), cell(c + ivec2(1, 0)), t.x),
             mix(cell(c + ivec2(0, 1)), cell(c + ivec2(1, 1)), t.x), t.y);
}

void main(){
  vec2 p = uv * (uGrid - 1.);
  float psi = sampled(p) / uGap;
  float away = abs(fract(psi) - .5);
  float aa = max(fwidth(psi), .001);
  float line = smoothstep(.07 + aa, .07 - aa, away) * smoothstep(1.6, .7, aa);
  float word = texture(uWord, uv).r;
  float d = distance(p, uPointer.xy);
  float land = max(smoothstep(.2, .8, word), smoothstep(.6, -.6, d - uPointer.z));
  color = vec4(mix(mix(WATER, LINE, line), LAND, land), 1.);
}`;

const DROP_VERTEX = `#version 300 es
in vec3 a;
uniform vec2 uGrid;
void main(){
  gl_Position = vec4(vec2(a.x, uGrid.y - 1. - a.y) / (uGrid - 1.) * 2. - 1., 0., 1.);
  gl_PointSize = a.z;
}`;

const DROP_FRAGMENT = `#version 300 es
precision mediump float;
out vec4 color;
void main(){
  if (distance(gl_PointCoord, vec2(.5)) > .5) discard;
  color = vec4(1.);
}`;

type Scene = { flow: Flow; ratio: number; gap: number; drops: number };

/** Tekent elke letter apart, zodat elke letter zijn eigen psi krijgt. */
function layout(canvas: HTMLCanvasElement, word: string, family: string) {
  const { width, height } = canvas;
  const sheet = new OffscreenCanvas(width, height);
  const ink = sheet.getContext("2d", { willReadFrequently: true });
  if (!ink) return null;

  const font = (size: number) => `800 ${size}px ${family}`;
  ink.font = font(100);
  ink.fontStretch = "semi-expanded";
  const boxes = [...word].map((letter) => {
    const m = ink.measureText(letter);
    return {
      letter,
      left: m.actualBoundingBoxLeft,
      wide: m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
    };
  });
  const space = 15;
  const total = boxes.reduce((sum, b) => sum + b.wide, space * (boxes.length - 1));
  const size = Math.min((width * 0.86) / total, (height * 0.74) / 100) * 100;
  const k = size / 100;
  const baseline = height / 2 + size * 0.36;

  const columns = Math.min(Math.round(canvas.clientWidth / 3), 380);
  const ratio = width / columns;
  const flow = createFlow(columns, Math.round(height / ratio));

  ink.font = font(size);
  ink.fontStretch = "semi-expanded";
  ink.fillStyle = "#fff";
  let x = (width - total * k) / 2;
  const taken = new Uint8Array(flow.psi.length);
  boxes.forEach(({ letter, left, wide }, n) => {
    ink.fillText(letter, x + left * k, baseline);
    x += (wide + space) * k;
    const pixels = ink.getImageData(0, 0, width, height).data;
    // Om en om een hogere en lagere waarde: het verschil is het debiet tussen twee letters.
    const value = flow.height * (0.5 + (n % 2 ? 0.13 : -0.13));
    for (let gy = 1; gy < flow.height - 1; gy++)
      for (let gx = 1; gx < flow.width - 1; gx++) {
        const i = gy * flow.width + gx;
        const px = Math.floor((gx / (flow.width - 1)) * (width - 1));
        const py = Math.floor((gy / (flow.height - 1)) * (height - 1));
        if (taken[i] || pixels[(py * width + px) * 4]! < 128) continue;
        taken[i] = 1;
        flow.fixed[i] = 1;
        flow.psi[i] = value;
      }
  });
  return { sheet, flow, ratio };
}

/** Start de delta. Zonder WebGL2 blijft het woord als gewone tekst staan. */
export function startDelta(
  canvas: HTMLCanvasElement,
  word: string,
  family: string,
): (() => void) | undefined {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return;
  const field = compile(gl, FIELD_VERTEX, FIELD_FRAGMENT);
  const drop = compile(gl, DROP_VERTEX, DROP_FRAGMENT);
  if (!field || !drop) return;

  const events = new AbortController();
  const { signal } = events;
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const points = new Float32Array(MAX_DROPS * TRAIL * 3);
  const carry = new Float32Array(MAX_DROPS);
  const trail = gl.createBuffer();

  const texture = (unit: number, filter: number) => {
    const handle = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, handle);
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, filter],
      [gl.TEXTURE_MAG_FILTER, filter],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    return handle;
  };
  const psiTexture = texture(0, gl.NEAREST);
  const wordTexture = texture(1, gl.LINEAR);

  let scene: Scene | null = null;
  let density = 1;
  const pointer = { x: 0, y: 0, r: 0, toX: 0, toY: 0, target: 0 };

  const spawn = (n: number, anywhere: boolean) => {
    if (!scene) return;
    const { width, height } = scene.flow;
    const x = anywhere ? Math.random() * width : 1;
    const y = Math.random() * height;
    for (let t = 0; t < TRAIL; t++) points.set([x, y, 0], (n * TRAIL + t) * 3);
  };

  const build = () => {
    density = Math.min(devicePixelRatio, 1.75);
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    if (!canvas.width || !canvas.height) return;
    const made = layout(canvas, word, family);
    if (!made) return;
    const drops = Math.min(Math.round(canvas.clientWidth / 9), MAX_DROPS);
    scene = { flow: made.flow, ratio: made.ratio, gap: (LINE_PX * density) / made.ratio, drops };
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, made.sheet);
    for (let n = 0; n < drops; n++) spawn(n, true);
  };

  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (!scene) return;
      const box = canvas.getBoundingClientRect();
      const x = ((event.clientX - box.left) / box.width) * scene.flow.width;
      const y = ((event.clientY - box.top) / box.height) * scene.flow.height;
      if (pointer.r < 0.5) Object.assign(pointer, { x, y });
      Object.assign(pointer, { toX: x, toY: y, target: (34 * density) / scene.ratio });
    },
    { signal },
  );
  for (const type of ["pointerleave", "pointercancel", "pointerup"] as const)
    canvas.addEventListener(type, () => (pointer.target = 0), { signal });

  /** Legt het cursoreiland tijdelijk vast in het rooster en rekent verder. */
  const solve = ({ flow }: Scene) => {
    const pinned: number[] = [];
    const { x, y, r } = pointer;
    if (r > 0.8) {
      const cx = Math.min(Math.max(Math.round(x), 0), flow.width - 1);
      const cy = Math.min(Math.max(Math.round(y), 0), flow.height - 1);
      const value = flow.psi[cy * flow.width + cx]!;
      for (let gy = Math.max(1, Math.floor(y - r)); gy <= Math.min(flow.height - 2, y + r); gy++)
        for (let gx = Math.max(1, Math.floor(x - r)); gx <= Math.min(flow.width - 2, x + r); gx++) {
          const i = gy * flow.width + gx;
          if (flow.fixed[i] || Math.hypot(gx - x, gy - y) > r) continue;
          flow.psi[i] = value;
          flow.fixed[i] = 1;
          pinned.push(i);
        }
    }
    const until = performance.now() + SOLVER_BUDGET_MS;
    while (relax(flow) > CONVERGED && performance.now() < until);
    for (const i of pinned) flow.fixed[i] = 0;
  };

  /** Vaste staplengte: sporen blijven gesloten, ook waar het water versnelt. */
  const flowDrops = ({ flow, ratio, drops }: Scene, dt: number) => {
    const stride = (2 * density) / ratio;
    const pace = (dt * 95 * density) / ratio;
    for (let n = 0; n < drops; n++) {
      const head = n * TRAIL * 3;
      let budget = carry[n]!;
      for (let step = 0; step < 24; step++) {
        const x = points[head]!;
        const y = points[head + 1]!;
        const [u, v] = velocityAt(flow, x, y);
        const speed = Math.hypot(u, v);
        if (x >= flow.width - 2 || speed < 0.02) {
          spawn(n, speed < 0.02);
          budget = 0;
          break;
        }
        if (step === 0) budget += speed * pace;
        if (budget < stride) break;
        budget -= stride;
        points.copyWithin(head + 3, head, head + (TRAIL - 1) * 3);
        points[head] = x + (u / speed) * stride;
        points[head + 1] = y + (v / speed) * stride;
      }
      carry[n] = Math.min(budget, stride);
      for (let t = 0; t < TRAIL; t++) points[head + t * 3 + 2] = 5.5 * density * (1 - t / TRAIL);
    }
  };

  const attribute = (program: WebGLProgram, buffer: WebGLBuffer, size: number) => {
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const at = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
  };
  const uniforms = {
    psi: gl.getUniformLocation(field, "uPsi"),
    word: gl.getUniformLocation(field, "uWord"),
    grid: gl.getUniformLocation(field, "uGrid"),
    pointer: gl.getUniformLocation(field, "uPointer"),
    gap: gl.getUniformLocation(field, "uGap"),
    dropGrid: gl.getUniformLocation(drop, "uGrid"),
  };

  let frame = 0;
  let last = 0;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (!scene) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const { flow, gap, drops } = scene;

    const ease = 1 - Math.exp(-dt * 9);
    pointer.x += (pointer.toX - pointer.x) * ease;
    pointer.y += (pointer.toY - pointer.y) * ease;
    pointer.r += (pointer.target - pointer.r) * ease;
    solve(scene);
    flowDrops(scene, dt);

    attribute(field, quad, 2);
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R32F,
      flow.width,
      flow.height,
      0,
      gl.RED,
      gl.FLOAT,
      flow.psi,
    );
    gl.uniform1i(uniforms.psi, 0);
    gl.uniform1i(uniforms.word, 1);
    gl.uniform2f(uniforms.grid, flow.width, flow.height);
    gl.uniform3f(uniforms.pointer, pointer.x, pointer.y, pointer.r);
    gl.uniform1f(uniforms.gap, gap);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    attribute(drop, trail, 3);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW);
    gl.uniform2f(uniforms.dropGrid, flow.width, flow.height);
    gl.drawArrays(gl.POINTS, 0, drops * TRAIL);
    canvas.dataset.ready = "";
  };

  const pause = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const visible = new IntersectionObserver(([entry]) => {
    pause();
    if (!entry?.isIntersecting || gl.isContextLost()) return;
    if (!scene) build();
    last = performance.now();
    frame = requestAnimationFrame(draw);
  });
  visible.observe(canvas);

  // Alleen op breedte: mobiele browsers veranderen de hoogte tijdens het scrollen.
  let measured = canvas.clientWidth;
  const resize = new ResizeObserver(() => {
    if (!scene || canvas.clientWidth === measured) return;
    measured = canvas.clientWidth;
    build();
  });
  resize.observe(canvas);

  canvas.addEventListener(
    "webglcontextlost",
    () => {
      pause();
      delete canvas.dataset.ready;
    },
    { signal },
  );

  return () => {
    pause();
    events.abort();
    visible.disconnect();
    resize.disconnect();
    for (const buffer of [quad, trail]) gl.deleteBuffer(buffer);
    for (const handle of [psiTexture, wordTexture]) gl.deleteTexture(handle);
    for (const program of [field, drop]) gl.deleteProgram(program);
    delete canvas.dataset.ready;
  };
}
