/**
 * YOUR FILM: the scene in which the tower is cut, starring whatever was just
 * scanned. Ten seconds, 9:16, made in the person's own browser from the photo
 * and the two prices already on their card. Nothing is uploaded or generated.
 *
 * The hall is the film's hall. It was rendered once with nothing in it, and
 * again as light alone: what a panel's lower, middle and upper third throw into
 * the room, and what the laser throws from three heights
 * (film/yours_plate.py). Those layers are added up here with the product's own
 * colours, so a pink tumbler lights the floor pink.
 *
 * Everything is a function of time. The same second always looks the same, on
 * a phone recording it live and in a still taken from it.
 *
 * The panel is as tall as the asking price. The laser comes down it with the
 * price beside it and stops at the price it was found for, so the part that
 * comes off is, to scale, the part they would have kept.
 */
export interface FilmFacts {
  image: string;
  asking: number;
  found: number;
  /** Already worded for the card: "$59.99". */
  askingText: string;
  foundText: string;
  /** Rounded percent, the figure on the card. */
  markup: number;
  verdict: "HIGH_MARKUP" | "OVERPRICED";
  /** The card says EXACT MATCH, so "same product" may be said. */
  exact: boolean;
  /** The asking price was typed in by the person scanning. */
  typed?: boolean;
  /** Writes a figure between the two the way the card writes prices. */
  write: (value: number) => string;
}

export const FILM_SECONDS = 10;
export const FILM_SOUND = "/film/yours.mp3";
const CUT = 3.2;
const PLATES = { room: "/film/yours-room.webp", bands: "/film/yours-bands.webp", laser: "/film/yours-laser.webp" };
/** What 1.0 stands for in each layer's file (film/yours_web.py). */
const LEVEL = { room: 1.6, bands: 0.75, laser: 2.6 };
/** The camera the layers were taken with, column by column. */
const EYE = [3.82712, 0.026399, -0.085405, -0.085401, 0.328039, -0.307991, 0.996386, 0.996346, 0, 2.162, 0, 0, 0, -10.185841, 17.544867, 17.564163];
const PW = 6.4, PH = 8, PT = 0.5, FRONT = -PT / 2;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A generator that gives the same pieces every time. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Only a verdict against the shop has a part to cut off, and a cut has to be big enough to see. */
export function canFilm(f: { verdict: string; asking: number; found: number; image?: string | null }): boolean {
  return (f.verdict === "HIGH_MARKUP" || f.verdict === "OVERPRICED") && !!f.image && f.found > 0 && f.asking > f.found;
}

/** Where on the panel the honest price is: to scale, inside what the picture can show. */
export const cutHeight = (asking: number, found: number) => PH * clamp(found / asking, 0.1, 0.9);

/** The laser's height, and so the price beside it, at any second. */
export function laserAt(t: number, cut: number): number { return mix(PH, cut, ease(0.95, CUT - 0.35, t)); }

/** Film time to the time the pieces live in: a burst, a held breath, then gravity. */
function pieceTime(t: number): number {
  const q = t - CUT;
  if (q <= 0) return 0;
  const fast = 0.22, slow = 1.45;
  if (q < fast) return q * 1.5;
  if (q < fast + slow) return fast * 1.5 + (q - fast) * 0.24;
  const r = q - fast - slow;
  return fast * 1.5 + slow * 0.24 + r * 0.24 + r * r * 1.1;
}

const QUAD = `attribute vec2 p; varying vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const ROOM = `precision highp float; varying vec2 v; uniform sampler2D room,bands,laser; uniform vec3 b0,b1,b2,L; uniform float up;
vec3 lin(vec4 c,float k){ return pow(c.rgb,vec3(2.6))*k; }
void main(){ vec2 u=vec2(v.x,1.-v.y); vec3 r=lin(texture2D(room,u),${LEVEL.room.toFixed(2)}), b=lin(texture2D(bands,u),${LEVEL.bands.toFixed(2)}), l=lin(texture2D(laser,u),${LEVEL.laser.toFixed(2)});
gl_FragColor=vec4(r*up+(b0*b.r+b1*b.g+b2*b.b)*2.0+vec3(1.,.07,.09)*dot(L,l)*.62,1.); }`;
const PIECE_V = `attribute vec3 p,c,n,vel,ax; attribute vec2 uv; attribute vec3 k; uniform mat4 eye; uniform float q; varying vec2 w; varying vec3 N,P; varying float side,age;
vec3 rot(vec3 x,vec3 a,float t){ float s=sin(t),c0=cos(t); return x*c0+cross(a,x)*s+a*dot(a,x)*(1.-c0); }
void main(){ float t=max(0.,q-k.x); float a=k.y*t; vec3 x=rot(p,ax,a)+c+vel*t+vec3(0.,0.,-3.1)*t*t; N=rot(n,ax,a); P=x; w=uv; side=k.z; age=t; gl_Position=eye*vec4(x,1.); }`;
const PIECE_F = `precision highp float; varying vec2 w; varying vec3 N,P; varying float side,age; uniform sampler2D pic; uniform float lit,z,fire,q;
float strip(vec3 r,vec3 d,float w0){ return smoothstep(w0,1.,dot(r,normalize(d))); }
void main(){ vec3 t=pow(texture2D(pic,w).rgb,vec3(2.2)); vec3 V=normalize(vec3(1.5,-17.5,2.2)-P); vec3 n=normalize(N); if(dot(n,V)<0.) n=-n; vec3 r=reflect(-V,n);
float loose=clamp(age*5.,0.,1.), edge=pow(1.-max(0.,dot(n,V)),4.);
vec3 room=vec3(.62,.55,1.)*strip(r,vec3(-.5,-.35,.8),.90)*2.6+vec3(1.,.16,.22)*strip(r,vec3(.6,-.6,.2),.93)*2.2+vec3(.9,.95,1.)*strip(r,vec3(.15,-.9,.42),.985)*6.;
float d=abs(P.z-z); vec3 hot=vec3(1.,.10,.10)*(exp(-d*22.)*9.+exp(-d*3.2)*.55)*fire; vec3 c;
if(side<.5) c=t*lit*mix(1.,.30,clamp(age*1.6,0.,1.))+(room+vec3(.35,.32,.55)*edge)*loose; else if(side<1.5) c=t*lit*.9+vec3(.55,.62,.9)*.5*loose+vec3(1.,.16,.10)*2.6*exp(-age*5.)*step(.0001,q); else c=vec3(.030,.028,.040)*(1.+2.*max(0.,N.z));
gl_FragColor=vec4(c+hot*(side<1.5?1.:.6),1.); }`;
/** The verdict itself: solid letters standing where the overcharge was. */
const WORD_V = `attribute vec2 p; uniform mat4 eye; uniform vec4 box; uniform float y; varying vec2 v; void main(){ v=p*.5+.5; gl_Position=eye*vec4(p.x*box.x,y,box.y+v.y*box.z,1.); }`;
const WORD_F = `precision highp float; varying vec2 v; uniform sampler2D s; uniform vec3 col; uniform float I,front; void main(){ float a=texture2D(s,vec2(v.x,1.-v.y)).a; if(a<.02) discard; gl_FragColor=vec4(col*I*(front>.5?1.+.35*v.y:.16+.20*front),a); }`;
const SHEET_V = `attribute vec2 p; uniform mat4 eye; uniform float z; varying vec2 v; void main(){ v=p; gl_Position=eye*vec4(p.x*10.,p.y*8.,z,1.); }`;
const SHEET_F = `precision highp float; varying vec2 v; uniform float t,I; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); }
void main(){ vec2 q=v*vec2(10.,8.); float a=n(q*.55+vec2(t*.5,0.))*.5+n(q*1.3-vec2(0.,t*.7))*.3+n(q*3.1+t)*.2; a=smoothstep(.36,.85,a); gl_FragColor=vec4(vec3(1.,.07,.10)*a*I*.75*smoothstep(1.,.15,length(v)),1.); }`;
const BEAM_V = `attribute vec2 p; uniform mat4 eye; uniform vec4 r; varying vec2 v; void main(){ v=p; vec4 a=eye*vec4(p.x*r.x,${(FRONT - 0.03).toFixed(2)},r.y,1.); a.y+=p.y*r.z*a.w; gl_Position=a; }`;
const BEAM_F = `precision highp float; varying vec2 v; uniform float I; uniform vec3 col; void main(){ float d=abs(v.y); float x=smoothstep(1.,.90,abs(v.x)); gl_FragColor=vec4((vec3(1.,.75,.72)*exp(-d*d*900.)*6.+col*exp(-d*16.)*2.2+col*exp(-d*4.)*.18)*I*x,1.); }`;
const SPARK_V = `attribute vec4 s; attribute vec4 d; uniform mat4 eye; uniform float t,cut,size; varying float a;
void main(){ float q=t-s.w; float life=.35+.75*d.w; a=step(0.,q)*max(0.,1.-q/life); vec3 x=vec3(s.x,s.y,s.w<${CUT.toFixed(1)}?s.z:cut)+d.xyz*q+vec3(0.,0.,-4.6)*q*q; gl_Position=eye*vec4(x,1.); gl_PointSize=size*(.5+d.w)*step(.001,a); }`;
const SPARK_F = `precision highp float; varying float a; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.42,.20)*exp(-r*r*5.)*a*7.,1.); }`;
const BLUR = `precision highp float; varying vec2 v; uniform sampler2D s; uniform vec2 d; uniform float cutoff; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=-6;i<=6;i++){ float g=exp(-float(i*i)/14.); vec3 x=texture2D(s,v+d*float(i)).rgb; c+=max(vec3(0.),x-cutoff)*g; w+=g; } gl_FragColor=vec4(min(c/w,vec3(9.)),1.); }`;
const LOOK = `precision highp float; varying vec2 v; uniform sampler2D s,g0,g1,g2; uniform vec2 shake; uniform float t,ex,fringe,zoom; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 u=(v-.5)/zoom+.5+shake; vec2 o=(u-.5)*fringe; vec3 c=vec3(texture2D(s,u+o).r,texture2D(s,u).g,texture2D(s,u-o).b); c+=texture2D(g0,u).rgb*.26+texture2D(g1,u).rgb*.30+texture2D(g2,u).rgb*vec3(.30,.27,.36); c*=ex;
c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); vec2 q=(v-.5)*vec2(.86,.80); c*=1.-dot(q,q)*.95; c+=(h(v*917.+fract(t)*61.)-.5)*.030; gl_FragColor=vec4(c,1.); }`;

type Uniforms = Record<string, number | number[] | Float32Array | { tex: WebGLTexture; unit: number }>;

/** The panel's upper part, broken into flat pieces that still carry the picture. */
export function shatter(cut: number, count = 620) {
  const rnd = seeded(8);
  type Poly = [number, number][];
  const bits: Poly[] = [[[-PW / 2, cut], [PW / 2, cut], [PW / 2, PH], [-PW / 2, PH]]];
  const area = (p: Poly) => Math.abs(p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0)) / 2;
  const whole = area(bits[0]);
  const n = Math.round(clamp(count * (whole / (PW * PH)) * 1.7, 120, count));
  while (bits.length < n) {
    let at = 0, best = 0;
    bits.forEach((p, i) => { const a = area(p) * (0.5 + rnd()); if (a > best) { best = a; at = i; } });
    const [p] = bits.splice(at, 1);
    const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cy = p.reduce((s, q) => s + q[1], 0) / p.length;
    const w = Math.max(...p.map(q => q[0])) - Math.min(...p.map(q => q[0])), h = Math.max(...p.map(q => q[1])) - Math.min(...p.map(q => q[1]));
    const a = (w > h ? 0 : Math.PI / 2) + (rnd() - 0.5) * 1.5, nx = Math.cos(a), ny = Math.sin(a), k = nx * (cx + (rnd() - 0.5) * w * 0.3) + ny * (cy + (rnd() - 0.5) * h * 0.3);
    const side = (keep: 1 | -1) => {
      const out: Poly = [];
      p.forEach((q, i) => {
        const r = p[(i + 1) % p.length], d0 = (nx * q[0] + ny * q[1] - k) * keep, d1 = (nx * r[0] + ny * r[1] - k) * keep;
        if (d0 >= 0) out.push(q);
        if (d0 * d1 < 0) { const u = d0 / (d0 - d1); out.push([mix(q[0], r[0], u), mix(q[1], r[1], u)]); }
      });
      return out;
    };
    for (const q of [side(1), side(-1)]) if (q.length > 2 && area(q) > 1e-4) bits.push(q);
  }
  const out: number[] = [], THIN = 0.022;
  for (const p of bits) {
    const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length, h = (cz - cut) / (PH - cut);
    const near = rnd() < 0.09 ? 7 + rnd() * 5 : 0.8 + rnd() * 3.4;
    const vel = [cx * 0.85 + (rnd() - 0.5) * 2.4, near > 5 || rnd() < 0.45 ? -near : near * 1.1, 1.2 + h * 2.2 + (rnd() - 0.5) * 2.6];
    const a = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], len = Math.hypot(a[0], a[1], a[2]) || 1, ax = a.map(x => x / len);
    const spin = 1.5 + rnd() * 5, wait = h * 0.10 + rnd() * 0.05;
    const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, kind: number) =>
      out.push(x - cx, y, z - cz, cx, FRONT, cz, nx, ny, nz, vel[0], vel[1], vel[2], ax[0], ax[1], ax[2], x / PW + 0.5, 1 - z / PH, wait, spin, kind);
    for (let i = 1; i < p.length - 1; i++) {
      for (const q of [p[0], p[i], p[i + 1]]) put(q[0], -THIN, q[1], 0, -1, 0, 0);
      for (const q of [p[0], p[i + 1], p[i]]) put(q[0], THIN, q[1], 0, 1, 0, 0);
    }
    p.forEach((q, i) => {
      const r = p[(i + 1) % p.length], dx = r[0] - q[0], dz = r[1] - q[1], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l;
      const e: [number, number, number][] = [[q[0], -THIN, q[1]], [q[0], THIN, q[1]], [r[0], THIN, r[1]], [q[0], -THIN, q[1]], [r[0], THIN, r[1]], [r[0], -THIN, r[1]]];
      for (const v of e) put(v[0], v[1], v[2], nx, 0, nz, 1);
    });
  }
  return { data: new Float32Array(out), stride: 20, pieces: bits.length };
}

/** The part that stays: a plain slab, from the floor to the honest price. */
function stub(cut: number): Float32Array {
  const out: number[] = [], X = PW / 2, Y = -FRONT;
  const put = (x: number, y: number, z: number, n: number[], kind: number) => out.push(x, y, z, 0, 0, 0, ...n, 0, 0, 0, 0, 0, 1, x / PW + 0.5, 1 - z / PH, 0, 0, kind);
  const face = (a: number[][], n: number[], kind: number) => [0, 1, 2, 0, 2, 3].forEach(i => put(a[i][0], a[i][1], a[i][2], n, kind));
  face([[-X, -Y, 0], [X, -Y, 0], [X, -Y, cut], [-X, -Y, cut]], [0, -1, 0], 0);
  face([[X, -Y, 0], [X, Y, 0], [X, Y, cut], [X, -Y, cut]], [1, 0, 0], 2);
  face([[-X, -Y, cut], [X, -Y, cut], [X, Y, cut], [-X, Y, cut]], [0, 0, 1], 2);
  return new Float32Array(out);
}

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => {
    const i = new Image();
    if (!src.startsWith("/") && !src.startsWith("data:") && !src.startsWith("blob:")) i.crossOrigin = "anonymous";
    i.onload = () => ok(i); i.onerror = () => no(new Error("picture")); i.src = src;
  });
}

export interface YourFilm {
  canvas: HTMLCanvasElement;
  render: (t: number) => void;
  /** Milliseconds one frame costs here, measured, to choose the size with. */
  measure: () => number;
  resize: (width: number) => void;
  dispose: () => void;
}

export async function buildFilm(f: FilmFacts, fonts: { display: string; text: string }, width = 1080): Promise<YourFilm> {
  const [room, bands, laser, pic] = await Promise.all([load(PLATES.room), load(PLATES.bands), load(PLATES.laser), load(f.image)]);
  await Promise.all([document.fonts.load(`900 100px ${fonts.display}`), document.fonts.load(`600 40px ${fonts.text}`)]).catch(() => {});
  const stage = document.createElement("canvas"), canvas = document.createElement("canvas");
  const gl = stage.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  const ctx = canvas.getContext("2d");
  if (!gl || !ctx) throw new Error("webgl2");

  // The picture, cropped to the panel, and the colour of each third of it.
  const P = document.createElement("canvas"); P.width = 1024; P.height = 1280;
  // A wide picture is not cut down to its middle: it is shown nearly whole, on a soft copy of itself.
  const pc = P.getContext("2d")!, cover = Math.max(P.width / pic.naturalWidth, P.height / pic.naturalHeight), k = Math.min(cover, 1.3 * Math.min(P.width / pic.naturalWidth, P.height / pic.naturalHeight)), dw = pic.naturalWidth * k, dh = pic.naturalHeight * k;
  pc.fillStyle = "#fff"; pc.fillRect(0, 0, P.width, P.height); pc.imageSmoothingQuality = "high";
  if (k < cover) { const s = document.createElement("canvas"); s.width = 12; s.height = 15; s.getContext("2d")!.drawImage(pic, (pic.naturalWidth - pic.naturalHeight * 0.8) / 2, 0, pic.naturalHeight * 0.8, pic.naturalHeight, 0, 0, 12, 15); pc.drawImage(s, 0, 0, P.width, P.height); }
  pc.drawImage(pic, (P.width - dw) / 2, (P.height - dh) / 2, dw, dh);
  const tiny = document.createElement("canvas"); tiny.width = 8; tiny.height = 12; const tc = tiny.getContext("2d", { willReadFrequently: true })!; tc.imageSmoothingQuality = "high"; tc.drawImage(P, 0, 0, 8, 12);
  const px = tc.getImageData(0, 0, 8, 12).data, thirds = [0, 1, 2].map(b => { const s = [0, 0, 0]; for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) for (let c = 0; c < 3; c++) s[c] += Math.pow(px[((8 - b * 4 + y) * 8 + x) * 4 + c] / 255, 2.2) / 32; return s; });
  // A white studio picture is as bright as a lamp: it is turned down to what a dark photo gives.
  const bright = (thirds[0][0] + thirds[1][0] + thirds[2][0] + thirds[0][1] + thirds[1][1] + thirds[2][1]) / 6, level = clamp(0.62 / Math.max(0.12, bright), 0.62, 1.7);

  const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader"); return s; };
  const program = (v: string, fr: string) => { const p = gl.createProgram()!; gl.attachShader(p, shader(gl.VERTEX_SHADER, v)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fr)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("link"); return p; };
  const prog = { room: program(QUAD, ROOM), piece: program(PIECE_V, PIECE_F), sheet: program(SHEET_V, SHEET_F), beam: program(BEAM_V, BEAM_F), spark: program(SPARK_V, SPARK_F), word: program(WORD_V, WORD_F), blur: program(QUAD, BLUR), look: program(QUAD, LOOK) };
  const texture = (src: TexImageSource) => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
  const tex = { room: texture(room), bands: texture(bands), laser: texture(laser), pic: texture(P) };
  // Light brighter than white has to survive until the glow is taken from it.
  const wide = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
  const target = (w: number, h: number) => {
    const t = gl.createTexture()!, b = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.bindTexture(gl.TEXTURE_2D, t);
    if (wide) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [a, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, b, w, h, r: [] as WebGLRenderbuffer[] };
  };
  /** Where the scene is drawn: four samples a pixel, so glass has clean edges. */
  const sharp = (w: number, h: number) => {
    const b = gl.createFramebuffer()!, n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number); gl.bindFramebuffer(gl.FRAMEBUFFER, b);
    const r = [[wide ? gl.RGBA16F : gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].map(([f, at]) => { const x = gl.createRenderbuffer()!; gl.bindRenderbuffer(gl.RENDERBUFFER, x); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, x); return x; });
    return { t: null as WebGLTexture | null, b, w, h, r };
  };
  type Target = ReturnType<typeof target>; type Sharp = ReturnType<typeof sharp>;
  let W = 0, H = 0, main: Target | null = null, raw: Sharp | null = null, glow: [Target, Target][] = [];
  const drop = (x: Target | Sharp) => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.b); x.r.forEach(r => gl.deleteRenderbuffer(r)); };
  const resize = (w: number) => {
    if (w === W) return;
    if (main) drop(main); if (raw) drop(raw); glow.forEach(g => g.forEach(drop));
    W = w; H = Math.round(w * 16 / 9); stage.width = canvas.width = W; stage.height = canvas.height = H;
    main = target(W, H); raw = sharp(W, H); glow = [4, 8, 16].map(s => [target(Math.ceil(W / s), Math.ceil(H / s)), target(Math.ceil(W / s), Math.ceil(H / s))]);
  };
  resize(width);

  const buffer = (d: Float32Array) => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
  const cut = cutHeight(f.asking, f.found), bits = shatter(cut), rest = stub(cut), whole = stub(PH);
  const geo = { quad: buffer(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1])), bits: buffer(bits.data), rest: buffer(rest), whole: buffer(whole), sparks: null as WebGLBuffer | null };
  const word = f.verdict === "HIGH_MARKUP" ? "BUSTED" : "OVERPRICED", tint = f.verdict === "HIGH_MARKUP" ? [1, 0.008, 0.03] : [1, 0.50, 0.02];
  const letters = document.createElement("canvas"), lc = letters.getContext("2d")!; lc.font = `900 400px ${fonts.display}`;
  const lm = lc.measureText(word), lw = lm.width, up = lm.actualBoundingBoxAscent; letters.width = Math.ceil(lw); letters.height = Math.ceil(up + 8);
  lc.font = `900 400px ${fonts.display}`; lc.fillStyle = "#fff"; lc.fillText(word, 0, up + 4);
  const wordTex = texture(letters); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const TALL = Math.min(2.2, PW * letters.height / letters.width);
  const rnd = seeded(3), sp: number[] = [];
  for (let i = 0; i < 700; i++) {
    const burst = i > 300, at = burst ? CUT + rnd() * 0.08 : mix(1.05, CUT - 0.3, rnd()), z = laserAt(at, cut);
    sp.push((rnd() - 0.5) * PW, FRONT - 0.05, z, at, (rnd() - 0.5) * (burst ? 9 : 3), -(rnd() * (burst ? 6 : 1.6)), (rnd() - 0.2) * (burst ? 6 : 2.4), rnd());
  }
  geo.sparks = buffer(new Float32Array(sp));

  const bindProgram = (p: WebGLProgram, u: Uniforms) => {
    gl.useProgram(p);
    for (const [name, v] of Object.entries(u)) {
      const l = gl.getUniformLocation(p, name); if (!l) continue;
      if (typeof v === "number") gl.uniform1f(l, v);
      else if ("tex" in v) { gl.activeTexture(gl.TEXTURE0 + v.unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(l, v.unit); }
      else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v); else gl.uniformMatrix4fv(l, false, v);
    }
  };
  const attrs = (p: WebGLProgram, b: WebGLBuffer, stride: number, list: [string, number, number][]) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    for (const [name, size, off] of list) { const l = gl.getAttribLocation(p, name); if (l < 0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride * 4, off * 4); }
  };
  const quad = (p: WebGLProgram) => { attrs(p, geo.quad, 2, [["p", 2, 0]]); gl.drawArrays(gl.TRIANGLES, 0, 6); };
  const PIECE: [string, number, number][] = [["p", 3, 0], ["c", 3, 3], ["n", 3, 6], ["vel", 3, 9], ["ax", 3, 12], ["uv", 2, 15], ["k", 3, 17]];
  const bind = (t: Target | Sharp | null) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.b : null); gl.viewport(0, 0, t ? t.w : W, t ? t.h : H); };
  /** Where a point in the hall lands on the picture, in parts of its width and height. */
  const at = (x: number, z: number) => { const e = EYE, y = FRONT, q = e[3] * x + e[7] * y + e[11] * z + e[15]; return [(e[0] * x + e[4] * y + e[8] * z + e[12]) / q * 0.5 + 0.5, 0.5 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / q * 0.5]; };

  const scene = (t: number) => {
    const on = ease(0.05, 0.5, t) * (t > 0.16 && t < 0.21 ? 0.35 : 1), z = laserAt(t, cut), after = t - CUT, burst = after > 0;
    const fire = ease(0.75, 0.98, t) * (1 + 4 * Math.exp(-Math.pow(after / 0.09, 2))) * (1 - ease(0.35, 1.1, after)) * (after > -0.3 && after < 0 ? 0.55 : 1);
    const q = pieceTime(t), lit = 1.05 * level * on, end = 1 - 0.55 * ease(7.7, 8.4, t);
    // Each third of the panel lights the room by as much of it as is still standing.
    const alive = [0, 1, 2].map(b => { const lo = b * PH / 3, share = clamp((cut - lo) / (PH / 3)); return burst ? share + (1 - share) * Math.exp(-after * 2.2) : 1; });
    const band = thirds.map((c, b) => c.map(x => x * lit * alive[b] * end));
    // The word lights up like a sign: a stutter, then full.
    const w = after < 0.42 ? 0 : ease(0.42, 0.5, after) * (after > 0.54 && after < 0.60 ? 0.25 : 1) * (1 - ease(4.35, 4.75, after));
    [1, 2].forEach(b => tint.forEach((x, c) => { band[b][c] += x * w * 0.36; })); tint.forEach((x, c) => { band[0][c] += x * w * 0.10; });
    const L = [clamp(1 - Math.abs(z - 1) / 3), z < 4 ? clamp(1 - Math.abs(z - 4) / 3) : clamp(1 - Math.abs(z - 4) / 3.6), clamp(1 - Math.abs(z - 7.6) / 3.6)].map(x => x * fire);
    bind(raw); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    bindProgram(prog.room, { room: { tex: tex.room, unit: 0 }, bands: { tex: tex.bands, unit: 1 }, laser: { tex: tex.laser, unit: 2 }, b0: band[0], b1: band[1], b2: band[2], L, up: ease(0, 0.6, t) * (0.35 + 0.65 * end) }); quad(prog.room);
    gl.enable(gl.DEPTH_TEST);
    const body: Uniforms = { eye: EYE, pic: { tex: tex.pic, unit: 0 }, lit: lit * end, z, fire: fire * end, q: 0 };
    if (w > 0.004) {
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      for (let i = 12; i >= 0; i--) { bindProgram(prog.word, { eye: EYE, box: [PW / 2, cut + 0.16, TALL, 0], y: FRONT + 0.02 + i * 0.045, s: { tex: wordTex, unit: 0 }, col: tint, I: (i ? 0.9 : 1.05) * w, front: i ? 0 : 1 }); quad(prog.word); }
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    }
    bindProgram(prog.piece, body); attrs(prog.piece, burst ? geo.rest : geo.whole, 20, PIECE); gl.drawArrays(gl.TRIANGLES, 0, rest.length / 20);
    if (burst) { bindProgram(prog.piece, { ...body, q }); attrs(prog.piece, geo.bits, 20, PIECE); gl.drawArrays(gl.TRIANGLES, 0, bits.data.length / 20); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    if (fire > 0.01) {
      bindProgram(prog.sheet, { eye: EYE, z, t, I: fire }); quad(prog.sheet); gl.disable(gl.DEPTH_TEST);
      bindProgram(prog.beam, { eye: EYE, r: [PW / 2 + 0.05, z, 0.05, 0], I: fire, col: [1, 0.07, 0.09] }); quad(prog.beam); gl.enable(gl.DEPTH_TEST);
    }
    // The honest price keeps its line, in green.
    const calm = ease(1.25, 1.7, after) * end;
    if (calm > 0.01) { gl.disable(gl.DEPTH_TEST); bindProgram(prog.beam, { eye: EYE, r: [PW / 2 + 0.02, cut, 0.03, 0], I: calm * 0.5, col: [0.07, 0.95, 0.6] }); quad(prog.beam); }
    bindProgram(prog.spark, { eye: EYE, t, cut, size: W * 0.011 }); attrs(prog.spark, geo.sparks!, 8, [["s", 4, 0], ["d", 4, 4]]); gl.enable(gl.DEPTH_TEST); gl.drawArrays(gl.POINTS, 0, 700);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, raw!.b); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, main!.b); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    let from = main!;
    glow.forEach(([a, b], i) => {
      bind(a); bindProgram(prog.blur, { s: { tex: from.t, unit: 0 }, d: [1 / a.w, 0], cutoff: i ? 0 : 0.7 }); quad(prog.blur);
      bind(b); bindProgram(prog.blur, { s: { tex: a.t, unit: 0 }, d: [0, 1 / b.h], cutoff: 0 }); quad(prog.blur); from = b;
    });
    const hit = burst ? Math.exp(-after * 5) : 0;
    bind(null); bindProgram(prog.look, { s: { tex: main!.t, unit: 0 }, g0: { tex: glow[0][1].t, unit: 1 }, g1: { tex: glow[1][1].t, unit: 2 }, g2: { tex: glow[2][1].t, unit: 3 }, t, shake: [Math.sin(t * 91) * 0.008 * hit, Math.sin(t * 77 + 1) * 0.006 * hit], fringe: 0.0008 + 0.012 * hit, ex: 1.05 + 1.2 * (burst ? Math.exp(-after * 9) : 0), zoom: 1 + 0.05 * ease(0, CUT, t) + 0.05 * ease(CUT + 0.2, 8, t) + 0.03 * hit }); quad(prog.look);
  };

  const write = (s: string, x: number, y: number, size: number, o: { a?: number; col?: string; face?: string; weight?: number; align?: CanvasTextAlign; fit?: number; glow?: string } = {}) => {
    const a = o.a ?? 1; if (a <= 0.003) return;
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = o.align ?? "center"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = o.col ?? "#f6f3ff";
    const font = (z: number) => { ctx.font = `${o.weight ?? 900} ${z}px ${o.face ?? fonts.display}`; };
    font(size); if (o.fit) { const w = ctx.measureText(s).width; if (w > o.fit || o.weight === 1000) font(size * o.fit / w); }
    ctx.shadowColor = o.glow ?? "rgba(0,0,0,.65)"; ctx.shadowBlur = W * (o.glow ? 0.03 : 0.022); ctx.fillText(s, x, y); ctx.restore();
  };
  const titles = (t: number) => {
    const u = W / 1080, zoom = 1 + 0.05 * ease(0, CUT, t) + 0.05 * ease(CUT + 0.2, 8, t), y = (z: number) => ((at(0, z)[1] - 0.5) * zoom + 0.5) * H, cx = W / 2, end = 1 - ease(7.6, 8.0, t);
    const z = laserAt(t, cut), run = t < CUT + 0.02;
    // One price, riding the light down: what they ask at the top, what it sells for at the bottom.
    if (run) {
      const on = ease(0.25, 0.6, t), value = mix(f.asking, f.found, clamp((PH - z) / (PH - cut))), top = Math.min(z, PH);
      const s = value >= f.asking - 1e-6 ? f.askingText : value <= f.found + 1e-6 ? f.foundText : f.write(value);
      write(s, cx, y(top) - 34 * u, 150 * u, { a: on, fit: 900 * u });
      write(f.typed ? "The price you were told" : "What they ask", cx, y(PH) - 214 * u, 40 * u, { a: on * (1 - ease(1.0, 1.35, t)), face: fonts.text, weight: 600, col: "#d5cfe6" });
      return;
    }
    const hit = t - CUT, m = ease(0.95, 1.3, hit) * end;
    write(`${f.markup.toLocaleString("en-US")}% markup`, cx, y(cut + 0.16 + TALL) - 40 * u, 118 * u, { a: m, fit: 900 * u });
    const g = ease(1.35, 1.75, hit) * end, low = y(cut);
    write(f.foundText, cx, Math.min(low + 190 * u, y(0) - 90 * u), 176 * u, { a: g, col: "#3df0b0", fit: 860 * u });
    write(`${f.exact ? "Same product, another shop" : "Found at another shop"}. They ask ${f.askingText}`, cx, y(0) + 118 * u, 38 * u, { a: g, face: fonts.text, weight: 600, col: "#e6e1f2", fit: 940 * u });
    if (f.typed) write("Asking price typed in by the person scanning", cx, y(0) + 172 * u, 30 * u, { a: g, face: fonts.text, weight: 600, col: "#d5cfe6", fit: 940 * u });
    // The last word: whose machine it was, and whose turn it is.
    const e = ease(8.15, 8.55, t), e2 = ease(8.5, 8.9, t);
    write("What are you", cx, H * 0.135, 150 * u, { a: e, fit: 940 * u }); write("about to buy?", cx, H * 0.135 + 142 * u, 150 * u, { a: e, fit: 940 * u });
    write("bustedlab.com", cx, y(0) + 150 * u, 92 * u, { a: e2, col: "#bba6ff" });
  };
  const render = (t: number) => { scene(t); ctx.drawImage(stage, 0, 0); titles(t); if (t < 0.12) { ctx.save(); ctx.globalAlpha = 1 - t / 0.12; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); ctx.restore(); } };
  return {
    canvas, render, resize,
    measure: () => { const one = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < 4; i++) { render(CUT + 0.4 + i * 0.03); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); } return (performance.now() - t0) / 4; },
    dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

/** The recording a phone can put in its gallery comes first. */
export function recordingType(): string | null {
  if (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) return null;
  return ["video/mp4;codecs=avc1.64002A,mp4a.40.2", "video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(x => MediaRecorder.isTypeSupported(x)) ?? null;
}
