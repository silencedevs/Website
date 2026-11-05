// VincentHosting scene, rendered identically but cheaper per pixel.
//
// The original fragment shader wrote only one value to the screen (the red channel, derived
// from the green output of the scene), so this version:
//  - computes just that single channel instead of three,
//  - moves every time-only trigonometric term (rotations, satellite orbits, blend factor) out of
//    the 80-step ray march and into per-frame uniforms (sceneUniforms below),
//  - skips the ray march for pixels whose ray never enters a bounding sphere around the scene,
//    and starts it at the sphere's entry point for the others,
//  - skips the distorted satellite evaluation while a satellite provably cannot influence the
//    smooth union (a lower bound on its distance, minus the 0.05 distortion, is beyond the blend),
//  - uses the 4-tap tetrahedron gradient instead of 6-tap central differences.
// Geometry, ray marching constants, refraction, lighting and colour mapping are unchanged.
export const fragmentShader = `#version 300 es
precision highp float;

uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_mouse;
uniform mat2 u_rot[4];
uniform vec3 u_sat[4];
uniform mat2 u_satRot[4];
uniform float u_blend;

out vec4 outColor;

#define PI 3.14159265359
#define TAU 6.28318530718
#define MAX_STEPS 80
#define MAX_DIST 50.0
#define SURF_DIST 0.001
#define BOUND_RADIUS 4.1

vec2 gOffset;

mat2 rot(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

float sdOctahedron(vec3 p, float s) {
  p = abs(p);
  float m = p.x + p.y + p.z - s;
  vec3 q;
  if (3.0 * p.x < m) q = p.xyz;
  else if (3.0 * p.y < m) q = p.yzx;
  else if (3.0 * p.z < m) q = p.zxy;
  else return m * 0.57735027;
  float k = clamp(0.5 * (q.z - q.y + s), 0.0, s);
  return length(vec3(q.x, q.y - s + k, q.z - k));
}

float sdTriPrism(vec3 p, vec2 h) {
  vec3 q = abs(p);
  return max(q.z - h.y, max(q.x * 0.866025 + p.y * 0.5, -p.y) - h.x * 0.5);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

float map(vec3 p) {
  p.xy += gOffset;

  p.xz *= u_rot[0];
  p.xy *= u_rot[1];

  vec3 p1 = p;
  p1.yz *= u_rot[2];

  float phase = u_time * 0.5;
  float coreDistort = sin(p1.x * 3.0 + phase) * sin(p1.y * 3.0 + phase) * sin(p1.z * 3.0 + phase) * 0.1;
  float core = sdOctahedron(p1, 1.6) + coreDistort;

  vec3 p2 = p1;
  p2.xy *= u_rot[3];
  float prism = sdTriPrism(p2, vec2(1.4, 2.0));
  core = smax(core, -prism, 0.2);

  float d = core;

  for (int i = 0; i < 4; i++) {
    vec3 po = p - u_sat[i];
    // The octahedron (radius 0.4) plus its distortion (at most 0.05) lies inside a sphere of
    // radius 0.45, so this is a lower bound. If it is already beyond the blend range the smooth
    // union returns d unchanged and the exact satellite does not have to be evaluated.
    if (length(po) - 0.45 - d < u_blend) {
      float fi = float(i);
      po.xy *= u_satRot[i];
      float satDistort = sin(po.x * 5.0 + fi) * sin(po.y * 5.0 + fi) * sin(po.z * 5.0 + fi) * 0.05;
      float satellite = sdOctahedron(po, 0.4) + satDistort;
      d = smin(d, satellite, u_blend);
    }
  }

  return d;
}

vec3 getNormal(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  const float h = 0.0008;
  return normalize(
    k.xyy * map(p + k.xyy * h) +
    k.yyx * map(p + k.yyx * h) +
    k.yxy * map(p + k.yxy * h) +
    k.xxx * map(p + k.xxx * h)
  );
}

// Primary ray: only the region inside the bounding sphere can contain the surface.
float raymarchScene(vec3 ro, vec3 rd) {
  vec3 oc = ro + vec3(gOffset, 0.0);
  float b = dot(oc, rd);
  float h = b * b - (dot(oc, oc) - BOUND_RADIUS * BOUND_RADIUS);
  if (h < 0.0) return MAX_DIST;
  h = sqrt(h);
  float t = max(-b - h, 0.0);
  float tEnd = -b + h;
  for (int i = 0; i < MAX_STEPS; i++) {
    float d = map(ro + rd * t);
    if (abs(d) < SURF_DIST) break;
    t += d * 0.7;
    if (t > tEnd) return MAX_DIST;
  }
  return t;
}

// Refracted ray: starts just inside the surface, exactly as the original.
float raymarchInner(vec3 ro, vec3 rd) {
  float t = 0.0;
  for (int i = 0; i < MAX_STEPS; i++) {
    float d = map(ro + rd * t);
    if (abs(d) < SURF_DIST || t > MAX_DIST) break;
    t += d * 0.7;
  }
  return t;
}

// Green component of the original getGlow(), the only one the final colour uses.
float glowGreen(vec3 rd) {
  float a = 0.5 + 0.5 * sin(rd.x * 2.0 + u_time * 0.15);
  float b = 0.5 + 0.5 * sin(rd.y * 2.5 + u_time * 0.12 + 1.3);
  float c = 0.5 + 0.5 * sin(rd.z * 1.7 + u_time * 0.10 + 2.6);

  float g = mix(0.08, 0.42, a);
  g = mix(g, 0.88, b * 0.75);
  g += c * c * c * 0.35;
  return g;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y);

  vec2 m = (u_mouse - 0.5) * 0.15;
  gOffset = (u_mouse - 0.5) * 0.6 * 0.25;
  vec3 ro = vec3(m.x * 2.0, m.y * 2.0, 5.5);
  vec3 rd = normalize(vec3(uv, -1.0));

  rd.xy *= rot(m.x * 0.08);
  rd.yz *= rot(m.y * 0.08);

  float t = raymarchScene(ro, rd);
  bool hit = t < MAX_DIST;

  float g = 0.0;
  float edgeAccent = 0.0;

  if (hit) {
    vec3 p = ro + rd * t;
    vec3 normal = getNormal(p);
    vec3 viewDir = normalize(ro - p);

    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);

    float ior = 1.5;
    vec3 refractDir = refract(rd, normal, 1.0 / ior);

    if (length(refractDir) > 0.0) {
      float t2 = raymarchInner(p - normal * 0.01, refractDir);

      if (t2 < MAX_DIST) {
        vec3 p2 = p - normal * 0.01 + refractDir * t2;
        vec3 normal2 = getNormal(p2);

        vec3 refracted = refract(refractDir, -normal2, ior);
        g = pow(glowGreen(refracted) * 1.50, 0.7) * 5.0;
      } else {
        g = glowGreen(refractDir) * 2.0;
      }
    }

    vec3 lightDir = normalize(vec3(1.0, 1.0, -1.0));
    vec3 halfDir = normalize(lightDir + viewDir);
    float spec = pow(max(dot(normal, halfDir), 0.0), 150.0);
    g += spec * 3.5;

    float fresWave = 0.5 + 0.5 * sin(fresnel * TAU + u_time);
    g += fresnel * mix(0.65, 1.00, fresWave) * 1.4;

    float edge = pow(1.0 - abs(dot(viewDir, normal)), 4.0);
    g += edge * 0.8;
    edgeAccent = smoothstep(0.55, 0.95, edge);

    float sss = pow(max(dot(-normal, lightDir), 0.0), 2.0);
    g += sss * 0.85 * 0.6;
  }

  float vignette = 1.0 - length(uv) * 0.4;
  vignette = smoothstep(0.3, 1.0, vignette);
  g *= vignette;

  g = pow(g, 0.88);
  g *= 1.12;

  outColor = vec4(hit ? max((138.0 / 255.0) * clamp(0.65 + 0.35 * g, 0.0, 1.0), edgeAccent) : 0.0, 0.0, 0.0, 1.0);
}
`;

const rotation = (angle) => { const s = Math.sin(angle), c = Math.cos(angle); return [c, -s, s, c]; };

// Per-frame values that only depend on time. Computed in double precision on the CPU and uploaded
// as uniforms, so the ray march does not recompute them for every step of every pixel.
export function sceneUniforms(time) {
  const TAU = 6.28318530718, PI = 3.14159265359;
  const rot = new Float32Array([...rotation(time * 0.05), ...rotation(time * 0.035), ...rotation(time * 0.065), ...rotation(PI * 0.25 + time * 0.09)]);
  const sat = new Float32Array(12), satRot = new Float32Array(16);
  for (let i = 0; i < 4; i++) {
    const angle = i * TAU / 4 + time * 0.13;
    const radius = 3 + 0.3 * Math.sin(time * 0.18 + i);
    sat.set([Math.cos(angle) * radius, Math.sin(angle * 0.7), Math.sin(angle) * radius], i * 3);
    satRot.set(rotation(time * 0.22 + i), i * 4);
  }
  return { rot, sat, satRot, blend: 0.2 + 0.15 * (0.5 + 0.5 * Math.sin(time * 0.7)) };
}
