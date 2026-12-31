import { LINE_GAP, fields } from "./field";
import { compile } from "./gl";

const PLANTED_MAX = 5;
const PLANTED_RADIUS = 44;
const POINTER_RADIUS = 40;
/** e^1.6 is ongeveer 5x: genoeg om het hoofdeiland het hele scherm te laten vullen. */
const MAX_ZOOM_LOG = 1.6;
const SLOTS = 5 + PLANTED_MAX + 1;

const VERTEX = `#version 300 es
in vec2 a;
void main(){ gl_Position = vec4(a, 0., 1.); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes, uBox;
uniform float uTime, uZoom;
uniform vec3 uIsland[${SLOTS}];
out vec4 color;

const vec3 WATER = vec3(.102, .204, .878);
const vec3 LINE = vec3(.561, .635, 1.);
const vec3 LAND = vec3(.902, .925, .561);
const vec3 BUOY = vec3(1., .353, .169);

float hash(float n){ return fract(sin(n * 91.345) * 47453.5453); }

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes * uBox;
  // Camera: inzoomen op het hoofdeiland.
  p = uIsland[0].xy + (p - uIsland[0].xy) / uZoom;
  float px = uBox.x / uRes.x / uZoom;
  float psi = p.y, phi = p.x, land = 0.;
  for (int i = 0; i < ${SLOTS}; i++) {
    vec3 c = uIsland[i];
    if (c.z < .5) continue;
    vec2 d = p - c.xy;
    float r2 = max(dot(d, d), 1.);
    float k = c.z * c.z / r2;
    psi -= d.y * k;
    phi += d.x * k;
    land = max(land, smoothstep(px, -px, sqrt(r2) - c.z));
  }

  float a = psi / ${LINE_GAP.toFixed(1)};
  float id = floor(a);
  float away = abs(fract(a) - .5);
  float aa = max(fwidth(psi) / ${LINE_GAP.toFixed(1)}, .001);

  // Pakketjes die met de stroom meedrijven: elke lijn heeft eigen tempo en fase.
  float h = hash(id);
  float len = mix(420., 900., hash(id + 7.));
  float t = fract(phi / len - uTime * mix(.07, .16, h) + h);
  float packet = smoothstep(.62, .97, t) * smoothstep(1., .975, t);
  float wide = mix(.062, .25, packet);
  float line = smoothstep(wide + aa, wide - aa, away);

  vec3 ink = mix(LINE, vec3(1.), packet);
  if (h > .86) ink = mix(LINE, BUOY, smoothstep(.0, .25, packet));
  color = vec4(mix(mix(WATER, ink, line), LAND, land), 1.);
}`;

type Disc = { x: number; y: number; r: number; target: number };

/**
 * Start de rivier. Zonder WebGL2 gebeurt er niets en blijft de SVG-poster staan.
 * `section` krijgt data-live (maakt de scrollruimte voor de camera) en --zoom,
 * waarmee CSS de titel en labels precies met de shader laat meebewegen.
 */
export function startRiver(
  canvas: HTMLCanvasElement,
  section: HTMLElement,
): (() => void) | undefined {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return;
  const program = compile(gl, VERTEX, FRAGMENT);
  if (!program) return;

  const portrait = matchMedia("(max-aspect-ratio: 1/1)");
  const events = new AbortController();
  const { signal } = events;

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(program);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uRes = uniform("uRes");
  const uBox = uniform("uBox");
  const uTime = uniform("uTime");
  const uZoom = uniform("uZoom");
  const uIsland = uniform("uIsland");
  const slots = new Float32Array(SLOTS * 3);

  let field = fields[portrait.matches ? "staand" : "liggend"];
  let zoom = 1;
  let planted: Disc[] = [];
  const pointer = { x: 0, y: 0, r: 0, target: 0, toX: 0, toY: 0 };

  const locate = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * field.width;
    const y = ((event.clientY - box.top) / box.height) * field.height;
    const [home] = field.islands;
    return { x: home.x + (x - home.x) / zoom, y: home.y + (y - home.y) / zoom };
  };

  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      const { x, y } = locate(event);
      if (pointer.r < 1) Object.assign(pointer, { x, y });
      const free = field.islands.every((i) => Math.hypot(x - i.x, y - i.y) > i.r + 20);
      Object.assign(pointer, { toX: x, toY: y, target: free ? POINTER_RADIUS : 0 });
    },
    { signal },
  );
  canvas.addEventListener("pointerleave", () => (pointer.target = 0), { signal });
  canvas.addEventListener(
    "click",
    (event) => {
      const at = locate(event);
      const room = field.islands.every((i) => Math.hypot(at.x - i.x, at.y - i.y) > i.r + 50);
      if (room) planted = [...planted, { ...at, r: 0, target: PLANTED_RADIUS }].slice(-PLANTED_MAX);
    },
    { signal },
  );
  portrait.addEventListener(
    "change",
    () => {
      field = fields[portrait.matches ? "staand" : "liggend"];
      planted = [];
    },
    { signal },
  );

  const resize = new ResizeObserver(() => {
    const density = Math.min(devicePixelRatio, 1.75);
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    gl.viewport(0, 0, canvas.width, canvas.height);
  });
  resize.observe(canvas);

  section.dataset.live = "";

  let frame = 0;
  let last = 0;
  let time = 0;

  const draw = (now: number) => {
    // Begrensd, zodat de rivier na een pauze niet verspringt.
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt;

    const travelled = -section.getBoundingClientRect().top / (innerHeight * 0.7);
    const next = Math.exp(Math.min(Math.max(travelled, 0), 1) * MAX_ZOOM_LOG);
    if (next !== zoom) {
      zoom = next;
      section.style.setProperty("--zoom", zoom.toFixed(4));
    }

    const ease = 1 - Math.exp(-dt * 7);
    pointer.x += (pointer.toX - pointer.x) * ease;
    pointer.y += (pointer.toY - pointer.y) * ease;
    for (const disc of [pointer, ...planted]) disc.r += (disc.target - disc.r) * ease;

    slots.fill(0);
    [...field.islands, ...planted, pointer].forEach((disc, i) =>
      slots.set([disc.x, disc.y, disc.r], i * 3),
    );
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform2f(uBox, field.width, field.height);
    gl.uniform1f(uTime, time);
    gl.uniform1f(uZoom, zoom);
    gl.uniform3fv(uIsland, slots);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.dataset.ready = "";
    frame = requestAnimationFrame(draw);
  };

  const pause = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const visible = new IntersectionObserver(([entry]) => {
    pause();
    if (entry?.isIntersecting && !gl.isContextLost()) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  });
  visible.observe(canvas);

  canvas.addEventListener(
    "webglcontextlost",
    () => {
      pause();
      delete canvas.dataset.ready;
      delete section.dataset.live;
      section.style.removeProperty("--zoom");
    },
    { signal },
  );

  return () => {
    pause();
    events.abort();
    resize.disconnect();
    visible.disconnect();
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    delete canvas.dataset.ready;
    delete section.dataset.live;
    section.style.removeProperty("--zoom");
  };
}
