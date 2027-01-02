/**
 * THE HALL A SCAN HAPPENS IN.
 *
 * The introduction film's market, drawn live: everything for sale standing
 * over black water to the horizon, and in the middle of it the visitor's own
 * photo. The listings that come forward are the real ones the engine is
 * looking at (ScanningScreen.tsx says where each one is and what was decided
 * about it); the thousands behind them are scenery, and nothing on the screen
 * counts them.
 *
 * It only draws. Every position and every state is handed in, so the same
 * screen works without it: when WebGL 2 is missing or a picture will not
 * load, ScanningScreen shows the plain version instead.
 */
import { BLUR, LOOK, QUAD, clamp, ease, kit, loadPicture, mix, seeded, type Target } from "@/lib/gl";

export type HallStatus = "found" | "comparing" | "same" | "close" | "no" | "skip";

export interface HallPane {
  id: string;
  /** Centre and size on the page, in CSS pixels. */
  x: number;
  y: number;
  w: number;
  h: number;
  opacity: number;
  status: HallStatus;
  /** Milliseconds since it got that status, as the eye sees it. */
  age: number;
  /** Done with: it goes under. */
  away: boolean;
  /** Where it stands round the photo, for depth and turn. */
  slot: number;
}

export interface HallView {
  hero: { x: number; y: number; w: number; h: number };
  panes: HallPane[];
  /** Where the water meets the sky, in CSS pixels from the top. */
  horizon: number;
  /** 0 reading the photo, 1 searching, 2 comparing, 3 finding the price, 4 known. */
  stage: number;
  /** Set when the two stand side by side. */
  winner: string;
  /** Set when the scan is over and nothing was proven. */
  lost: boolean;
}

const DEPTH = 150, NEAR = 5, CAM = 1.3, HERO = 9;
const V3 = { white: [0.92, 0.9, 1], red: [1, 0.07, 0.12], green: [0.03, 0.86, 0.5], violet: [0.42, 0.28, 1] };

const PROJECT = `uniform vec4 lens; uniform float mir; vec4 eye(vec3 p){ float y=(mir>.5?-p.y:p.y)-${CAM.toFixed(2)}; return vec4(p.x*lens.x+p.z*lens.w, y*lens.y+p.z*lens.z, p.z*1.0027-.2003, p.z); }`;

/** Everything else there is: one dark plate of glass each, lit as the light passes it. */
const CROWD_V = `precision highp float; attribute vec2 q; attribute vec4 a; attribute vec4 b; uniform float fly,wave,pulse,kill,quiet,wide; varying vec2 u; varying vec4 lit; ${PROJECT}
void main(){ float z=${NEAR.toFixed(1)}+mod(a.z-fly,${DEPTH.toFixed(1)}); float s=a.w; float c=cos(b.x),n=sin(b.x); vec2 o=q*vec2(.5,.6)*s; vec3 p=vec3(a.x+o.x*c, a.y+(q.y*.5+.5)*1.2*s, z+o.x*n);
gl_Position=eye(p); float cell=floor(b.y+.5); vec2 at=vec2(mod(cell,5.),floor(cell/5.)); u=(at+vec2(q.x*.5+.5,.5-q.y*.5)*vec2(.985,.985)+.0075)/5.;
float on=smoothstep(0.,7.,wave-z), edge=exp(-pow((pulse-z)/5.,2.)); float gone=smoothstep(0.,2.,kill-z), red=exp(-max(0.,kill-z)*.16)*gone;
float far=(1.-smoothstep(${(DEPTH * 0.62).toFixed(1)},${(DEPTH * 0.97).toFixed(1)},z))*smoothstep(${NEAR.toFixed(1)},${(NEAR + 5).toFixed(1)},z);
vec2 sc=gl_Position.xy/gl_Position.w*vec2(wide,1.); float calm=mix(1.,smoothstep(.25,1.05,length(sc*vec2(.9,1.))),quiet);
lit=vec4(far*calm*(.085+.56*on*(.6+.4*b.z)+2.2*edge)*(1.-gone*.96), red*far*calm, far*calm*(edge*1.6+on*.10)*(1.-gone), 0.); }`;
const CROWD_F = `precision highp float; uniform sampler2D s; varying vec2 u; varying vec4 lit;
void main(){ vec3 c=texture2D(s,u).rgb; c=c*c*1.35; vec2 f=fract(u*5.); float e=1.-smoothstep(.0,.022,min(min(f.x,1.-f.x)*.83,min(f.y,1.-f.y))); float g=dot(c,vec3(.3,.6,.1));
gl_FragColor=vec4(c*lit.x+vec3(1.,.05,.09)*(g*2.6+e*.8)*lit.y+vec3(.55,.45,1.)*e*lit.z,1.); }`;

/** Sky and water in one: the water is what stands over it, upside down, broken by ripples. */
const WATER = `precision highp float; varying vec2 v; uniform sampler2D r; uniform vec2 px; uniform float hz,t,foc,dawn; uniform vec3 pool,tint;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); }
void main(){ float y=(v.y-hz)*px.y; vec3 violet=vec3(.16,.09,.46);
 if(y>0.){ float k=y/px.y; gl_FragColor=vec4(violet*dawn*(exp(-k*9.)*.34+exp(-k*60.)*.5)*(.6+.4*exp(-pow((v.x-.5)*2.2,2.))),1.); return; }
 float z=${CAM.toFixed(2)}*foc/max(1.,-y), x=(v.x-.5)*px.x/foc*z; vec2 w=vec2(x*.9,z*.42); float a=n(w*2.1+vec2(t*.10,t*.34))-.5, b=n(w*5.3-vec2(t*.22,-t*.5))-.5, c=n(w*vec2(.5,1.2)+t*.12)-.5; float rough=1./(1.+z*.05);
 vec2 o=vec2(a*.010+b*.004,(a*.030+b*.016+c*.02))*rough; vec3 m=vec3(0.); float s=0.; float j=(h(v*917.)-.5)*.7; for(int i=0;i<13;i++){ float f=(float(i)-6.+j)/6.; float g=exp(-f*f*1.2); m+=texture2D(r,clamp(vec2(v.x,v.y)+o+vec2(b*.002*f,f*(.006+.030*rough*abs(c)+.010*rough)),0.,1.)).rgb*g; s+=g; } m/=s;
 float fres=mix(.40,.92,exp(-(-y)/px.y*3.2)); vec3 col=m*fres*vec3(.86,.86,1.)+violet*dawn*(.018+.30*exp(y/px.y*26.)+.05*exp(y/px.y*5.)*(.7+a));
 float d=length(vec2(x-pool.x,(z-pool.y)*.55)); float spark=pow(clamp(n(w*vec2(7.,2.6)+vec2(0.,t*.8))*.62+n(w*vec2(15.,5.)-vec2(t*.5,0.))*.5,0.,1.),5.); col+=tint*pool.z*(exp(-d*d*.10)*.055+exp(-d*d*.05)*spark*.24); gl_FragColor=vec4(col,1.); }`;

/** A pane that matters: real glass thickness, its own picture, and an edge that says what was decided. */
const PANE_V = `precision highp float; attribute vec2 q; uniform vec3 at,turn; uniform float roll; uniform vec2 hinge; uniform vec2 half_; varying vec2 w; varying float up; ${PROJECT}
void main(){ w=q*(half_+.55); float cr=cos(roll),sr=sin(roll); vec2 g=w-hinge; g=vec2(g.x*cr-g.y*sr,g.x*sr+g.y*cr)+hinge; vec3 p=vec3(g,turn.z); float cy=cos(turn.x),sy=sin(turn.x),cx=cos(turn.y),sx=sin(turn.y); p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx); p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy)+at; up=p.y; gl_Position=eye(p); }`;
const PANE_F = `precision highp float; uniform sampler2D s; uniform vec2 half_,crop,texel; uniform vec3 edge,hotc; uniform float ink,hot; uniform vec2 part; uniform float dot1,glow,rim,lum,grey,alpha,scan,lines,t,sheen; varying vec2 w; varying float up;
float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; } float l(vec2 u){ return dot(texture2D(s,u).rgb,vec3(.3,.6,.1)); }
void main(){ float R=min(half_.x,half_.y)*.13, d=box(w,half_,R), aa=dot1*1.1; float in_=1.-smoothstep(-aa,aa,d); if(up<0.) in_=0.;
 if(ink>.5){ float m=texture2D(s,w/half_*vec2(.5,-.5)+.5).r; if(abs(w.x)>half_.x||abs(w.y)>half_.y||up<0.) m=0.; float a=m*alpha; gl_FragColor=vec4((rim>.5?edge*.42:edge*edge*1.15)*glow*a,a); return; }
 float cutd=max(part.x-w.y,w.y-part.y); in_*=1.-smoothstep(-aa,aa,cutd); float seam=exp(-pow(cutd/(aa+.012),2.))*step(d,0.)*step(0.,up); float line=1.-smoothstep(0.,aa+.006*half_.y,abs(d+.006*half_.y));
 if(rim>.5) line*=step(cutd,0.); float halo=step(cutd,0.)*exp(-max(0.,d)*11./(half_.y+.25))*smoothstep(.53,.0,d)*(1.-in_)*step(0.,up);
 if(rim>.5){ gl_FragColor=vec4((edge*(line*(.05+glow*.07))+hotc*seam*hot*.55)*alpha,(line*.5+in_*.10)*alpha*step(0.,up)); return; }
 vec2 u=(w/half_*vec2(.5,-.5))*crop+.5; vec3 c=texture2D(s,u).rgb; c*=c; float g=dot(c,vec3(.3,.6,.1)); c=mix(c,vec3(g)*vec3(.50,.46,.56),grey)*lum;
 float k=w.y/half_.y*.5+.5;
 if(lines>.001){ float gx=l(u+vec2(texel.x,0.))-l(u-vec2(texel.x,0.)),gy=l(u+vec2(0.,texel.y))-l(u-vec2(0.,texel.y)); float e=smoothstep(.035,.20,length(vec2(gx,gy))); float past=k-scan; float trail=past>0.?exp(-past*2.1):0.; c=mix(c,c*.10,trail*lines); c+=vec3(.50,.38,1.)*e*trail*lines*2.6; c+=vec3(.86,.82,1.)*exp(-pow(past*half_.y*70.,2.))*lines*3.+vec3(.42,.30,1.)*exp(-abs(past)*22.)*lines*.30; }
 float gl=smoothstep(.0,.16,.16-abs(fract((w.x/half_.x*.35+w.y/half_.y*.2)*.5+.5-sheen)-.5)); c+=vec3(.7,.68,1.)*gl*.05;
 c+=hotc*(seam*hot*3.2+exp(-max(0.,-cutd)*5.)*hot*.34); c+=edge*line*step(cutd,0.)*(.16+glow*2.3)+edge*exp(d*22./half_.y)*glow*.16; gl_FragColor=vec4(c*in_+edge*halo*glow*.17,max(in_,0.)*alpha); gl_FragColor.rgb*=alpha; }`;

/** A line of light between the photo and a listing it is being compared with. */
const BEAM_V = `precision highp float; attribute vec2 q; uniform vec2 from,to,px; uniform float fat; varying vec2 w; void main(){ vec2 d=to-from; float l=max(1.,length(d)); vec2 n=vec2(-d.y,d.x)/l; w=vec2(q.x*.5+.5,q.y); vec2 p=mix(from,to,w.x)+n*q.y*fat; gl_Position=vec4(p/px*2.-1.,0.,1.); gl_Position.y*=-1.; }`;
const BEAM_F = `precision highp float; varying vec2 w; uniform vec3 tint; uniform float a,t,whole; void main(){ float c=exp(-w.y*w.y*26.)+exp(-w.y*w.y*4.)*.16; float run=pow(.5+.5*sin(w.x*19.-t*9.),18.)+pow(.5+.5*sin(w.x*13.+t*7.),26.); float ends=smoothstep(0.,.18,w.x)*smoothstep(1.,.94,w.x); gl_FragColor=vec4(tint*c*(mix(.55+run*2.2,2.2,whole))*mix(ends,1.,whole)*a,0.); }`;

/** Sparks where light meets glass. Each knows where and when it was struck. */
const SPARK_V = `precision highp float; attribute vec4 s; attribute vec4 d; uniform float t,size; varying float a; ${PROJECT}
void main(){ float q=t-s.w, life=.35+.9*d.w; a=step(0.,q)*max(0.,1.-q/life); vec3 p=s.xyz+d.xyz*q*(1.-.25*q)+vec3(0.,-3.6,0.)*q*q; a*=step(0.,p.y); gl_Position=eye(p); gl_PointSize=max(1.,size*(.4+d.w)/max(1.,p.z))*step(.001,a); }`;
const SPARK_F = `precision highp float; varying float a; uniform vec3 tint; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4((tint*exp(-r*r*4.)*3.+vec3(1.,.8,.7)*exp(-r*r*18.)*5.)*a*a,0.); }`;

export interface Hall {
  /** A picture for the photo ("hero") or a listing. Resolves false when it will not load. */
  picture(id: string, src: string): Promise<boolean>;
  /** True once that picture can be drawn. */
  has(id: string): boolean;
  frame(now: number, view: HallView): void;
  stop(): void;
}

/** One pane as it is drawn: in metres, the eye at 1.3 over the water, looking along z. */
export interface Glass {
  id: string;
  at: number[];
  /** Half its width and height. */
  half: number[];
  yaw: number;
  pitch: number;
  edge: number[];
  glow: number;
  lum: number;
  grey: number;
  alpha: number;
  scan: number;
  lines: number;
  thick: number;
  /** Only this much of it, from and to in metres from its middle. */
  part?: [number, number];
  /** How bright the place it was cut at is, and in which colour. */
  hot?: number;
  hotc?: number[];
  roll?: number;
  hinge?: [number, number];
  /** The picture is a word: it is light, not glass. */
  ink?: boolean;
}
export interface Beam { from: [number, number]; to: [number, number]; fat: number; tint: number[]; a: number; whole: number }
export interface Scene {
  t: number;
  /** The page in CSS pixels, and how many real ones each is. */
  W: number;
  H: number;
  ratio: number;
  /** Pixels per metre at one metre away. */
  F: number;
  hz: number;
  fly: number;
  wave: number;
  pulse: number;
  kill: number;
  quiet: number;
  dawn: number;
  pool: number[];
  tint: number[];
  ex: number;
  fringe: number;
  zoom: number;
  shake: [number, number];
  glass: Glass[];
  beams: Beam[];
  /** Looks this far to the side, in halves of the page. */
  pan?: number;
  /** Light that runs in front of the glass. */
  front?: Beam[];
  /** Draw the sparks given to `strike`. */
  sparks?: boolean;
}
export const COLOUR = V3;
export const EYE_HEIGHT = CAM;
export const FAR = DEPTH;

/** Everything the world is drawn with. Throws when this browser cannot. */
export async function openWorld(canvas: HTMLCanvasElement, small: boolean, width: number) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("webgl2");
  const k = kit(gl);
  const crowdP = k.program(CROWD_V, CROWD_F), waterP = k.program(QUAD, WATER);
  const paneP = k.program(PANE_V, PANE_F), sparkP = k.program(SPARK_V, SPARK_F);
  const beamP = k.program(BEAM_V, BEAM_F), blurP = k.program(QUAD, BLUR), lookP = k.program(QUAD, LOOK);
  const sheet = await loadPicture("/film/market.webp");
  const atlas = k.texture(sheet, true);
  const sharper = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharper) gl.texParameterf(gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 4);

  // The crowd: even through the whole space, with a clear way down the middle for the one that matters.
  const many = small ? 2600 : 5600, rnd = seeded(7), spots: number[] = [];
  while (spots.length < many * 8) {
    const x = (rnd() * 2 - 1) * width, y = Math.pow(rnd(), 1.35) * 40, z = rnd() * DEPTH;
    if (Math.abs(x) < 4.2 && y < 9) continue;
    spots.push(x, y < 1.5 ? 0.02 : y, z, 0.85 + rnd() * 1.1, clamp(-x * 0.012, -0.5, 0.5) + (rnd() - 0.5) * 0.3, 1 + Math.floor(rnd() * 24), rnd(), 0);
  }
  const square = k.buffer(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]));
  const crowd = k.buffer(new Float32Array(spots));

  const pictures = new Map<string, { tex: WebGLTexture; w: number; h: number; src: string }>();
  let full: Target | null = null, flat: Target | null = null, under: Target | null = null, mirror: Target | null = null, glow: Target[] = [];
  let stopped = false, struck: WebGLBuffer | null = null, count = 0;
  const resize = (w: number, h: number) => {
    [full, flat, under, mirror, ...glow].forEach(k.drop);
    full = k.sharp(w, h, small ? 2 : 4); flat = k.target(w, h); const rw = Math.max(2, w >> 1), rh = Math.max(2, h >> 1);
    under = k.sharp(rw, rh, 2); mirror = k.target(rw, rh); glow = [];
    for (const d of [4, 10, 24]) for (let i = 0; i < 2; i++) glow.push(k.target(Math.max(2, Math.round(w / d)), Math.max(2, Math.round(h / d))));
  };

  return {
    async picture(id: string, src: string): Promise<boolean> {
      if (pictures.get(id)?.src === src) return true;
      try {
        const image = await loadPicture(src);
        if (stopped) return false;
        // A phone photo is far larger than it is ever drawn here.
        const most = id === "hero" ? 1024 : 384, f = Math.min(1, most / Math.max(image.naturalWidth, image.naturalHeight));
        const small_ = document.createElement("canvas"); small_.width = Math.max(1, Math.round(image.naturalWidth * f)); small_.height = Math.max(1, Math.round(image.naturalHeight * f));
        const ink = small_.getContext("2d"); if (!ink) return false;
        ink.fillStyle = "#fff"; ink.fillRect(0, 0, small_.width, small_.height); ink.drawImage(image, 0, 0, small_.width, small_.height);
        const old = pictures.get(id); if (old) gl.deleteTexture(old.tex);
        pictures.set(id, { tex: k.texture(small_, true), w: small_.width, h: small_.height, src });
        return true;
      } catch { return false; }
    },
    has: (id: string) => pictures.has(id),
    /** Eight numbers each: where, when, how it flies, how big. */
    strike(list: number[]) { struck = k.buffer(new Float32Array(list)); count = list.length / 8; },
    /** A picture drawn here, such as a word. */
    paint(id: string, from: HTMLCanvasElement) { const old = pictures.get(id); if (old) gl.deleteTexture(old.tex); pictures.set(id, { tex: k.texture(from, true), w: from.width, h: from.height, src: "" }); },

    draw(v: Scene) {
      if (stopped || gl.isContextLost()) return;
      const w = Math.max(2, Math.round(v.W * v.ratio)), h = Math.max(2, Math.round(v.H * v.ratio));
      if (!full || full.w !== w || full.h !== h) { canvas.width = w; canvas.height = h; resize(w, h); }
      const lens = [2 * v.F / v.W, 2 * v.F / v.H, 1 - 2 * v.hz / v.H, v.pan ?? 0];
      const crowdOn = (mir: number) => {
        gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
        k.bindProgram(crowdP, { lens, mir, fly: v.fly, wave: v.wave, pulse: v.pulse, kill: v.kill, quiet: v.quiet, wide: Math.min(1.7, v.W / v.H), s: { tex: atlas, unit: 0 } });
        k.attrs(crowdP, square, 2, [["q", 2, 0]]);
        gl.bindBuffer(gl.ARRAY_BUFFER, crowd);
        const on: number[] = [];
        for (const [name, off] of [["a", 0], ["b", 4]] as const) { const l = gl.getAttribLocation(crowdP, name); if (l < 0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, off * 4); gl.vertexAttribDivisor(l, 1); on.push(l); }
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, many);
        on.forEach(l => gl.vertexAttribDivisor(l, 0));
        gl.disable(gl.DEPTH_TEST);
      };
      const panesOn = (mir: number) => {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        for (const s of v.glass) {
          const pic = pictures.get(s.id)!, want_ = s.half[0] / s.half[1], is = pic.w / pic.h;
          const crop = is > want_ ? [want_ / is, 1] : [1, is / want_];
          for (let i = mir ? 0 : s.thick; i >= 0; i--) {
            k.bindProgram(paneP, { lens, mir, dot1: s.at[2] / v.F / v.ratio, at: s.at, turn: [s.yaw, s.pitch, i * (s.ink ? 0.03 : 0.022)], half_: s.half, crop, texel: [0.0035, 0.0035], edge: s.edge, glow: s.glow, rim: i ? 1 : 0, lum: s.lum, grey: s.grey, alpha: s.alpha, scan: s.scan, lines: s.lines, sheen: (v.t * 0.045 + s.at[0] * 0.11) % 1, part: s.part ?? [-99, 99], hot: s.hot ?? 0, hotc: s.hotc ?? V3.white, roll: s.roll ?? 0, hinge: s.hinge ?? [0, 0], ink: s.ink ? 1 : 0, s: { tex: pic.tex, unit: 0 } });
            k.attrs(paneP, square, 2, [["q", 2, 0]]); gl.drawArrays(gl.TRIANGLES, 0, 6);
          }
        }
        gl.disable(gl.BLEND);
      };

      const beamsOn = (list: Beam[]) => {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        for (const b of list) {
          k.bindProgram(beamP, { from: b.from, to: b.to, px: [v.W, v.H], fat: b.fat, tint: b.tint, a: b.a, t: v.t, whole: b.whole });
          k.attrs(beamP, square, 2, [["q", 2, 0]]); gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
        gl.disable(gl.BLEND);
      };
      const sparksOn = (mir: number) => {
        if (!v.sparks || !struck) return;
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        k.bindProgram(sparkP, { lens, mir, t: v.t, size: v.F * v.ratio * 0.09 * (mir ? 0.5 : 1), tint: V3.red });
        k.attrs(sparkP, struck, 8, [["s", 4, 0], ["d", 4, 4]]); gl.drawArrays(gl.POINTS, 0, count);
        gl.disable(gl.BLEND);
      };

      // ── The world upside down, then the world. ──
      gl.bindFramebuffer(gl.FRAMEBUFFER, under!.b); gl.viewport(0, 0, under!.w, under!.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      crowdOn(1); panesOn(1); sparksOn(1); k.settle(under!, mirror!);
      gl.bindFramebuffer(gl.FRAMEBUFFER, full!.b); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      k.bindProgram(waterP, { r: { tex: mirror!.t!, unit: 0 }, px: [v.W, v.H], hz: 1 - v.hz / v.H, t: v.t, foc: v.F, dawn: v.dawn, pool: v.pool, tint: v.tint });
      k.quad(waterP);
      crowdOn(0);
      // Beams run behind the glass they join.
      beamsOn(v.beams);
      panesOn(0);
      if (v.front) beamsOn(v.front);
      sparksOn(0);
      k.settle(full!, flat!);

      // ── The glow of bright things, and the look of the film. ──
      let from: Target = flat!;
      for (let i = 0; i < 3; i++) {
        const [a, b] = [glow[i * 2], glow[i * 2 + 1]];
        gl.bindFramebuffer(gl.FRAMEBUFFER, a.b); gl.viewport(0, 0, a.w, a.h); k.bindProgram(blurP, { s: { tex: from.t!, unit: 0 }, d: [1 / a.w, 0], cutoff: i ? 0 : 0.72 }); k.quad(blurP);
        gl.bindFramebuffer(gl.FRAMEBUFFER, b.b); k.bindProgram(blurP, { s: { tex: a.t!, unit: 0 }, d: [0, 1 / b.h], cutoff: 0 }); k.quad(blurP);
        from = b;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
      k.bindProgram(lookP, { s: { tex: flat!.t!, unit: 0 }, g0: { tex: glow[1].t!, unit: 1 }, g1: { tex: glow[3].t!, unit: 2 }, g2: { tex: glow[5].t!, unit: 3 }, shake: v.shake, t: v.t, ex: v.ex, fringe: v.fringe, zoom: v.zoom });
      k.quad(lookP);
    },
    /** Waits until the last frame is really drawn. */
    wait() { const one = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); },
    stop() {
      stopped = true;
      pictures.forEach(p => gl.deleteTexture(p.tex)); pictures.clear();
      [full, flat, under, mirror, ...glow].forEach(k.drop);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/** Throws when this browser cannot draw it. */
export async function openHall(canvas: HTMLCanvasElement, calm: boolean): Promise<Hall> {
  const small = Math.min(canvas.clientWidth, canvas.clientHeight) < 600;
  const world = await openWorld(canvas, small, small ? 34 : 64);
  const sunk = new Map<string, number>();
  let scale = 1, last = 0, slow = 0, fly = 0, speed = 1.2, wave = -10, pulse = -40, kill = -10, dawn = 0.35, lit = 0, reading = 0, arrived = 0, began = 0, stopped = false;
  let pool = [0, HERO, 0], tint = V3.white, stageWas = -1;
  return {
    picture: world.picture,
    has: world.has,
    frame(now, view) {
      if (stopped) return;
      if (!began) { began = now; last = now; }
      const raw = now - last, dt = Math.min(0.05, raw / 1000); last = now;
      const t = (now - began) / 1000;
      // A phone that cannot keep up gets fewer pixels, never fewer steps.
      slow = raw < 200 ? slow * 0.95 + raw * 0.05 : slow;
      if (t > 1.5 && slow > 27 && scale > 0.56) { scale *= 0.82; slow = 16; }
      const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return;
      const ratio = Math.min(small ? 2 : 1.75, window.devicePixelRatio || 1) * scale;
      const F = 0.62 * H + 0.34 * W, hz = view.horizon;
      const put = (px: number, py: number, d: number): [number, number, number] => [(px - W / 2) / F * d, CAM + (hz - py) / F * d, d];

      // What the light does, by how far the scan is.
      if (view.stage !== stageWas) { if (view.stage === 1) pulse = 0; if (view.stage === 2 && wave < 0) wave = 0; stageWas = view.stage; }
      const ending = !!view.winner || view.stage >= 4 || view.lost;
      if (ending && kill < 0) kill = 0;
      // The landing page's scan can be wound back with a thumb. A real one never is.
      if (!ending) kill = -10;
      if (view.stage === 0) wave = -10;
      const want = calm ? 0 : ending ? 0.5 : view.stage === 1 ? 15 : view.stage === 3 ? 9 : view.stage === 2 ? 3.2 : 1.6;
      speed = mix(speed, want, 1 - Math.exp(-dt * 1.3)); fly += speed * dt;
      if (wave >= 0) wave += dt * (26 + wave * 0.9); else if (view.stage >= 1) wave = Math.min(-0.01, wave);
      pulse = view.stage === 1 || view.stage === 3 ? (pulse > DEPTH * 1.15 ? 0 : pulse + dt * (34 + pulse * 0.5)) : pulse + dt * 90;
      if (kill >= 0) kill += dt * (30 + kill * 1.1);
      dawn = mix(dawn, view.lost ? 0.25 : view.winner ? 0.35 : view.stage === 0 ? 0.55 : 1, 1 - Math.exp(-dt * 1.6));
      lit = mix(lit, world.has("hero") ? 1 : 0, 1 - Math.exp(-dt * 3));

      // ── Everything that matters, placed. ──
      const hero = view.hero, hAt = put(hero.x, hero.y, HERO), per = HERO / F;
      const sway = calm ? 0 : Math.sin(t * 0.7) * 0.06;
      const sets: Glass[] = [];
      for (const p of view.panes) {
        if (p.opacity < 0.01 || !world.has(p.id)) continue;
        const won = view.winner === p.id, d = won ? HERO : 10.2 + (p.slot * 5 % 7) * 0.42, f = d / F, at = put(p.x, p.y, d);
        const s0 = sunk.get(p.id) || 0, s1 = mix(s0, p.away ? 1 : 0, 1 - Math.exp(-dt * 1.7)); sunk.set(p.id, s1);
        const same = p.status === "same", judged = p.status === "no" || p.status === "close", hit = p.age > 0;
        const flash = hit ? Math.exp(-p.age / 420) : 0;
        const drift = calm ? 0 : Math.sin(t * 0.9 + p.slot * 1.7) * 0.03;
        sets.push({
          id: p.id, at: [at[0], at[1] + drift - s1 * (at[1] + p.h * f * 0.7), at[2] + s1 * 1.6], half: [p.w / 2 * f, p.h / 2 * f],
          yaw: won ? sway : clamp((p.x - W / 2) / W * 0.9, -0.42, 0.42) + drift, pitch: -s1 * 0.9,
          edge: judged && hit ? V3.red : same && hit ? V3.green : V3.white,
          glow: judged && hit ? 0.15 + flash * 2.4 : same && hit ? 0.8 + flash * 2 : p.status === "comparing" ? 0.42 + 0.2 * Math.sin(now * 0.008 + p.slot) : 0.05,
          lum: judged && hit ? 0.36 : 0.74, grey: judged && hit ? 1 - flash * 0.6 : 0, alpha: p.opacity * (1 - ease(0.72, 1, s1)), scan: 0, lines: 0, thick: won ? 7 : 4,
        });
      }
      for (let i = sets.length - 1; i >= 0; i--) if (sets[i].alpha < 0.01) sets.splice(i, 1);
      sets.sort((a, b) => b.at[2] - a.at[2]);
      if (world.has("hero") && !arrived) arrived = now;
      reading = mix(reading, arrived && !calm && (view.stage === 0 || now - arrived < 1900) ? 1 : 0, 1 - Math.exp(-dt * 5));
      const sweep = calm ? 0.5 : 1.12 - ((t * 0.52) % 1) * 1.24;
      if (world.has("hero") && lit > 0.01) {
        sets.push({ id: "hero", at: [hAt[0], hAt[1], hAt[2]], half: [hero.w / 2 * per, hero.h / 2 * per], yaw: view.winner ? sway : sway * 0.8, pitch: 0, edge: V3.white, glow: 0.16 + reading * 0.16, lum: lit * 0.9, grey: 0, alpha: lit, scan: sweep, lines: reading, thick: 9 });
      }
      const champion = view.winner ? sets.find(s => s.id === view.winner) : undefined;
      const wantTint = champion ? V3.green : view.lost ? V3.red : view.stage >= 4 ? V3.green : V3.violet;
      tint = tint.map((x, i) => mix(x, wantTint[i], 1 - Math.exp(-dt * 3)));
      pool = [mix(pool[0], champion ? champion.at[0] : hAt[0], 1 - Math.exp(-dt * 3)), HERO - 0.6, mix(pool[2], champion ? 0.95 : 0.32 * lit, 1 - Math.exp(-dt * 2))];

      const beams: Beam[] = [];
      for (const p of view.panes) {
        if (p.opacity < 0.05 || p.away || !world.has(p.id)) continue;
        const judged = p.status === "no" || p.status === "close", won = view.winner === p.id;
        if (view.winner && !won) continue;
        const a = won ? 1 : p.status === "comparing" ? 0.5 : p.status === "same" ? 0.9 : judged ? (p.age > 0 ? 1.4 * Math.exp(-p.age / 300) : 0.5) : 0;
        if (a >= 0.02) beams.push({ from: [hero.x, hero.y], to: [p.x, p.y], fat: won ? 9 : 7, tint: judged && p.age > 0 ? V3.red : p.status === "same" && p.age > 0 ? V3.green : [0.62, 0.52, 1], a: a * p.opacity, whole: won ? 1 : 0 });
      }
      world.draw({ t: calm ? 3 : t, W, H, ratio, F, hz, fly, wave, pulse, kill, quiet: 0.86, dawn, pool, tint, ex: 1.12 * ease(0, 0.7, t), fringe: 0.0012, zoom: 1, shake: [0, 0], glass: sets, beams });
    },
    stop() { stopped = true; world.stop(); },
  };
}
