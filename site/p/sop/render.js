// One full-screen pass: enamel wall, the slice, the wine in front of it, and whatever has fallen in.

import { TW, TH, rng } from './type.js';
import { GW, GH, ROT_SCALE } from './liquid.js';

const VERT = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
out vec4 frag;
uniform sampler2D uInk, uLook, uField, uFiber, uCut;
uniform vec2 uRes;      // css px
uniform float uDpr, uTime, uWater, uWave, uSway, uFlip;
uniform vec4 uBread;    // left, top, width, height in css px
uniform vec4 uPiece;    // active, angle, dx, dy
uniform vec2 uHinge;    // px, at rest
uniform vec2 uEdges;    // where the held bread breaks the surface, px

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
vec4 fib(vec2 p) { return texture(uFiber, p); }

vec2 rot2(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }

// Premultiplied colour of the bread at slice coordinates uv.
// piece 0: what the fork holds. piece 1: what has just torn away.
vec4 bread(vec2 uv, int piece) {
  if (uv.x < -0.02 || uv.x > 1.02 || uv.y < -0.02 || uv.y > 1.08) return vec4(0.0);
  vec4 n1 = fib(uv * vec2(1.35, 1.5));
  vec4 n2 = fib(uv * vec2(3.1, 3.4) + 0.37);
  vec2 jag = n1.rg - 0.5;
  vec2 fine = n2.rg - 0.5;

  // soft bread sags: what was low hangs lower
  float r0 = texture(uField, uv).a * ${ROT_SCALE.toFixed(1)};
  uv.y -= 0.012 * smoothstep(1.0, 5.0, r0);
  uv.x += jag.x * 0.012 * smoothstep(1.5, 5.0, r0);

  vec4 f = texture(uField, uv + jag * 0.026 + fine * 0.016);
  float w = f.r, pig = f.g, tide = f.b, rot = f.a * ${ROT_SCALE.toFixed(1)};

  vec2 tear = texture(uCut, vec2(uv.x + jag.x * 0.04 + fine.x * 0.012, 0.5)).rg;
  float ragged = jag.y * 0.042 + fine.y * 0.010;
  float yy = uv.y + ragged;
  if (piece == 0 && yy > tear.r) return vec4(0.0);
  if (piece == 1 && (yy <= tear.r || yy > tear.g)) return vec4(0.0);

  float soft = smoothstep(1.0, 4.5, rot);
  vec4 look = texture(uLook, uv + fine * 0.004);
  vec2 edgeWarp = fine * 0.010 * (0.5 + soft) + jag * 0.014 * soft;
  float shape = (texture(uInk, uv + edgeWarp).a * 255.0 - 128.0) / 8.0;
  float aa = 0.8 * ${TW.toFixed(1)} / uBread.z / uDpr;
  float alpha = smoothstep(-aa, aa, shape);
  if (alpha <= 0.0) return vec4(0.0);

  // crumb and crust
  vec3 col = mix(vec3(0.948, 0.838, 0.596), vec3(0.858, 0.690, 0.425), look.b * 0.95 + (n2.a - 0.5) * 0.5);
  col += (n2.b - 0.42) * 0.10;
  float hole = look.g;
  float holeLip = texture(uLook, uv - vec2(0.0, 0.007)).g;
  col = mix(col, vec3(0.67, 0.47, 0.24), hole * 0.62);
  col += max(0.0, holeLip - hole) * 0.16;
  float crust = look.r;
  col = mix(col, vec3(0.74, 0.46, 0.18), smoothstep(0.06, 0.55, crust));
  col = mix(col, vec3(0.43, 0.215, 0.07), smoothstep(0.55, 1.0, crust + (n1.a - 0.5) * 0.5));
  col = mix(col, vec3(0.99, 0.85, 0.56), look.a * smoothstep(0.35, 0.7, crust) * 0.85 * (1.0 - smoothstep(1.0, 2.5, rot)));

  // wet: pale pink at the reaching edge, rose where it has sat
  float wet = smoothstep(0.10, 0.55, w + (n2.b - 0.45) * 0.28 + hole * 0.25);
  float steeped = smoothstep(0.1, 3.2, rot);
  vec3 tint = mix(vec3(0.93, 0.70, 0.70), vec3(0.76, 0.43, 0.46), steeped);
  col = mix(col, col * tint, wet);
  col *= 1.0 - (n1.b - 0.4) * 0.30 * wet;          // fibers show when soaked
  // once it has been in, it stays blushed even dry
  col *= mix(vec3(1.0), vec3(0.95, 0.82, 0.80), smoothstep(0.02, 0.6, rot) * (1.0 - wet));
  float front = smoothstep(0.08, 0.3, w) * (1.0 - smoothstep(0.3, 0.75, w));
  col = mix(col, col * vec3(0.94, 0.66, 0.72), front * 0.7);
  float line = smoothstep(0.16, 0.7, tide + fine.x * 0.45);
  col = mix(col, col * vec3(0.66, 0.34, 0.40), line * 0.9);

  float older = smoothstep(0.7, 1.9, rot + (n1.a - 0.5) * 0.8);
  float gone = older * 0.8;

  // printed words: the true edge moves outward, so strokes swell and counters shut
  vec2 bleed = (jag * 0.012 + fine * 0.016) * wet * (0.35 + soft);
  float d = (texture(uInk, uv + bleed).r * 255.0 - 128.0) / 8.0;
  float swell = wet * 1.7 + min(rot, 3.0) * 0.95;
  float body = smoothstep(-aa - wet * 1.4, aa, d + swell);
  // a thinner violet creeps off every stroke, and runs up the fibers
  float fringe = smoothstep(-6.0, -0.5, d + swell) * wet * smoothstep(0.34, 0.68, n2.b + fine.x * 0.3);
  float climb = 0.0;
  for (int i = 1; i <= 3; i++) {
    float reach = float(i) * (0.008 + 0.012 * n1.b);
    float dh = (texture(uInk, uv + vec2(fine.x * 0.016, reach)).r * 255.0 - 128.0) / 8.0;
    climb = max(climb, smoothstep(-3.0, 1.0, dh + swell * 0.4) * (1.0 - float(i) * 0.24));
  }
  climb *= wet * smoothstep(0.42, 0.70, n2.b);

  vec3 violet = vec3(0.25, 0.10, 0.34);
  vec3 ink = mix(vec3(0.105, 0.070, 0.062), vec3(0.14, 0.045, 0.17), wet);
  col = mix(col, violet, max(fringe * 0.4, climb * 0.7) * (1.0 - older * 0.7));
  col = mix(col, mix(ink, violet * 1.5, older), body * (1.0 - gone) * (0.96 - 0.08 * n2.b));
  // what dissolved, dried where it stopped
  float p = smoothstep(0.03, 0.55, pig * (0.55 + n2.b * 1.1));
  col = mix(col, vec3(0.22, 0.12, 0.42), p * 0.52 * (1.0 - older * 0.8));

  // older words come up as ink of their own, thin first, then full
  vec2 ow = bleed * 0.4;
  float o1 = (texture(uInk, uv + ow).g * 255.0 - 128.0) / 8.0;
  float lift = smoothstep(-9.0, -2.0, o1) * older;
  col = mix(col, vec3(0.93, 0.72, 0.56), lift * 0.85);
  float g1 = smoothstep(-aa - 0.6, aa + 0.6, o1 + mix(-4.0, 1.2, older)) * smoothstep(0.02, 0.35, older);
  col = mix(col, vec3(0.17, 0.035, 0.030), g1 * (0.97 - 0.14 * n2.b));

  // wet surface catches the light
  float glint = smoothstep(0.72, 0.9, n2.b) * smoothstep(0.75, 1.0, w);
  col += glint * 0.12;
  // the torn edge is pale and hairy
  float torn = 0.0;
  if (tear.r < 0.999 && piece == 0) torn = 1.0 - smoothstep(0.0, 0.016, tear.r - yy);
  if (piece == 1) torn = 1.0 - smoothstep(0.0, 0.016, yy - tear.r);
  col = mix(col, vec3(0.86, 0.56, 0.45) * (0.8 + n2.b * 0.5), torn * 0.75);
  // thickness
  float rim = 1.0 - smoothstep(0.0, 9.0, shape);
  col *= 1.0 - rim * 0.22;
  return vec4(col * alpha, alpha);
}

vec2 sliceUV(vec2 px) {
  vec2 pivot = vec2(uBread.x + uBread.z * 0.5, uBread.y);
  px = pivot + rot2(px - pivot, -uSway);
  return (px - uBread.xy) / uBread.zw;
}

vec4 piece(vec2 px) {
  if (uPiece.x < 0.5) return vec4(0.0);
  vec2 rest = uHinge + rot2(px - uPiece.zw - uHinge, -uPiece.y);
  return bread((rest - uBread.xy) / uBread.zw, 1);
}

vec3 wall(vec2 px) {
  vec3 c = vec3(0.708, 0.766, 0.722);
  vec2 q = px / max(uRes.x, uRes.y);
  c += (fib(q * 2.3).a - 0.5) * 0.035 + (fib(q * 0.7 + 0.2).r - 0.5) * 0.05;
  c *= 1.04 - 0.16 * smoothstep(0.0, 1.0, distance(q, vec2(0.12, 0.05)));
  return c;
}

float surface(float x) {
  float dx = x - (uBread.x + uBread.z * 0.5);
  float fall = exp(-abs(dx) / (uBread.z * 1.3));
  float ripple = sin(abs(dx) * 0.065 - uTime * 7.0) * uWave * fall;
  return uWater + ripple + sin(x * 0.017 + uTime * 0.9) * 0.9 + sin(x * 0.041 - uTime * 1.3) * 0.5;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, mix(gl_FragCoord.y, uRes.y * uDpr - gl_FragCoord.y, uFlip)) / uDpr;
  float sy = surface(px.x);
  // meniscus: the wine climbs a little up each side of the bread
  float crossing = step(uEdges.x, uEdges.y);
  float climbL = exp(-abs(px.x - uEdges.x) / 13.0);
  float climbR = exp(-abs(px.x - uEdges.y) / 13.0);
  float between = smoothstep(uEdges.x - 4.0, uEdges.x + 10.0, px.x) * (1.0 - smoothstep(uEdges.y - 10.0, uEdges.y + 4.0, px.x));
  sy -= crossing * (max(climbL, climbR) * 9.0 + between * (2.5 + sin(px.x * 0.09 + uTime * 1.3) * 0.8));
  float depth = px.y - sy;

  vec3 col;
  if (depth < 0.0) {
    col = wall(px);
    // the slice throws a soft shadow on the wall
    vec2 suv = sliceUV(px - vec2(uBread.z * 0.06, uBread.z * 0.05));
    float sh = 0.0;
    if (suv.x > 0.0 && suv.x < 1.0 && suv.y > 0.0 && suv.y < texture(uCut, vec2(suv.x, 0.5)).r) {
      sh = smoothstep(58.0, 190.0, textureLod(uInk, suv, 3.0).a * 255.0);
    }
    col *= 1.0 - sh * 0.17;
    vec4 b = bread(sliceUV(px), 0);
    col = col * (1.0 - b.a) + b.rgb;
    vec4 q = piece(px);
    col = col * (1.0 - q.a) + q.rgb;
  } else {
    float k = depth / uBread.w;
    vec2 wob = vec2(sin(depth * 0.09 - uTime * 2.1) * (0.8 + uWave * 0.5), sin(px.x * 0.05 + uTime * 1.7) * 0.8) * smoothstep(0.0, 24.0, depth);
    col = mix(vec3(0.245, 0.030, 0.078), vec3(0.085, 0.008, 0.034), smoothstep(0.0, 0.6, k));
    // the wall's light lies on the surface
    col += vec3(0.20, 0.17, 0.17) * exp(-depth / 16.0) * (0.55 + 0.45 * sin(px.x * 0.013 + uTime * 0.4));
    // reflection of what hangs above
    vec2 mir = vec2(px.x + wob.x * 2.5, sy - depth * 1.35) ;
    vec4 rb = bread(sliceUV(mir), 0);
    col = mix(col, rb.rgb * vec3(0.55, 0.20, 0.22), rb.a * 0.24 * exp(-k * 4.5));
    // what is under, seen through wine: a touch wider and displaced, as liquid does
    float cx = uBread.x + uBread.z * 0.5;
    vec2 bent = vec2(cx + (px.x - cx) * 0.962, px.y + 5.0 * crossing) + wob * 1.6;
    vec4 b = bread(sliceUV(bent), 0);
    vec4 q = piece(px + wob);
    b = b * (1.0 - q.a) + q;
    float clear = exp(-k / 0.23) * 0.93;
    vec3 through = b.rgb / max(b.a, 0.001) * mix(vec3(0.97, 0.66, 0.62), vec3(0.58, 0.14, 0.21), smoothstep(0.02, 0.36, k));
    col = mix(col, through, b.a * clear);
    // the surface itself
    float broken = smoothstep(0.38, 0.62, fib(vec2(px.x * 0.0045 + uTime * 0.02, 0.31)).r);
    float lip = max(climbL, climbR) * crossing;
    col = mix(col, vec3(0.80, 0.62, 0.62), (1.0 - smoothstep(0.0, 2.6, depth)) * max(lip, broken * 0.45));
  }
  col += (hash(px * uDpr) - 0.5) * 0.022;
  frag = vec4(col, 1.0);
}`;

// Tileable noise: R,G smooth warps, B short hairs of fiber, A grain.
function fiberTexture() {
  const S = 512;
  const r = rng(7);
  const value = (cells) => {
    const v = Float32Array.from({ length: cells * cells }, r);
    const step = S / cells;
    return (x, y) => {
      const fx = x / step;
      const fy = y / step;
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      let tx = fx - ix;
      let ty = fy - iy;
      tx *= tx * (3 - 2 * tx);
      ty *= ty * (3 - 2 * ty);
      const g = (a, b) => v[((b % cells) * cells) + (a % cells)];
      return (g(ix, iy) * (1 - tx) + g(ix + 1, iy) * tx) * (1 - ty) + (g(ix, iy + 1) * (1 - tx) + g(ix + 1, iy + 1) * tx) * ty;
    };
  };
  const hairs = document.createElement('canvas');
  hairs.width = hairs.height = S;
  const h = hairs.getContext('2d', { willReadFrequently: true });
  h.fillStyle = 'rgb(100,100,100)';
  h.fillRect(0, 0, S, S);
  h.lineCap = 'round';
  for (let i = 0; i < 5200; i++) {
    const x = r() * S;
    const y = r() * S;
    const a = Math.PI / 2 + (r() - 0.5) * 2.4;
    const len = 4 + r() * 18;
    h.strokeStyle = r() < 0.55 ? `rgba(255,255,255,${0.18 + r() * 0.4})` : `rgba(0,0,0,${0.15 + r() * 0.3})`;
    h.lineWidth = 0.6 + r() * 1.4;
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        if (x + ox < -24 || x + ox > S + 24 || y + oy < -24 || y + oy > S + 24) continue;
        h.beginPath();
        h.moveTo(x + ox, y + oy);
        h.quadraticCurveTo(x + ox + Math.cos(a + 0.5) * len * 0.5, y + oy + Math.sin(a + 0.5) * len * 0.5,
          x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len);
        h.stroke();
      }
    }
  }
  const hd = h.getImageData(0, 0, S, S).data;
  const layers = [[value(24), value(64), value(160)], [value(24), value(64), value(160)]];
  const grain = [value(128), value(256)];
  const out = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      for (let c = 0; c < 2; c++) {
        const [a, b, d] = layers[c];
        out[i + c] = 255 * (a(x, y) * 0.45 + b(x, y) * 0.35 + d(x, y) * 0.2);
      }
      out[i + 2] = hd[i];
      out[i + 3] = 255 * (grain[0](x, y) * 0.6 + grain[1](x, y) * 0.4);
    }
  }
  return out;
}

export class Renderer {
  constructor(canvas) {
    // The GPU paints off screen; the page shows the result on a plain 2D canvas.
    const surface = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(2, 2) : document.createElement('canvas');
    const gl = surface.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.gl = gl;
    this.canvas = surface;
    this.shown = canvas.getContext('2d', { alpha: false });
    // a busy or sleeping GPU can drop the context; build it all again when it returns
    surface.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.fence = null;
    });
    surface.addEventListener('webglcontextrestored', () => {
      this.build();
      this.restored?.();
    });
    this.build();
  }

  build() {
    const { gl } = this;
    this.pack = gl.createBuffer();
    this.fence = null;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.u = {};
    for (const n of ['uInk', 'uLook', 'uField', 'uFiber', 'uCut', 'uRes', 'uDpr', 'uTime', 'uWater', 'uWave', 'uSway', 'uFlip', 'uBread', 'uPiece', 'uHinge', 'uEdges']) {
      this.u[n] = gl.getUniformLocation(prog, n);
    }
    const tex = (unit, w, h, data, { repeat = false, mips = false, internal = gl.RGBA8, format = gl.RGBA } = {}) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, gl.UNSIGNED_BYTE, data);
      const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (mips) gl.generateMipmap(gl.TEXTURE_2D);
      return t;
    };
    this.ink = tex(0, TW, TH, null);
    this.look = tex(1, TW, TH, null);
    this.field = tex(2, GW, GH, null);
    tex(3, 512, 512, fiberTexture(), { repeat: true });
    this.cut = tex(4, GW, 1, null);
    ['uInk', 'uLook', 'uField', 'uFiber', 'uCut'].forEach((n, i) => gl.uniform1i(this.u[n], i));
    this.cutData = new Uint8Array(GW * 4);
  }

  setSlice(slice) {
    const { gl } = this;
    const put = (unit, t, data) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TW, TH, gl.RGBA, gl.UNSIGNED_BYTE, data);
    };
    put(0, this.ink, slice.ink);
    // shadow sampling reads a coarser level
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
    gl.generateMipmap(gl.TEXTURE_2D);
    put(1, this.look, slice.look);
  }

  setField(pixels) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.field);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  }

  // held: lowest rows still on the fork; before: the same line before the last tear.
  setCut(held, before) {
    const { gl, cutData } = this;
    const v = (row) => (row >= GH ? 255 : Math.round(((row + 0.5) / GH) * 255));
    for (let x = 0; x < GW; x++) {
      cutData[x * 4] = v(held[x]);
      cutData[x * 4 + 1] = v(before[x]);
      cutData[x * 4 + 3] = 255;
    }
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, this.cut);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, 1, gl.RGBA, gl.UNSIGNED_BYTE, cutData);
  }

  draw(s) {
    const { gl, u, canvas } = this;
    if (gl.isContextLost()) return; // keep the last picture up until it returns
    const w = Math.round(s.width * s.dpr);
    const h = Math.round(s.height * s.dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(u.uRes, s.width, s.height);
    gl.uniform1f(u.uDpr, s.dpr);
    gl.uniform1f(u.uTime, s.time);
    gl.uniform1f(u.uWater, s.water);
    gl.uniform1f(u.uWave, s.wave);
    gl.uniform1f(u.uSway, s.sway);
    gl.uniform1f(u.uFlip, s.live ? 1 : 0);
    gl.uniform4f(u.uBread, s.bread.x, s.bread.y, s.bread.w, s.bread.h);
    gl.uniform4f(u.uPiece, s.piece ? 1 : 0, s.piece?.angle ?? 0, s.piece?.dx ?? 0, s.piece?.dy ?? 0);
    gl.uniform2f(u.uHinge, s.piece?.hx ?? 0, s.piece?.hy ?? 0);
    gl.uniform2f(u.uEdges, s.edges[0], s.edges[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const out = this.shown.canvas;
    if (s.live) {
      // in motion: a straight copy, stretched by the canvas if drawn small
      this.size(out, w, h);
      this.shown.drawImage(canvas, 0, 0);
      this.stage?.();
      return;
    }
    // at rest: read the picture back without making anything wait for it
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pack);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    this.waiting = { w, h };
    gl.flush();
  }

  size(out, w, h) {
    if (out.width !== w || out.height !== h) {
      out.width = w;
      out.height = h;
    }
  }

  // Puts up a resting picture once it is ready. False while one is still coming.
  present() {
    if (!this.fence) return true;
    const { gl } = this;
    if (gl.getSyncParameter(this.fence, gl.SYNC_STATUS) !== gl.SIGNALED && !gl.isContextLost()) return false;
    gl.deleteSync(this.fence);
    this.fence = null;
    const { w, h } = this.waiting;
    const image = new ImageData(w, h);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pack);
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, new Uint8Array(image.data.buffer));
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.size(this.shown.canvas, w, h);
    this.shown.putImageData(image, 0, 0);
    this.stage?.();
    return true;
  }
}
