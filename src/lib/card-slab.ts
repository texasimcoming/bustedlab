import { CARD_H, CARD_W, type Face } from "./card-face.ts";

/**
 * THE SLAB: the card as an object.
 *
 * The face (card-face.ts) is set in a block of glass with real thickness, and
 * the block is cut through at the honest price. The piece that was added comes
 * loose, and you can see into the cut. Light sits on it, and moves when the
 * card does: under a finger, under a mouse, or as the phone is tilted.
 *
 * Drawn by following each pixel's line of sight into the block, so the edges,
 * the bevel and the cut are geometry and not a picture of geometry. One small
 * program, no 3D library. It draws only when something changes, so a card
 * lying still costs the phone nothing.
 */
const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;

const FRAG = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D before,after,masks; uniform vec2 size,tilt; uniform vec3 field; uniform vec4 open; // open: lift, turn, sweep, lit
uniform float cut,photo,heat,zoom,black,taps,sheen,rise;  out vec4 o;
const float HX=.5,HY=.625,HZ=.036,R=.05,B=.009;
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float card(vec2 p,float lo,float hi){ float c=(lo+hi)*.5,h=(hi-lo)*.5; vec2 q=p-vec2(0.,c); float r=min(R,h*.98);
  bool top=hi>HY-.001, low=lo<-HY+.001; r=q.y>0.?(top?r:.0012):(low?r:.0012); vec2 d=abs(q)-vec2(HX,h)+r; return min(max(d.x,d.y),0.)+length(max(d,0.))-r; }
float block(vec3 p,float lo,float hi){ vec2 w=vec2(card(p.xy,lo,hi),abs(p.z)-HZ)+B; return min(max(w.x,w.y),0.)+length(max(w,0.))-B; }
vec3 normal(vec3 p,float lo,float hi){ vec2 e=vec2(.0007,0.); float d=block(p,lo,hi); return normalize(vec3(block(p+e.xyy,lo,hi),block(p+e.yxy,lo,hi),block(p+e.yyx,lo,hi))-d); }
float soft(float a,float b,float x){ return smoothstep(a,b,x); }
// The room it stands in: one long light overhead, a tall one to the right, a low one behind.
float room(vec3 r){ if(r.z<-.2) return .05; vec2 u=r.xy/max(r.z,.16); float a=soft(.0,.34,u.y-.34+u.x*.16)*(1.-soft(.9,1.7,u.y))*(1.-soft(.9,1.8,abs(u.x+.3)));
  float b=soft(.5,.62,u.x-u.y*.12)*(1.-soft(.86,1.02,u.x-u.y*.12))*(1.-soft(.8,1.7,abs(u.y))); float c=(1.-soft(.02,.24,abs(u.y+1.15+u.x*.2)))*.5; return a*1.15+b*1.5+c+.045; }
// A wide band of light lying across the glass.
float band(vec3 r){ vec2 u=r.xy/max(r.z,.2); float s=u.x*.78+u.y*.62; return exp(-pow((s-.20)/.085,2.))*.8+exp(-pow((s-.335)/.022,2.))*.7; }
vec3 rainbow(float t){ return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67))); }
bool hit(vec3 ro,vec3 rd,float lo,float hi,out vec3 p){ float t0=(HZ-ro.z)/rd.z,t1=(-HZ-ro.z)/rd.z; if(t0>t1){ float t=t0;t0=t1;t1=t; } float t=t0;
  for(int i=0;i<40;i++){ p=ro+rd*t; float d=block(p,lo,hi); if(d<.0004) return true; t+=max(d,.0004); if(t>t1+.001) return false; } return false; }
vec3 shade(vec3 p,vec3 rd,float lo,float hi,bool loose,mat3 back){
  vec3 n=p.z>HZ-.0002&&card(p.xy,lo,hi)<-B?vec3(0.,0.,1.):normal(p,lo,hi); vec3 wn=back*n, r=reflect(back*rd,wn); float f=.04+.96*pow(1.-clamp(-dot(rd,n),0.,1.),5.);
  vec2 uv=vec2(p.x+.5,.5-p.y/1.25); float y=uv.y*1250.; vec3 c;
  bool face=n.z>.55;
  float done=max(y<open.z?1.:0.,open.w);
  vec3 a=texture(after,uv).rgb,mk=texture(masks,uv).rgb; vec2 lay2=(uv-vec2(.5,.5*photo/1250.))*.955+vec2(.5,.5*photo/1250.)+rd.xy/rd.z*vec2(1.,-.8)*.05;
  // The photo lies behind the glass, so it shifts against what is printed on top.
  vec3 b=y<photo?texture(before,lay2).rgb:texture(before,uv).rgb; vec3 art=mix(b,a,done); if(y<photo&&y>cut) art=mix(b,a,mk.b*done);
  vec3 glass=mix(field,vec3(.93,.92,1.),black*.35);
  if(face){ c=art; c+=vec3(.78,.68,1.)*(exp(-abs(y-open.z)*.35)+.35*exp(-abs(y-open.z)*.03))*(1.-open.w)*step(1.,open.z); float m=mk.r*open.w; vec2 px=vec2(1.1/1000.,1.1/1250.);
    float gx=texture(masks,uv+vec2(px.x,0.)).g-texture(masks,uv-vec2(px.x,0.)).g, gy=texture(masks,uv+vec2(0.,px.y)).g-texture(masks,uv-vec2(0.,px.y)).g; float lip=(gx*.55+gy*.83)*open.w; float k=uv.x*1.3+uv.y*.9+tilt.x*2.6-tilt.y*2.1; vec3 rb=rainbow(k);
    float lum=dot(field,vec3(.3,.6,.1)); c=mix(c,mix(c*(black>.5?1.:.86),rb*(black>.5?.95:.9),black>.5?.62:.30+.25*band(r)),m*(black>.5?.75:.62));
    c*=1.-.42*max(0.,lip)*(1.-mk.g*.5); c+=max(0.,-lip)*.34*(.35+band(r));
    c+=vec3(1.,.985,1.)*(band(r)*sheen*.17+f*room(r)*.55); c+=(1.-soft(.0,.02,-card(p.xy,lo,hi)))*mix(field,vec3(1.),.55)*.10*(.4+room(r)); }
  else { bool slit=cut>0.&&abs(n.y)>.5&&(loose?p.y<lo+.01:p.y>hi-.01); float z=p.z/HZ;
    if(slit){ // Into the cut: the layers of the block, still hot down the middle.
      float core=exp(-z*z*5.5), lay=.72+.28*sin(z*22.+.6)*sin(z*22.+.6), grain=.9+.1*sin(p.x*900.+sin(p.x*211.)*3.); vec3 hot=mix(field*1.15+.05,vec3(1.,.97,.93),clamp(core*(.30+heat*1.25),0.,1.));
      c=hot*(.42+.75*core+heat*.5)*lay*grain+room(r)*.10; if(loose) c*=.86; }
    else { float side=clamp(dot(wn,normalize(vec3(-.35,.8,.45))),0.,1.); float clear=.5+.5*cos(z*3.1416); c=glass*(black>.5?.16:.34)*(.45+side*.8)+glass*clear*.16*(1.-side)+vec3(room(r))*(.20+f*.9); } }
  return c; }
void main(){ vec4 sum=vec4(0.); float cy=HY-cut/1250.*1.25; vec3 eye=vec3(0.,0.,7.);
  float cx=cos(tilt.x),sx=sin(tilt.x),cp=cos(tilt.y),sp=sin(tilt.y); mat3 M=mat3(cx,0.,-sx, 0.,1.,0., sx,0.,cx)*mat3(1.,0.,0., 0.,cp,sp, 0.,-sp,cp); mat3 I=transpose(M);
  int n=int(taps);
  for(int s=0;s<n;s++){ float fs=float(s); vec2 j=n==1?vec2(0.):fract(vec2(.7549*fs,.5698*fs)+.5)-.5; vec2 q=(gl_FragCoord.xy+j-size*.5)/size.x*zoom+vec2(0.,rise);
    vec3 ro=I*eye,rd=I*normalize(vec3(q,0.)-eye),p; vec3 col=vec3(0.); float al=0.,best=1e9;
    bool two=cut>0.; float top=two?cy:HY;
    if(hit(ro,rd,-HY,top,p)){ col=shade(p,rd,-HY,top,false,M); al=1.; best=dot(p-ro,rd); }
    if(two){ vec2 pv=vec2(-HX,cy); mat2 T=rot(open.y),Ti=transpose(T); vec3 off=vec3(.008*open.x/.03,open.x*.55,open.x*1.15); vec3 a=ro-off; a.xy=pv+T*(a.xy-pv); vec3 d=rd; d.xy=T*d.xy; vec3 k;
      if(hit(a,d,cy,HY,k)){ float t=dot(k-a,d); if(t<best){ vec3 e=shade(k,d,cy,HY,true,M); e+=field*heat*.55*exp(-(k.y-cy)*26.)*step(.5,1.); col=e; al=1.; best=t; } }
      // The light that leaves the cut.
      vec3 g=ro+rd*(-ro.z/rd.z); float dx=max(abs(g.x)-HX,0.),dy=abs(g.y-cy-open.x*.3); float glow=exp(-length(vec2(dx*9.,dy*18.)))*heat*1.15*(1.-smoothstep(.40,.495,abs(gl_FragCoord.x/size.x-.5)));
      vec3 gc=mix(field,vec3(1.),.18+.3*heat*exp(-dy*70.)); if(al<.5){ col=gc*glow; al=min(.999,glow); } else if(heat>0.) col+=gc*heat*.5*exp(-dy*60.)*step(dx,.0); }
    sum+=vec4(col*(al>=1.?1.:1.),al); }
  sum/=float(n); o=vec4(min(sum.rgb,vec3(1.)),sum.a); }`;

export interface Pose {
  /** Turn and lean, in radians. */
  yaw: number; pitch: number;
  /** How far the piece has come off, 0 to 1. */
  off: number;
  /** The reading line, from the top of the card, in card units. */
  sweep: number;
  /** The words and the colour are there, 0 to 1. */
  lit: number;
  heat: number;
}

export const REST: Pose = { yaw: -0.17, pitch: 0.17, off: 1, sweep: 0, lit: 1, heat: 0.6 };

export interface Slab {
  /** `zoom`: how many card widths the picture is wide. `rise`: how far it looks above the middle, in card widths. */
  draw: (pose: Pose, w: number, h: number, zoom: number, taps: number, rise?: number) => void;
  face: (face: Face, field: string, black: boolean, tilts: boolean) => void;
  free: () => void;
}

export function makeSlab(canvas: HTMLCanvasElement): Slab | null {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const p = gl.createProgram()!; gl.attachShader(p, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.error("card", gl.getProgramInfoLog(p), p && gl.getAttachedShaders(p)?.map(s => gl.getShaderInfoLog(s)).join(" ")); return null; }
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(p, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const place = (n: string) => gl.getUniformLocation(p, n), u = Object.fromEntries(["before", "after", "masks", "size", "tilt", "field", "open", "cut", "photo", "heat", "zoom", "black", "taps", "sheen", "rise"].map(n => [n, place(n)]));
  const fine = gl.getExtension("EXT_texture_filter_anisotropic"), held = ["before", "after", "masks"].map(() => gl.createTexture()!);
  const load = (i: number, c: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, held[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [a, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
    if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(fine.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number));
    gl.uniform1i([u.before, u.after, u.masks][i], i);
  };
  let cut = 0, turn = 0, top = CARD_H;
  return {
    face(f, field, black, tilts) {
      [f.before, f.after, f.masks].forEach((c, i) => load(i, c));
      cut = f.cut; turn = tilts ? 0.034 : 0; top = f.photo;
      const n = [1, 3, 5].map(i => parseInt(field.slice(i, i + 2), 16) / 255); gl.uniform3f(u.field, n[0], n[1], n[2]); gl.uniform1f(u.cut, cut / CARD_H * 1250); gl.uniform1f(u.photo, top); gl.uniform1f(u.black, black ? 1 : 0); gl.uniform1f(u.sheen, black ? 1.15 : 1);
    },
    draw(pose, w, h, zoom, taps, rise = 0) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.size, w, h); gl.uniform2f(u.tilt, pose.yaw, pose.pitch); gl.uniform4f(u.open, pose.off * 0.04, pose.off * turn, pose.sweep * 1000 / CARD_W, pose.lit); gl.uniform1f(u.heat, pose.heat); gl.uniform1f(u.zoom, zoom); gl.uniform1f(u.rise, rise); gl.uniform1f(u.taps, taps);
      // A large picture is drawn in strips, so no phone's graphics chip is held for long enough to give up.
      const strips = w * h > 3e6 ? 10 : 1; gl.enable(gl.SCISSOR_TEST);
      for (let i = 0; i < strips; i++) { const a = Math.round(h * i / strips), b = Math.round(h * (i + 1) / strips); gl.scissor(0, a, w, b - a); gl.drawArrays(gl.TRIANGLES, 0, 3); if (strips > 1) gl.flush(); }
      gl.disable(gl.SCISSOR_TEST);
    },
    free() { held.forEach(t => gl.deleteTexture(t)); gl.deleteProgram(p); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
