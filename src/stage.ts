import { STRIDE, type Setup, type Track, type V3 } from './physics';
import { BLUR_F, MOVE_V, NONE_F, QUAD_V, SHOW_F, STAR_F, STAR_V, STEPS } from './shaders';

type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null };
interface Target { f: WebGLFramebuffer; t: WebGLTexture; w: number; h: number }
/** `shift` moves the middle of the picture (-1 to 1) when a panel covers part of it; `land` is right, up and forward for somebody on the ground. */
export interface Eye { at: V3; right: V3; up: V3; ahead: V3; fov: number; inside: boolean; shift: [number, number]; land?: [V3, V3, V3] }

/** Holds the stars on the graphics card, moves them, and draws them. */
export class Stage {
  private gl: WebGL2RenderingContext; private move: Prog; private star: Prog; private blur: Prog; private show: Prog;
  private sides: { vao: WebGLVertexArrayObject; buf: WebGLBuffer }[] = []; private feedback: WebGLTransformFeedback; private empty: WebGLVertexArrayObject;
  private now = 0; private setup!: Setup; private track!: Track; private hdr: boolean; private full?: Target; private small: Target[] = [];
  count = 0; drawn = 0; step = 0; w = 1; h = 1; tint = false; scale = 1;
  constructor(private c: HTMLCanvasElement) {
    const gl = c.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    if (!gl) throw new Error('webgl2');
    this.gl = gl; this.hdr = !!gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
    const build = (v: string, f: string, out?: string[]): Prog => {
      const p = gl.createProgram();
      for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const o = gl.createShader(k)!; gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o) ?? 'shader'); }
      if (out) gl.transformFeedbackVaryings(p, out, gl.INTERLEAVED_ATTRIBS);
      gl.linkProgram(p); const seen = new Map<string, WebGLUniformLocation | null>();
      return { p, u: (n) => { if (!seen.has(n)) seen.set(n, gl.getUniformLocation(p, n)); return seen.get(n)!; } };
    };
    this.move = build(MOVE_V, NONE_F, ['vPos', 'vVel']); this.star = build(STAR_V, STAR_F); this.blur = build(QUAD_V, BLUR_F); this.show = build(QUAD_V, SHOW_F);
    this.feedback = gl.createTransformFeedback(); this.empty = gl.createVertexArray();
  }
  load(s: Setup, t: Track, data: Float32Array<ArrayBuffer>) {
    const { gl } = this;
    this.sides.forEach((x) => { gl.deleteBuffer(x.buf); gl.deleteVertexArray(x.vao); });
    this.sides = [0, 1].map(() => {
      const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_COPY);
      for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, i * 16); }
      return { vao, buf };
    });
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    this.setup = s; this.track = t; this.count = this.drawn = data.length / STRIDE; this.now = 0; this.step = 0;
  }
  /** Draw fewer stars on slow machines. They are shuffled, so the picture only gets thinner. */
  thin(k: number) { this.drawn = Math.max(30000, Math.floor(this.drawn * k)); }
  private halos(q: Prog) { const { gl } = this, { a, b } = this.setup; gl.uniform2f(q.u('uHaloA'), a.mass, a.size); gl.uniform2f(q.u('uHaloB'), b.mass, b.size); }
  /** Move toward a moment, at most `most` million years at a time. Going back is the same step with the sign turned round. */
  seek(to: number, most: number) {
    const { gl, move } = this, goal = Math.max(0, Math.min(this.track.steps, Math.round(to))); let left = Math.min(most, Math.abs(goal - this.step));
    if (!left) return;
    const dir = goal > this.step ? 1 : -1;
    gl.useProgram(move.p); this.halos(move); gl.uniform1f(move.u('uDt'), dir); gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, this.feedback);
    while (left > 0) {
      const n = Math.min(STEPS, left), A = new Float32Array((STEPS + 1) * 3), B = new Float32Array((STEPS + 1) * 3);
      for (let i = 0; i <= n; i++) { const o = (this.step + dir * i) * 3; A.set(this.track.a.subarray(o, o + 3), i * 3); B.set(this.track.b.subarray(o, o + 3), i * 3); }
      gl.uniform3fv(move.u('uA'), A); gl.uniform3fv(move.u('uB'), B); gl.uniform1i(move.u('uN'), n);
      gl.bindVertexArray(this.sides[this.now].vao); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, this.sides[1 - this.now].buf);
      gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, this.count); gl.endTransformFeedback(); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
      this.now = 1 - this.now; this.step += dir * n; left -= n;
    }
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); gl.bindVertexArray(null);
  }
  centre(k: 'a' | 'b', step = this.step): V3 { const t = this.track[k], o = step * 3; return [t[o], t[o + 1], t[o + 2]]; }

  resize() {
    const { gl, c } = this, d = Math.min(devicePixelRatio || 1, 1.75) * this.scale, w = Math.max(2, Math.round(c.clientWidth * d)), h = Math.max(2, Math.round(c.clientHeight * d));
    if (w === this.w && h === this.h && this.full) return;
    this.w = c.width = w; this.h = c.height = h;
    const make = (tw: number, th: number): Target => {
      const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t);
      if (this.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, tw, th, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f, t, w: tw, h: th };
    };
    [this.full, ...this.small].forEach((x) => { if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } });
    this.full = make(w, h); const q = (n: number) => [Math.max(2, w >> n), Math.max(2, h >> n)] as const;
    this.small = [make(...q(2)), make(...q(2)), make(...q(4)), make(...q(4))];
  }
  draw(e: Eye) {
    const { gl, star, blur, show } = this; if (!this.full) return;
    const tan = Math.tan(e.fov / 2), sx = this.h / this.w / tan, sy = 1 / tan, dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], { right: r, up: u, ahead: a, at } = e;
    const near = e.inside ? 0.05 : 0.5, zz = 1, zw = -2 * near;
    const [mx, my] = e.shift, deep = -dot(a, at);
    const cam = new Float32Array([r[0] * sx + a[0] * mx, u[0] * sy + a[0] * my, a[0] * zz, a[0], r[1] * sx + a[1] * mx, u[1] * sy + a[1] * my, a[1] * zz, a[1], r[2] * sx + a[2] * mx, u[2] * sy + a[2] * my, a[2] * zz, a[2], -dot(r, at) * sx + deep * mx, -dot(u, at) * sy + deep * my, deep * zz + zw, deep]);
    const unit = this.h / 810;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.full.f); gl.viewport(0, 0, this.w, this.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(star.p); this.halos(star); gl.uniformMatrix4fv(star.u('uCam'), false, cam); gl.uniform1f(star.u('uSize'), unit * (e.inside ? 40 : 62 / tan * 0.45)); gl.uniform1f(star.u('uInside'), +e.inside); gl.uniform1f(star.u('uNear'), 150); gl.uniform1f(star.u('uTint'), +this.tint);
    gl.uniform1f(star.u('uLight'), (e.inside ? 1 : 0.24) * 260000 / this.drawn / (this.hdr ? 1 : 1.5)); gl.uniform3fv(star.u('uA'), this.centre('a')); gl.uniform3fv(star.u('uB'), this.centre('b'));
    gl.bindVertexArray(this.sides[this.now].vao); gl.drawArrays(gl.POINTS, 0, this.drawn);
    gl.disable(gl.BLEND); gl.bindVertexArray(this.empty); gl.useProgram(blur.p); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(blur.u('uT'), 0);
    const pass = (from: Target, to: Target, x: number, y: number) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform2f(blur.u('uD'), x / to.w, y / to.h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const [p, q, s, t] = this.small;
    pass(this.full, p, 1, 0); pass(p, q, 0, 1); pass(q, p, 1.6, 0); pass(p, q, 0, 1.6); pass(q, s, 1, 0); pass(s, t, 0, 1); pass(t, s, 2, 0); pass(s, t, 0, 2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.w, this.h); gl.useProgram(show.p);
    [this.full, q, t].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform1i(show.u(['uT', 'uB1', 'uB2'][i]), i); });
    gl.uniformMatrix3fv(show.u('uRay'), false, new Float32Array([...r, ...u, ...a])); gl.uniform2f(show.u('uTan'), 1 / sx, tan); gl.uniform1f(show.u('uGain'), 1); gl.uniform2f(show.u('uShift'), mx, my); gl.uniform1f(show.u('uOn'), +!!e.land); if (e.land) gl.uniformMatrix3fv(show.u('uLand'), false, new Float32Array(e.land.flat())); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  }
}
