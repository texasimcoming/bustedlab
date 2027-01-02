/**
 * What the two live scenes share: the hall a scan happens in (hall.ts) and the
 * clip a verdict can become (your-film.ts). Written straight onto WebGL 2, so
 * neither page carries a 3D library.
 */
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A generator that gives the same numbers every time. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** A picture this site may draw into a scene: a signed path here, or the person's own photo. */
export function loadPicture(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => {
    const i = new Image();
    if (!src.startsWith("/") && !src.startsWith("data:") && !src.startsWith("blob:")) i.crossOrigin = "anonymous";
    i.onload = () => ok(i); i.onerror = () => no(new Error("picture")); i.src = src;
  });
}

// ── The passes both scenes end with. ──
export const QUAD = `attribute vec2 p; varying vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
export const BLUR = `precision highp float; varying vec2 v; uniform sampler2D s; uniform vec2 d; uniform float cutoff; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=-6;i<=6;i++){ float g=exp(-float(i*i)/14.); vec3 x=texture2D(s,v+d*float(i)).rgb; c+=max(vec3(0.),x-cutoff)*g; w+=g; } gl_FragColor=vec4(min(c/w,vec3(9.)),1.); }`;
export const LOOK = `precision highp float; varying vec2 v; uniform sampler2D s,g0,g1,g2; uniform vec2 shake; uniform float t,ex,fringe,zoom; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 u=(v-.5)/zoom+.5+shake; vec2 o=(u-.5)*fringe; vec3 c=vec3(texture2D(s,u+o).r,texture2D(s,u).g,texture2D(s,u-o).b); c+=texture2D(g0,u).rgb*.26+texture2D(g1,u).rgb*.30+texture2D(g2,u).rgb*vec3(.30,.27,.36); c*=ex;
c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); vec2 q=(v-.5)*vec2(.86,.80); c*=1.-dot(q,q)*.95; c+=(h(v*917.+fract(t)*61.)-.5)*.030; gl_FragColor=vec4(c,1.); }`;
export type Uniforms = Record<string, number | number[] | Float32Array | { tex: WebGLTexture; unit: number }>;

/** The handful of calls both scenes are drawn with. */
export function kit(gl: WebGL2RenderingContext) {
  // Light brighter than white has to survive until the glow is taken from it.
  const wide = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
  const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader"); return s; };
  const program = (v: string, fr: string) => { const p = gl.createProgram()!; gl.attachShader(p, shader(gl.VERTEX_SHADER, v)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fr)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("link"); return p; };
  const hold = (min: number = gl.LINEAR, wrap: number = gl.CLAMP_TO_EDGE) => { for (const [a, v] of [[gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, v); };
  const texture = (src: TexImageSource, mips = false, wrap: number = gl.CLAMP_TO_EDGE) => {
    const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    hold(mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, wrap); return t;
  };
  const target = (w: number, h: number, mips = false) => {
    const t = gl.createTexture()!, b = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    if (wide) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    hold(mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t: t as WebGLTexture | null, b, w, h, r: [] as WebGLRenderbuffer[] };
  };
  type Target = ReturnType<typeof target>;
  /** Where a scene is drawn: several samples a pixel, so glass has clean edges. */
  const sharp = (w: number, h: number, samples = 4): Target => {
    const b = gl.createFramebuffer()!, n = Math.min(samples, gl.getParameter(gl.MAX_SAMPLES) as number); gl.bindFramebuffer(gl.FRAMEBUFFER, b);
    const r = [[wide ? gl.RGBA16F : gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].map(([f, at]) => { const x = gl.createRenderbuffer()!; gl.bindRenderbuffer(gl.RENDERBUFFER, x); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, x); return x; });
    return { t: null, b, w, h, r };
  };
  const drop = (x: Target | null) => { if (!x) return; gl.deleteTexture(x.t); gl.deleteFramebuffer(x.b); x.r.forEach(r => gl.deleteRenderbuffer(r)); };
  const settle = (from: Target, to: Target) => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from.b); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.b); gl.blitFramebuffer(0, 0, from.w, from.h, 0, 0, to.w, to.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); };
  const buffer = (d: Float32Array) => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
  const places = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  const bindProgram = (p: WebGLProgram, u: Uniforms) => {
    gl.useProgram(p);
    let known = places.get(p); if (!known) places.set(p, known = new Map());
    for (const [name, v] of Object.entries(u)) {
      if (!known.has(name)) known.set(name, gl.getUniformLocation(p, name));
      const l = known.get(name); if (!l) continue;
      if (typeof v === "number") gl.uniform1f(l, v);
      else if ("tex" in v) { gl.activeTexture(gl.TEXTURE0 + v.unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(l, v.unit); }
      else if (name.endsWith("[0]")) gl.uniform4fv(l, v); else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v); else gl.uniformMatrix4fv(l, false, v);
    }
  };
  const attrs = (p: WebGLProgram, b: WebGLBuffer, stride: number, list: [string, number, number][]) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    for (const [name, size, off] of list) { const l = gl.getAttribLocation(p, name); if (l < 0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride * 4, off * 4); }
  };
  const square = buffer(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]));
  const quad = (p: WebGLProgram) => { attrs(p, square, 2, [["p", 2, 0]]); gl.drawArrays(gl.TRIANGLES, 0, 6); };
  return { program, texture, target, sharp, drop, settle, buffer, bindProgram, attrs, quad };
}
export type Kit = ReturnType<typeof kit>;
export type Target = ReturnType<Kit["target"]>;
