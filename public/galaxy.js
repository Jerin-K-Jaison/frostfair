// Galaxy background from React Bits, converted to plain JavaScript
(() => {
  const SET = { density: 0.6, glow: 0.18, flare: 0.5, starSpeed: 0.1, speed: 0.3, twinkle: 0.2, rotationSpeed: 0.015, repulsion: 1, layers: 3, hueShift: 140, saturation: 0 };
  const canvas = document.createElement('canvas');
  canvas.id = 'galaxy'; canvas.setAttribute('aria-hidden', 'true'); document.body.prepend(canvas);
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return;
  const VERT = `#version 300 es
in vec2 aPosition;
void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }`;
  const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform float uTime, uGloss, uDepth, uDensity, uHueShift, uSpeed, uStarGlow, uFlareGain, uSquash, uSaturation, uTwinkle, uAngle, uStrength, uActive, uWarp, uReveal;
uniform vec2 uResolution, uMouse;
uniform int uLayers;
out vec4 outColor;
#define CUT 0.2
#define MAT45 mat2(0.7071, -0.7071, 0.7071, 0.7071)
float Hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float tri(float x) { return abs(fract(x) * 2.0 - 1.0); }
float tris(float x) { return 1.0 - smoothstep(0.0, 1.0, abs(2.0 * fract(x) - 1.0)); }
float trisn(float x) { return 2.0 * tris(x) - 1.0; }
vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}
float Star(vec2 uv, float flare, vec2 radial, float invReach) {
  float along = dot(uv, radial);
  float d = sqrt(max(dot(uv, uv) - uSquash * along * along, 0.0));
  float m = uStarGlow / d;
  m += smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0)) * flare * uFlareGain;
  uv *= MAT45;
  m += smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0)) * 0.3 * flare * uFlareGain;
  m *= smoothstep(1.0, 0.2, d * invReach);
  m *= mix(1.0, smoothstep(1.0, 0.55, length(uv) * invReach), min(uWarp * 4.0, 1.0));
  return m;
}
vec3 StarLayer(vec2 uv, vec2 radial, vec2 repelAt, float pushCells, float spread) {
  vec3 col = vec3(0.0);
  vec2 gv = fract(uv) - 0.5;
  vec2 id = floor(uv);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 offset = vec2(float(x), float(y));
    vec2 si = id + offset;
    float seed = Hash21(si);
    float size = fract(seed * 345.32);
    float flareSize = smoothstep(0.9, 1.0, size) * tri(uGloss / (3.0 * seed + 1.0));
    float red = smoothstep(CUT, 1.0, Hash21(si + 1.0)) + CUT;
    float blu = smoothstep(CUT, 1.0, Hash21(si + 3.0)) + CUT;
    vec3 base = vec3(red, min(red, blu) * seed, blu);
    float hue = fract(atan(base.g - base.r, base.b - base.r) / 6.28318 + 0.5 + uHueShift / 360.0);
    float sat = length(base - vec3(dot(base, vec3(0.299, 0.587, 0.114)))) * uSaturation;
    base = hsv2rgb(vec3(hue, sat, max(max(base.r, base.g), base.b)));
    vec2 pad = vec2(tris(seed * 34.0 + uTime * uSpeed / 10.0), tris(seed * 38.0 + uTime * uSpeed / 30.0)) - 0.5;
    vec2 away = si + 0.5 + pad - repelAt;
    float dist = length(away);
    float q = dist * spread;
    float cells = pushCells * exp(-q * q);
    float moved = cells * inversesqrt(1.0 + cells * cells * 2.78);
    vec2 shift = away * (moved / max(dist, 0.0001));
    float star = Star(gv - offset - pad - shift, flareSize, radial, 1.0 / (1.0 - moved));
    float twinkle = mix(1.0, trisn(uTime * uSpeed + seed * 6.2831) * 0.5 + 1.0, uTwinkle);
    col += star * twinkle * size * base;
  }
  return col;
}
void main() {
  vec2 focal = 0.5 * uResolution;
  vec2 uv = (gl_FragCoord.xy - focal) / uResolution.y;
  vec2 repelAt = (uMouse * uResolution - focal) / uResolution.y;
  float push = uStrength * 0.05 * uActive;
  float radius = 0.16 + 0.04 * uStrength;
  vec2 radial = length(uv) > 0.0001 ? normalize(uv) : vec2(1.0, 0.0);
  mat2 rot = mat2(cos(uAngle), -sin(uAngle), sin(uAngle), cos(uAngle));
  uv = rot * uv; radial = rot * radial; repelAt = rot * repelAt;
  vec3 col = vec3(0.0);
  for (int k = 0; k < 8; k++) {
    if (k >= uLayers) break;
    float i = float(k) / float(uLayers);
    float depth = fract(i + uDepth);
    float scale = mix(20.0 * uDensity, 0.5 * uDensity, depth);
    vec2 off = vec2(i * 453.32);
    col += StarLayer(uv * scale + off, radial, repelAt * scale + off, push * scale, 1.0 / (scale * radius)) * depth * smoothstep(1.0, 0.9, depth);
  }
  col *= uReveal;
  float alpha = min(smoothstep(0.0, 0.3, length(col)), 1.0);
  outColor = vec4(col * alpha, alpha);
}`;
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return console.warn(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'aPosition');
  gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const loc = {}, set = (name, v) => gl.uniform1f(loc[name] ??= gl.getUniformLocation(program, name), v);
  const U = n => gl.getUniformLocation(program, n), res = U('uResolution'), mouse = U('uMouse');
  gl.uniform1i(U('uLayers'), SET.layers);
  set('uDensity', SET.density); set('uHueShift', SET.hueShift); set('uSpeed', SET.speed); set('uSaturation', SET.saturation);
  set('uTwinkle', SET.twinkle); set('uStrength', SET.repulsion); set('uFlareGain', SET.glow * SET.flare);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointer = { x: 0.5, y: 0.5, inside: false };
  const st = { time: 0, gloss: 0, depth: 0, angle: 0, mx: 0.5, my: 0.5, active: 0, boost: 0, reveal: reduce ? 1 : 0 };
  let last = 0;
  const draw = () => {
    const stretch = 1 + st.boost * 5, fade = Math.min(1, st.reveal / 0.35);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(res, canvas.width, canvas.height); gl.uniform2f(mouse, st.mx, st.my);
    set('uTime', st.time); set('uGloss', st.gloss); set('uDepth', st.depth); set('uAngle', st.angle);
    set('uActive', st.active); set('uWarp', st.boost); set('uReveal', fade * fade * (3 - 2 * fade));
    set('uStarGlow', 0.05 * SET.glow / Math.pow(stretch, 0.6)); set('uSquash', 1 - 1 / (stretch * stretch));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1 : 1.5);
    canvas.width = Math.round(canvas.clientWidth * ratio); canvas.height = Math.round(canvas.clientHeight * ratio); draw();
  };
  const frame = now => {
    requestAnimationFrame(frame);
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60; last = now;
    // The sky holds still while a game is open, to keep play smooth
    if (reduce || location.hash.length > 1) return;
    const intro = document.getElementById('intro');
    if (st.reveal < 1 && (!intro || intro.classList.contains('gone'))) {
      st.reveal = Math.min(1, st.reveal + dt / 2.2); st.boost = Math.max(st.boost, (1 - st.reveal) ** 2 * 1.4);
    }
    const flight = SET.starSpeed / 10;
    st.time += dt; st.gloss += dt * flight; st.depth += dt * flight * SET.speed * (1 + st.boost * 14); st.angle += dt * SET.rotationSpeed;
    st.boost *= Math.exp(-dt * 1.3); if (st.boost < 0.001) st.boost = 0;
    const follow = 1 - Math.exp(-dt / 0.325);
    if (pointer.inside) { st.mx += (pointer.x - st.mx) * follow; st.my += (pointer.y - st.my) * follow; }
    st.active += ((pointer.inside ? 1 : 0) - st.active) * follow;
    draw();
  };
  const locate = e => { pointer.inside = true; pointer.x = e.clientX / innerWidth; pointer.y = 1 - e.clientY / innerHeight; };
  addEventListener('pointermove', locate, { passive: true });
  addEventListener('pointerdown', e => { locate(e); if (!reduce && location.hash.length < 2) st.boost = Math.min(1.6, st.boost + 1); }, { passive: true });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => { if (e.pointerType !== 'mouse') pointer.inside = false; });
  document.documentElement.addEventListener('pointerleave', () => pointer.inside = false);
  addEventListener('resize', resize); resize(); requestAnimationFrame(frame);
})();
