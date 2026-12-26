/**
 * THE HOLOGRAM: the shopper's own photo, lifted into light.
 *
 * About 13,000 points of the photo in WebGL, each with the photo's own
 * colour. What stands out from the picture's border colour is raised towards
 * the viewer, so the product comes forward and the backdrop falls away. It is
 * a drawing of the photo and claims nothing about it: what the machine finds
 * is said in words around it, from the scan's real events.
 *
 * One small canvas and one draw call a frame, so a phone inside an in-app
 * browser keeps up. Returns null where WebGL is missing, and the screen then
 * keeps the plain photo.
 */
export interface Hologram {
  /** 0 is the scattered cloud, 1 the formed photo. Eased inside. */
  form(target: number): void;
  /** Turns the beam green when the product is locked. */
  lock(): void;
  stop(): void;
}

const GRID = 116;

const VERTEX = `
attribute vec3 p; attribute vec3 c; attribute vec4 r;
uniform float t, f, k, a, s, near;
varying vec4 v;
void main(){
  float e = clamp(f * 1.5 - r.w * 0.5, 0.0, 1.0);
  e = e * e * (3.0 - 2.0 * e);
  vec3 q = mix(p + (r.xyz - 0.5) * vec3(2.6, 2.6, 2.2), p, e);
  q.z += sin(t * 1.7 + p.x * 5.0 + p.y * 3.0) * 0.012;
  float y = sin(t * 0.55) * 0.52, x = sin(t * 0.4 + 1.0) * 0.13;
  q = vec3(q.x * cos(y) + q.z * sin(y), q.y, q.z * cos(y) - q.x * sin(y));
  q = vec3(q.x, q.y * cos(x) - q.z * sin(x), q.z * cos(x) + q.y * sin(x));
  float w = 2.7 - q.z;
  gl_Position = vec4(q.x * 2.05 / w * a, q.y * 2.05 / w, 0.0, 1.0);
  float d = abs(p.y - (1.15 - mod(t * 0.62, 1.45) * 1.7));
  float beam = exp(-d * d * 420.0);
  gl_PointSize = s * (1.0 + beam * 1.1) * (2.7 / w) * mix(0.75, 1.0, e);
  vec3 ink = c * 0.9 + vec3(0.12, 0.09, 0.24);
  vec3 light = mix(vec3(1.0, 0.34, 0.42), vec3(0.16, 0.95, 0.70), k);
  v = vec4(ink * (0.72 + 0.5 * near * smoothstep(-0.08, 0.24, p.z)) + light * beam * 0.95, mix(0.25, 0.34 + 0.6 * smoothstep(-0.07, 0.12, p.z), e) + beam * 0.4);
}`;

const FRAGMENT = `
precision mediump float; varying vec4 v;
void main(){
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(v.rgb, v.a * smoothstep(0.5, 0.18, d));
}`;

/** The photo as points: position, colour, and a fixed random start for each. */
function pointsOf(image: HTMLImageElement): Float32Array | null {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = GRID;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  // The same square crop the photo frame shows (object-fit: cover).
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  if (!side) return null;
  ctx.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, GRID, GRID);
  let px: Uint8ClampedArray;
  try {
    px = ctx.getImageData(0, 0, GRID, GRID).data;
  } catch {
    return null;
  }
  const at = (x: number, y: number) => (y * GRID + x) * 4;
  // The backdrop's colour, from the border.
  const edge = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < GRID; i += 2) {
    for (const [x, y] of [[i, 1], [i, GRID - 2], [1, i], [GRID - 2, i]]) {
      for (let k = 0; k < 3; k++) edge[k] += px[at(x, y) + k];
      n++;
    }
  }
  for (let k = 0; k < 3; k++) edge[k] /= n;
  const raw = new Float32Array(GRID * GRID);
  for (let i = 0; i < raw.length; i++) {
    const d = Math.hypot(px[i * 4] - edge[0], px[i * 4 + 1] - edge[1], px[i * 4 + 2] - edge[2]) / 260;
    raw[i] = Math.min(1, d * 1.5);
  }
  // Softened, so the relief is a surface rather than noise.
  let depth = raw;
  for (let pass = 0; pass < 6; pass++) {
    const next = new Float32Array(depth.length);
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        let sum = 0, c = 0;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= GRID || yy >= GRID) continue;
            sum += depth[yy * GRID + xx];
            c++;
          }
        }
        next[y * GRID + x] = sum / c;
      }
    }
    depth = next;
  }
  const out = new Float32Array(GRID * GRID * 10);
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const i = y * GRID + x;
      const u = (x / (GRID - 1)) * 2 - 1, v = 1 - (y / (GRID - 1)) * 2;
      out.set([
        u * 0.92, v * 0.92, depth[i] * 0.34 - 0.1,
        px[i * 4] / 255, px[i * 4 + 1] / 255, px[i * 4 + 2] / 255,
        Math.random(), Math.random(), Math.random(), Math.random(),
      ], i * 10);
    }
  }
  return out;
}

/** `onLost` is called if the phone takes the drawing surface away, so the photo itself can come back. */
export function startHologram(canvas: HTMLCanvasElement, image: HTMLImageElement, onLost: () => void): Hologram | null {
  const points = pointsOf(image);
  const gl = points && canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: false, powerPreference: "low-power" });
  if (!points || !gl) return null;

  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  for (const [name, size, offset] of [["p", 3, 0], ["c", 3, 12], ["r", 4, 24]] as const) {
    const where = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(where);
    gl.vertexAttribPointer(where, size, gl.FLOAT, false, 40, offset);
  }
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const u = { t: uniform("t"), f: uniform("f"), k: uniform("k"), a: uniform("a"), s: uniform("s"), near: uniform("near") };
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);
  gl.clearColor(0, 0, 0, 0);

  let form = 0, formTarget = 1, lock = 0, lockTarget = 0, frame = 0, last = performance.now(), time = 0;
  const draw = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    form += (formTarget - form) * Math.min(1, dt * 2.6);
    lock += (lockTarget - lock) * Math.min(1, dt * 4);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.t, time);
    gl.uniform1f(u.f, form);
    gl.uniform1f(u.k, lock);
    gl.uniform1f(u.a, h / Math.max(1, w));
    gl.uniform1f(u.s, (h / GRID) * 1.02);
    gl.uniform1f(u.near, 1);
    gl.drawArrays(gl.POINTS, 0, GRID * GRID);
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  const lost = () => { cancelAnimationFrame(frame); onLost(); };
  canvas.addEventListener("webglcontextlost", lost, { once: true });
  return {
    form(target) { formTarget = target; },
    lock() { lockTarget = 1; },
    stop() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
