/**
 * Общий рендерер для <ColorFlow>. ВОССОЗДАН: в архиве kron_arc.zip этого файла не было, поэтому он написан
 * заново под тот же контракт (registerFlow({ canvas, params, fps, onDisable }) → unregister | null).
 * Если у вас есть оригинал lib/flowRenderer.ts из kronwerk-music, просто положите его на это место.
 *
 * Как устроено: ОДИН скрытый WebGL-контекст на всю страницу. Каждый зарегистрированный canvas
 * получает свой кадр через drawImage (так не упираемся в лимит WebGL-контекстов браузера).
 * Рисуем в пониженном разрешении, только видимые canvas, не чаще `fps`.
 *
 * Устойчивость (ничего не выключается «молча» и навсегда):
 *  - слабая/программная графика: качество само снижается, и только если даже минимальное не тянет, включается CSS-градиент;
 *  - prefers-reduced-motion: рисуется один неподвижный кадр вместо пустого градиента;
 *  - потеря WebGL-контекста: ждём восстановления и продолжаем;
 *  - причина всегда видна в консоли браузера: введите  __kwFlow  (state / reason / renderer / quality).
 */
export type FlowParams = { rgb: number[]; speed: number; intensity: number; vignette: number }
type Opts = { canvas: HTMLCanvasElement; params: () => FlowParams; fps?: number; onDisable?: () => void }
type Entry = {
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; params: () => FlowParams; onDisable?: () => void
  minGap: number; lastDraw: number; clock: number; visible: boolean; shown: boolean; io: IntersectionObserver
}

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes; uniform float uT, uI, uV;
uniform vec3 uC0, uC1, uC2, uC3;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 3; i++){ v += a * noise(p); p = p * 2.02 + vec2(17.1, 9.3); a *= .5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = (uv - .5) * vec2(asp, 1.) * 0.95;   // низкая пространственная частота: широкие редкие ленты
  float t = uT;
  // domain warping: два слоя искажения дают длинные шелковистые «ленты»
  vec2 q = vec2(fbm(p + vec2(0., t * .55)), fbm(p + vec2(5.2, 1.3) - t * .4));
  vec2 r = vec2(fbm(p + 2.2 * q + vec2(1.7, 9.2) + t * .3), fbm(p + 2.2 * q + vec2(8.3, 2.8) - t * .25));
  float f = fbm(p + 2.2 * r);
  vec3 col = mix(uC0, uC1, smoothstep(.15, .7, f));
  col = mix(col, uC2, smoothstep(.35, .9, r.x));
  col = mix(col, uC3, smoothstep(.45, .95, q.y) * .9);
  col *= (.18 + 1.0 * smoothstep(.05, .6, f)) * uI;
  // почти чёрный центр под заголовком, свечение только ближе к краям (uV больше = шире чёрная зона)
  float d = length((uv - .5) * vec2(asp, 1.)) / (.5 * length(vec2(asp, 1.))); // 0 в центре, 1 в углах на любом экране
  col *= mix(.03, 1., smoothstep(.14 * uV, .82 * uV, d));
  vec3 bg = vec3(.0196, .0235, .0314);
  gl_FragColor = vec4(mix(bg, col, clamp(length(col) * 1.6, 0., 1.)), 1.);
}`

let state: 'new' | 'ok' | 'lost' | 'off' = 'new'
let reduced = false
let quality = 0.5 // доля CSS-размера, в которой рисуем; адаптивно снижается на слабых машинах
let acc = 0, n = 0, strikes = 0
const diag: { state: string; reason: string; renderer: string; quality: number } = { state: 'new', reason: '', renderer: '', quality }
function report(st: typeof state, reason = '') {
  state = st; diag.state = st; diag.reason = reason; diag.quality = quality
  if (typeof window !== 'undefined') (window as unknown as { __kwFlow?: typeof diag }).__kwFlow = diag
  if (st === 'off') console.info(`[flow] фон-шейдер выключен: ${reason}. Показан CSS-градиент.`)
}
let gl: WebGLRenderingContext
let glCanvas: HTMLCanvasElement
let loc: Record<string, WebGLUniformLocation | null> = {}
const entries = new Set<Entry>()
let raf = 0

function shader(type: number, src: string) {
  const s = gl.createShader(type)!
  gl.shaderSource(s, src); gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader')
  return s
}

function setup() {
  const prog = gl.createProgram()!
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link')
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW) // один треугольник на весь экран
  const a = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
  for (const n of ['uRes', 'uT', 'uI', 'uV', 'uC0', 'uC1', 'uC2', 'uC3']) loc[n] = gl.getUniformLocation(prog, n)
}

function init() {
  if (state === 'ok' || state === 'lost') return true
  if (state === 'off') return false
  try {
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    glCanvas = document.createElement('canvas')
    const ctx = (glCanvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power' }) ||
      glCanvas.getContext('experimental-webgl')) as WebGLRenderingContext | null
    if (!ctx) { report('off', 'WebGL недоступен (включите аппаратное ускорение в настройках браузера)'); return false }
    gl = ctx
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    diag.renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'unknown'
    if (/swiftshader|llvmpipe|software|basic render/i.test(diag.renderer)) quality = 0.3 // программный рендер: стартуем с малого разрешения
    setup()
    glCanvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; report('lost', 'контекст потерян, ждём восстановления') })
    glCanvas.addEventListener('webglcontextrestored', () => { try { setup(); report('ok'); wake() } catch { shutdown('не удалось восстановить контекст') } })
    document.addEventListener('visibilitychange', wake)
    report('ok')
    return true
  } catch (err) {
    report('off', `ошибка шейдера: ${err instanceof Error ? err.message : err}`)
    return false
  }
}

function shutdown(reason: string) {
  report('off', reason)
  cancelAnimationFrame(raf); raf = 0
  for (const e of [...entries]) { e.io.disconnect(); entries.delete(e); e.onDisable?.() }
}

function draw(e: Entry, now: number) {
  const { rgb, speed, intensity, vignette } = e.params()
  const cw = e.canvas.clientWidth, ch = e.canvas.clientHeight
  if (!cw || !ch) return
  const k = Math.min(quality, 960 / Math.max(cw, ch)) // не больше 960 px по длинной стороне
  const w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k))
  if (e.canvas.width !== w || e.canvas.height !== h) { e.canvas.width = w; e.canvas.height = h }
  if (glCanvas.width !== w || glCanvas.height !== h) { glCanvas.width = w; glCanvas.height = h }
  gl.viewport(0, 0, w, h)
  const gap = now - e.lastDraw
  if (!reduced) e.clock += Math.min(0.1, gap / 1000) * speed
  gl.uniform2f(loc.uRes, w, h)
  gl.uniform1f(loc.uT, e.clock)
  gl.uniform1f(loc.uI, intensity)
  gl.uniform1f(loc.uV, vignette)
  for (let i = 0; i < 4; i++) gl.uniform3f(loc['uC' + i], rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2])
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  e.ctx.drawImage(glCanvas, 0, 0)
  e.lastDraw = now
  // Замер реальной частоты кадров: если стабильно ниже ~16 к/с, снижаем разрешение; на минимуме выключаем.
  if (e.shown && !reduced && gap < 300) {
    acc += gap; n++
    if (n >= 24) {
      const avg = acc / n; acc = 0; n = 0
      // < ~14 к/с: снижаем разрешение. Совсем выключаем только при <~9 к/с на минимальном качестве, дважды подряд
      // (иначе экономия заряда или тормоза dev-режима могли бы навсегда отключить фон на нормальной видеокарте).
      if (avg > 70 && quality > 0.2) { quality = Math.max(0.15, quality * 0.65); diag.quality = quality; strikes = 0 }
      else if (avg > 110 && quality <= 0.2) { if (++strikes >= 2) { shutdown('устройство слишком слабое для анимации'); return } }
      else strikes = 0
    }
  }
  if (!e.shown) { e.shown = true; e.canvas.style.transition = 'opacity .9s ease'; e.canvas.style.opacity = '1' }
}

function frame(now: number) {
  raf = 0
  if (state !== 'ok' || document.hidden || !entries.size) return
  let busy = false
  for (const e of entries) {
    if (!e.visible) { busy = true; continue }
    if (reduced && e.shown) continue // reduced-motion: один неподвижный кадр
    busy = true
    if (now - e.lastDraw >= e.minGap) draw(e, now)
    if (state !== 'ok') return
  }
  if (busy) raf = requestAnimationFrame(frame)
}
function wake() { if (!raf && state === 'ok' && entries.size && !document.hidden) raf = requestAnimationFrame(frame) }

export function registerFlow({ canvas, params, fps = 30, onDisable }: Opts): (() => void) | null {
  if (typeof window === 'undefined' || !init()) return null
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const entry: Entry = {
    canvas, ctx, params, onDisable, minGap: 1000 / fps - 2, lastDraw: performance.now() - 1000 / fps, clock: Math.random() * 20,
    visible: false, shown: false,
    io: new IntersectionObserver(([o]) => { entry.visible = o.isIntersecting; if (o.isIntersecting) { entry.lastDraw = performance.now() - 1000 / fps; wake() } }),
  }
  entry.io.observe(canvas)
  entries.add(entry)
  wake()
  return () => {
    entry.io.disconnect(); entries.delete(entry)
    if (!entries.size) { cancelAnimationFrame(raf); raf = 0 }
  }
}
