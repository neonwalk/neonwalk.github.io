import{N as D,F as V,a as I,b as g}from"./webgl-core-DpvZbhbY.js";const d=`
float safePow(float x, float y) {
  return x <= 0.0 ? 0.0 : pow(max(x, 1e-6), y);
}

vec3 safeNormalize(vec3 v, vec3 fallback) {
  float len = length(v);
  return len > 1e-4 ? (v / len) : fallback;
}
`,y=`${d}
uniform vec4 uRoadSpine[24];
uniform vec4 uActiveFork;
uniform vec4 uActiveForkFrame;

vec4 evalRoadSpine(float relZ, float side) {
  float absSide = abs(side);
  bool isForkFixed = (absSide < 0.75 || absSide > 1.5);
  if (isForkFixed && uActiveFork.z > 0.5) {
    float localS = (uPoseZ + relZ) - uActiveForkFrame.z;
    float cosF = uActiveForkFrame.x;
    float sinF = uActiveForkFrame.y;
    return vec4(
      uActiveFork.x + localS * sinF,
      uActiveFork.y + localS * cosF,
      cosF,
      sinF
    );
  }
  float f = clamp((relZ + 16.0) * 0.5, 0.0, 23.0);
  int i1 = min(int(floor(f)), 22);
  float t = f - float(i1);
  int i0 = max(0, i1 - 1);
  int i2 = min(23, i1 + 1);
  int i3 = min(23, i1 + 2);
  vec4 p0 = uRoadSpine[i0];
  vec4 p1 = uRoadSpine[i1];
  vec4 p2 = uRoadSpine[i2];
  vec4 p3 = uRoadSpine[i3];
  float t2 = t * t;
  float t3 = t2 * t;
  vec4 sp = 0.5 * (
    2.0 * p1 +
    (-p0 + p2) * t +
    (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2 +
    (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
  );
  float dirLen = length(sp.zw);
  vec2 cs = dirLen > 1e-4 ? (sp.zw / dirLen) : vec2(1.0, 0.0);
  return vec4(sp.x, sp.y, cs.x, cs.y);
}

float stageCurveOffsetX(float relZ, float side, float cosDelta) {
  float absSide = abs(side);
  float signSide = side < 0.0 ? -1.0 : (side > 0.0 ? 1.0 : 0.0);
  bool isDivider = (absSide > 0.01 && absSide < 0.75);
  float farSide = absSide > 0.75 ? signSide : 0.0;
  float nearWeight = isDivider ? clamp(side * 2.0, -1.0, 1.0) : (absSide > 0.75 ? signSide : 0.0);
  float farSpan = max(uStageParams.y - uStageParams.x, 1e-4);
  float nearStart = isDivider ? 3.5 : uStageParams.x;
  float nearSpan = max(nearStart - (${D.toFixed(2)}), 1e-4);
  float farU = max(0.0, (relZ - uStageParams.x) / farSpan);
  float nearU = max(0.0, (nearStart - relZ) / nearSpan);
  float farTurnFade = max(0.0, cosDelta);
  float farOffset = uStageParams.z * farTurnFade * safePow(farU, ${V.toFixed(2)});
  float nearOffset = uStageParams.w * safePow(nearU, ${I.toFixed(2)});
  return farSide * farOffset + nearWeight * nearOffset;
}
`,C=`${y}
vec4 projectLocal3DSignVertex(vec3 localPos, out float outRelZ) {
  float sideSign = uSide < 0.0 ? -1.0 : 1.0;
  vec3 worldPos;
  if (uIsSide > 0.5) {
    float rawX = uAnchorWorld.x - sideSign * (localPos.z + uAnchorWorld.w);
    float rawZ = uAnchorWorld.z - sideSign * localPos.x;
    float relZ = rawZ - uPoseZ;
    outRelZ = relZ;
    vec4 sp = evalRoadSpine(relZ, uSide);
    float lateral = rawX + stageCurveOffsetX(relZ, uSide, sp.z);
    worldPos = vec3(
      sp.x + lateral * sp.z,
      uAnchorWorld.y + localPos.y,
      uPoseZ + sp.y - lateral * sp.w
    );
  } else {
    float anchorRelZ = uAnchorWorld.z - uPoseZ;
    float forwardOffset = -(localPos.z + uAnchorWorld.w);
    outRelZ = anchorRelZ + forwardOffset;
    vec4 sp = evalRoadSpine(anchorRelZ, uSide);
    float lateral = uAnchorWorld.x + stageCurveOffsetX(anchorRelZ, uSide, sp.z) + localPos.x;
    worldPos = vec3(
      sp.x + lateral * sp.z + forwardOffset * sp.w,
      uAnchorWorld.y + localPos.y,
      uPoseZ + sp.y - lateral * sp.w + forwardOffset * sp.z
    );
  }
  return uViewProj * vec4(worldPos, 1.0);
}
`,T=`
float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

// Reference-matched failing tube burst (resting dark):
// sharp snap -> dim start -> hard blackout -> gas warm-up ramp -> 1-frame cutouts -> 1.85x surge flash -> phosphor decay -> ghost pulse -> long dark hold
float evalDarkRestBurst(float tau, float variant) {
  if (tau < 0.0) return 0.0;

  if (variant < 0.62) {
    if (tau < 0.045) return 1.0;
    if (tau < 0.16) return 0.22 + ((tau - 0.045) / 0.115) * 0.14;
    if (tau < 0.24) return 0.0;
    if (tau < 0.64) return 0.36 + ((tau - 0.24) / 0.40) * 0.56;
    if (tau < 0.69) return 0.0;
    if (tau < 0.74) return 1.0;
    if (tau < 0.79) return 0.0;
    if (tau < 0.85) return 1.85;
    if (tau < 0.93) {
      float k = (tau - 0.85) / 0.08;
      return 0.42 * (1.0 - k) * (1.0 - k);
    }
    if (tau < 1.05) return 1.0;
    if (tau < 1.15) {
      float k = (tau - 1.05) / 0.10;
      return 0.32 * (1.0 - k);
    }
    if (tau < 1.20) return 0.30;
    if (tau < 1.42) return 0.0;
    if (tau < 1.47) return 1.0;
    if (tau < 1.56) {
      float k = (tau - 1.47) / 0.09;
      return 0.34 * (1.0 - k);
    }
    return 0.0;
  }

  if (tau < 0.045) return 0.96;
  if (tau < 0.10) return 0.28 * (1.0 - (tau - 0.045) / 0.055);
  if (tau < 0.20) return 0.0;
  if (tau < 0.46) return 0.24 + ((tau - 0.20) / 0.26) * 0.54;
  if (tau < 0.51) return 0.0;
  if (tau < 0.57) return 1.72;
  if (tau < 0.66) return 0.38 * (1.0 - (tau - 0.57) / 0.09);
  if (tau < 0.76) return 0.0;
  if (tau < 0.81) return 0.34;
  return 0.0;
}

// Reference-matched failing tube burst (resting lit):
// steady lit -> sudden hard cutouts -> ghost dip -> blackout -> gas warm-up ramp -> 1-frame blackout -> 1.80x re-strike surge -> steady lit
float evalLitRestBurst(float tau, float variant) {
  if (tau < 0.0) return 1.0;

  if (variant < 0.60) {
    if (tau < 0.055) return 0.0;
    if (tau < 0.105) return 1.0;
    if (tau < 0.165) return 0.0;
    if (tau < 0.225) return 0.30;
    if (tau < 0.48) return 0.0;
    if (tau < 0.82) return 0.26 + ((tau - 0.48) / 0.34) * 0.64;
    if (tau < 0.875) return 0.0;
    if (tau < 0.935) return 1.80;
    if (tau < 1.05) return 1.28 - ((tau - 0.935) / 0.115) * 0.28;
    return 1.0;
  }

  if (tau < 0.05) return 0.0;
  if (tau < 0.10) return 0.34;
  if (tau < 0.18) return 0.0;
  if (tau < 0.24) return 1.75;
  if (tau < 0.32) return 0.40 + ((tau - 0.24) / 0.08) * 0.60;
  return 1.0;
}

float evalBrokenBlink(float t, float seed, float speed) {
  float cycleLen = (3.3 + 1.9 * hash11(seed * 43.1 + 1.7)) / clamp(speed, 0.8, 1.25);
  float u = t / cycleLen + seed * 17.3;
  float cell = floor(u);
  float f = fract(u);
  float cMod = mod(cell, 4096.0);

  bool restDark = hash11(seed * 137.3 + 4.1) < 0.56;
  float rAct = hash11(cMod * 17.31 + seed * 89.7);
  float rStart = hash11(cMod * 41.37 + seed * 53.3);
  float rVar = hash11(cMod * 27.19 + seed * 17.9);
  float stretch = 0.84 + 0.32 * hash11(cMod * 61.13 + seed * 29.3);

  if (rAct < 0.22) {
    return restDark ? 0.0 : 1.0;
  }

  float burstStartSec = (0.06 + rStart * 0.30) * cycleLen;
  float tau = (f * cycleLen - burstStartSec) / stretch;
  return restDark ? evalDarkRestBurst(tau, rVar) : evalLitRestBurst(tau, rVar);
}

float evalSegmentFaultMask(float pos01, float center01, float span) {
  float d = abs(fract(pos01 - center01 + 0.5) - 0.5);
  return 1.0 - smoothstep(span * 0.5 - 0.025, span * 0.5 + 0.025, d);
}

float evalBandFaultMask(float uvY, float center01, float halfWidth) {
  float d = abs(uvY - center01);
  return 1.0 - smoothstep(halfWidth - 0.025, halfWidth + 0.025, d);
}

/**
 * Element-level staggered neon / light-bulb ignition & shutdown envelope.
 * Each individual bulb, tube segment, lantern, or typography cell gets its own unique delay
 * plus one of 4 distinct physical ignition/shutdown behaviors (cold-cathode double-sputter,
 * fluorescent ballast stutter, thermal filament/gas ionization ramp, or crisp relay snap).
 */
float evalElementSwitchPower(
  float elemId,
  float signBaseDelay,
  float signSeed,
  float elapsed,
  float targetIsDark
) {
  if (elapsed < 0.0) {
    return targetIsDark > 0.5 ? 1.0 : 0.0;
  }
  float hDelay = hash11(elemId * 37.17 + signSeed * 193.7 + 11.3);
  float personality = hash11(elemId * 83.41 + signSeed * 67.9 + 3.1);
  float stretch = 0.80 + 0.45 * hash11(elemId * 53.29 + signSeed * 41.3 + 7.7);
  float delay = clamp(signBaseDelay * 0.52 + hDelay * 1.02, 0.02, 1.56);
  float tau = (elapsed - delay) / stretch;

  if (targetIsDark > 0.5) {
    if (tau < 0.0) return 0.0;
    if (personality < 0.28) {
      // Cold-cathode double-sputter & 1.48x arc strike surge (like a vintage tube catching)
      if (tau < 0.042) return 0.92 * (tau / 0.042);
      if (tau < 0.095) return 0.08;
      if (tau < 0.145) return 0.68;
      if (tau < 0.205) return 0.12;
      if (tau < 0.265) return 1.48;
      if (tau < 0.37) return 1.48 - 0.48 * ((tau - 0.265) / 0.105);
      return 1.0;
    }
    if (personality < 0.54) {
      // Rapid 3-pulse fluorescent ballast starter stutter
      if (tau < 0.04) return 0.78;
      if (tau < 0.085) return 0.10;
      if (tau < 0.13) return 1.12;
      if (tau < 0.18) return 0.15;
      if (tau < 0.23) return 0.88;
      if (tau < 0.27) return 0.22;
      if (tau < 0.33) return 1.38;
      if (tau < 0.43) return 1.38 - 0.38 * ((tau - 0.33) / 0.10);
      return 1.0;
    }
    if (personality < 0.78) {
      // Warm tungsten filament / slow gas ionization glow-up with brief hesitation
      if (tau < 0.12) return 0.26 * (tau / 0.12);
      if (tau < 0.17) return 0.16;
      if (tau < 0.35) return 0.16 + 0.96 * ((tau - 0.17) / 0.18);
      if (tau < 0.46) return 1.12 - 0.12 * ((tau - 0.35) / 0.11);
      return 1.0;
    }
    // Crisp high-voltage relay click-on with brief bright overshoot
    if (tau < 0.03) return 1.34 * (tau / 0.03);
    if (tau < 0.15) return 1.34 - 0.34 * ((tau - 0.03) / 0.12);
    return 1.0;
  }

  // Dark -> Bright element-level shutdown personalities
  if (tau < 0.0) return 1.0;
  if (personality < 0.28) {
    // Capacitor buzz-sputter death
    if (tau < 0.05) return 0.26;
    if (tau < 0.10) return 0.90;
    if (tau < 0.16) return 0.14;
    if (tau < 0.21) return 0.56;
    if (tau < 0.32) return 0.56 * (1.0 - (tau - 0.21) / 0.11);
    return 0.0;
  }
  if (personality < 0.54) {
    // Rapid relay contact chatter shutdown
    if (tau < 0.04) return 0.16;
    if (tau < 0.085) return 0.68;
    if (tau < 0.13) return 0.08;
    if (tau < 0.175) return 0.34;
    if (tau < 0.24) return 0.34 * (1.0 - (tau - 0.175) / 0.065);
    return 0.0;
  }
  if (personality < 0.78) {
    // Warm thermal filament / phosphor afterglow decay
    if (tau < 0.42) {
      float k = 1.0 - tau / 0.42;
      return k * k;
    }
    return 0.0;
  }
  // Crisp breaker snap-off
  if (tau < 0.045) return 1.0 - tau / 0.045;
  return 0.0;
}

/**
 * Sign-local digital glitch displacement, RGB split, and cyan/magenta artifact mask.
 * Strictly operates in the sign's local UV space so buildings and sky remain untouched.
 */
void evalSignGlitch(
  vec2 uv,
  vec4 glitchParams,
  out vec2 outUvR,
  out vec2 outUvG,
  out vec2 outUvB,
  out vec3 outGlitchTint,
  out float outGlitchMix,
  out float outDim
) {
  float g = clamp(glitchParams.x, 0.0, 1.0);
  float t = glitchParams.y;
  float seed = glitchParams.z;
  float subtle = glitchParams.w;

  outUvR = uv;
  outUvG = uv;
  outUvB = uv;
  outGlitchTint = vec3(0.0);
  outGlitchMix = 0.0;
  outDim = 1.0;

  if (g <= 0.001) {
    return;
  }

  float stepT = floor(t * 24.0);
  float bandY = floor(uv.y * (subtle > 0.5 ? 20.0 : 16.0));
  float bandRnd = hash11(bandY * 19.31 + stepT * 13.73 + seed * 97.1);
  float fineBandY = floor(uv.y * 54.0);
  float fineRnd = hash11(fineBandY * 31.17 + stepT * 29.41 + seed * 53.7);

  float intensity = subtle > 0.5 ? 0.68 : 1.0;
  float tearActive = smoothstep(0.56 - g * 0.24, 0.86, bandRnd);
  float dir = hash11(bandY * 41.7 + stepT * 7.3 + seed * 113.9) * 2.0 - 1.0;
  float shiftX = dir * 0.085 * g * tearActive * intensity;
  shiftX += (fineRnd * 2.0 - 1.0) * 0.020 * g * step(0.76, fineRnd) * intensity;

  vec2 torn = vec2(clamp(uv.x + shiftX, 0.002, 0.998), uv.y);
  float chroma = (0.014 + 0.026 * tearActive) * g * intensity;

  outUvR = vec2(clamp(torn.x - chroma, 0.002, 0.998), torn.y);
  outUvG = torn;
  outUvB = vec2(clamp(torn.x + chroma, 0.002, 0.998), torn.y);

  // Quantized digital block corruption & cyan/magenta scanline streaks on the sign face
  vec2 blockCell = floor(uv * vec2(8.0, 14.0));
  float blockRnd = hash11(blockCell.x * 23.7 + blockCell.y * 67.3 + stepT * 11.9 + seed * 141.3);
  if (blockRnd > 1.0 - g * (subtle > 0.5 ? 0.18 : 0.28)) {
    outGlitchTint = blockRnd > 0.91
      ? vec3(0.18, 0.96, 1.0)
      : (blockRnd > 0.84 ? vec3(1.0, 0.26, 0.80) : vec3(0.06, 0.10, 0.18));
    outGlitchMix = (subtle > 0.5 ? 0.44 : 0.64) * g;
  }

  float scan = 0.5 + 0.5 * sin(uv.y * 150.0 + t * 34.0 + seed * 19.0);
  outDim = 1.0 - (0.16 * g * scan + 0.22 * g * step(0.92, fineRnd)) * intensity;
}
`,M=`${d}${T}
float evalCascadeLevel(float pos01, float t, float phase0, float speed) {
  float cyc = fract(t * (speed * 0.24) + phase0 * 0.15915);
  float sweepHead = smoothstep(0.0, 0.54, cyc);
  float litUp = 1.0 - smoothstep(sweepHead - 0.16, sweepHead + 0.04, pos01);
  float holdMask = 1.0 - smoothstep(0.76, 0.94, cyc);
  float level = litUp * holdMask;
  float dCrest = (pos01 - sweepHead) * 6.5;
  float crest = exp(-(dCrest * dCrest)) * (1.0 - smoothstep(0.50, 0.62, cyc));
  return clamp(mix(0.36, 1.32, level) + crest * 0.28, 0.32, 1.48);
}

float evalVintageBuzz(float t, float phase0, float speed) {
  float cyc = fract(t * (speed * 0.22) + phase0 * 0.15915);
  float d1 = (cyc - 0.72) * 18.0;
  float d2 = (cyc - 0.81) * 15.0;
  float dip1 = exp(-(d1 * d1));
  float dip2 = exp(-(d2 * d2));
  float dip = clamp(dip1 * 0.62 + dip2 * 0.45, 0.0, 0.68);
  return mix(1.08, 0.38, dip);
}
`,w=`#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;
out vec2 vUv;

void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,N=`#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aUv;
layout(location = 2) in float aPart;

uniform mat4 uViewProj;
uniform float uPoseZ;
uniform vec4 uStageParams;
uniform vec4 uAnchor;
uniform vec4 uHoloTime;

out vec2 vUv;
out float vPart;
out float vRelZ;
out vec3 vLocalPos;
${y}
vec3 rotateY3D(vec3 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
}

void main() {
  float t = uHoloTime.x;
  float phase = uHoloTime.y;
  float animOn = uHoloTime.z;
  vec3 p = aPos;

  if (animOn > 0.5) {
    if (aPart > 3.5) {
      // Part 4.0: 24 spiraling 3D energy shards rising continuously around the hologram
      float lift = mod(p.y + 1.65 + t * 0.58 + aUv.x * 1.4, 3.10) - 1.65;
      p.y = lift;
      p = rotateY3D(p, t * 0.95 + phase);
    } else if (aPart > 1.75) {
      // Part 2.0 & 3.0: curved 3D anime projection + depth-offset ghost echo turning & floating in 3D!
      float rot = sin(t * 0.62 + phase) * 0.42;
      p = rotateY3D(p, rot);
      p.y += sin(t * 1.9 + phase) * 0.15;
    } else if (aPart > 1.25) {
      // Part 1.5: tilted 3D orbiting telemetry rings counter-rotating around the character
      p = rotateY3D(p, -t * 0.78 + phase * 1.3);
      p.y += sin(t * 1.35 + phase) * 0.06;
    } else if (aPart > 0.5) {
      // Part 1.0: horizontal emitter base rings spinning clockwise
      p = rotateY3D(p, t * 0.88 + phase);
    }
  }

  p *= uAnchor.w;
  float anchorRelZ = uAnchor.z - uPoseZ;
  vec4 sp = evalRoadSpine(anchorRelZ, 1.0);
  float lateral = uAnchor.x + p.x;
  float forwardOffset = -p.z;
  vec3 worldPos = vec3(
    sp.x + lateral * sp.z + forwardOffset * sp.w,
    uAnchor.y + p.y,
    uPoseZ + sp.y - lateral * sp.w + forwardOffset * sp.z
  );

  vUv = aUv;
  vPart = aPart;
  vRelZ = anchorRelZ + forwardOffset;
  vLocalPos = aPos;
  gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`,Z=`#version 300 es
precision highp float;

uniform sampler2D uHoloTex;
uniform vec3 uPrimaryCol;
uniform vec3 uSecondaryCol;
uniform vec2 uFogRange;
uniform float uFade;
uniform vec4 uHoloTime;

in vec2 vUv;
in float vPart;
in float vRelZ;
in vec3 vLocalPos;

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outEmissive;
${d}${T}
void main() {
  float t = uHoloTime.x;
  float phase = uHoloTime.y;
  float animOn = uHoloTime.z;
  float isBright = uHoloTime.w;
  float fogVis = safePow(1.0 - smoothstep(uFogRange.x, uFogRange.y, vRelZ), 1.35);
  float vis = fogVis * uFade;
  if (vis < 0.004) {
    discard;
  }

  vec3 col = vec3(0.0);
  float alpha = 0.0;
  float emGain = 0.0;

  if (vPart < 0.5) {
    // Part 0.0: Volumetric 3D projection light cone shining upward from emitter base
    float heightFade = safePow(1.0 - clamp(vUv.y, 0.0, 1.0), 1.45) * smoothstep(0.0, 0.07, vUv.y);
    float beamAngle = vUv.x * 62.831853;
    float rays = 0.52 + 0.48 * sin(beamAngle - (animOn > 0.5 ? t * 2.1 : 0.0) + phase);
    float fineRays = 0.72 + 0.28 * sin(beamAngle * 2.0 + (animOn > 0.5 ? t * 3.4 : 0.0));
    float scanPulse = animOn > 0.5 ? (0.85 + 0.15 * sin(vUv.y * 26.0 - t * 6.5 + phase)) : 1.0;
    col = mix(uPrimaryCol, uSecondaryCol, vUv.y * 0.75);
    alpha = heightFade * rays * fineRays * scanPulse * (isBright > 0.5 ? 0.22 : 0.24) * vis;
    emGain = 0.55;
  } else if (vPart < 1.75) {
    // Part 1.0 & 1.5: Glowing 3D rotating emitter & orbiting telemetry rings
    bool isOrbitRing = vPart > 1.25;
    float radial = 1.0 - abs(vUv.y * 2.0 - 1.0);
    float ringCore = smoothstep(0.0, 0.42, radial);
    float segFreq = isOrbitRing ? 113.097 : 75.398;
    float segShift = animOn > 0.5 ? t * (isOrbitRing ? -2.4 : 2.8) : 0.0;
    float dashWave = 0.5 + 0.5 * sin(vUv.x * segFreq + segShift + phase);
    float dashes = mix(0.28, 1.0, smoothstep(0.24, 0.65, dashWave));
    float eqPulse = animOn > 0.5 ? (0.82 + 0.18 * sin(vUv.x * 18.8495 + t * 5.2 + phase)) : 1.0;
    col = mix(uPrimaryCol, uSecondaryCol, isOrbitRing ? (0.35 + 0.55 * dashWave) : 0.18);
    col = mix(col, vec3(1.0), ringCore * 0.28);
    alpha = ringCore * dashes * eqPulse * (isOrbitRing ? 0.72 : 0.86) * vis;
    emGain = isOrbitRing ? 0.78 : 0.92;
  } else if (vPart > 3.5) {
    // Part 4.0: 24 spiraling floating 3D holographic light shards
    float spark = 1.0 - abs(vUv.y * 2.0 - 1.0);
    float pulse = animOn > 0.5 ? (0.55 + 0.45 * sin(t * 4.5 + vUv.x * 37.699 + phase)) : 0.85;
    col = mix(uPrimaryCol, uSecondaryCol, fract(vUv.x * 5.0));
    col = mix(col, vec3(1.0), 0.35);
    alpha = smoothstep(0.05, 0.7, spark) * pulse * 0.82 * vis;
    emGain = 0.85;
  } else {
    // Part 2.0 (primary curved 3D anime hologram) & Part 3.0 (depth-offset volumetric ghost echo)
    bool isGhost = vPart > 2.5;
    vec2 uv = vUv;
    float chroma = 0.0032;
    float sliceMask = 0.0;
    float scanLine = 1.0;
    float beamCrest = 0.0;

    if (animOn > 0.5) {
      // Periodic WCAG-safe horizontal hologram sync-glitch slice
      float gCycle = fract(t * 0.36 + phase * 0.19);
      float gWin = smoothstep(0.0, 0.015, gCycle) * (1.0 - smoothstep(0.05, 0.085, gCycle));
      float band = floor(uv.y * 22.0 + floor(t * 11.0) * 0.37);
      float bandRnd = hash11(band * 19.7 + floor(t * 6.0) * 29.3 + phase);
      sliceMask = step(0.77, bandRnd) * gWin;
      float sliceShift = (hash11(band * 43.1 + phase) - 0.5) * 0.048 * sliceMask;
      uv.x = clamp(uv.x + sliceShift, 0.002, 0.998);
      chroma = 0.0036 + 0.007 * sliceMask;

      scanLine = 0.87 + 0.13 * sin(uv.y * 135.0 - t * 18.0 + phase);
      float beamPos = 1.0 - fract(t * 0.38 + phase * 0.23);
      float dBeam = (uv.y - beamPos) * 10.5;
      beamCrest = exp(-(dBeam * dBeam));
    }

    vec2 uvR = clamp(uv + vec2(chroma, 0.0), vec2(0.002), vec2(0.998));
    vec2 uvB = clamp(uv - vec2(chroma, 0.0), vec2(0.002), vec2(0.998));
    vec3 texCol = vec3(
      texture(uHoloTex, uvR).r,
      texture(uHoloTex, uv).g,
      texture(uHoloTex, uvB).b
    );

    // Pure-black-void luminance cutout -> 100% frameless floating anime hologram in open 3D air!
    float peak = max(texCol.r, max(texCol.g, texCol.b));
    float lumaAlpha = smoothstep(0.055, 0.26, peak);
    float edgeFeather =
      smoothstep(0.0, 0.08, vUv.x) *
      smoothstep(1.0, 0.92, vUv.x) *
      smoothstep(0.0, 0.06, vUv.y) *
      smoothstep(1.0, 0.90, vUv.y);

    if (isGhost) {
      vec3 ghostTint = mix(uPrimaryCol, uSecondaryCol, 0.5);
      col = mix(texCol, ghostTint * peak * 1.1, 0.65) * scanLine;
      alpha = lumaAlpha * edgeFeather * (isBright > 0.5 ? 0.20 : 0.26) * vis;
      emGain = 0.26;
    } else {
      vec3 beamTint = mix(uPrimaryCol, uSecondaryCol, 0.45);
      col = clamp(texCol * (isBright > 0.5 ? 1.0 : 0.90) * scanLine + beamTint * (beamCrest * 0.18 + sliceMask * 0.12) * lumaAlpha, 0.0, 1.0);
      if (isBright > 0.5) {
        // Richer holographic tint so floating projection reads vividly against bright sky
        col = clamp(mix(col, col * mix(vec3(1.0), uPrimaryCol + vec3(0.35), 0.35), 0.5), 0.0, 1.0);
      }
      alpha = lumaAlpha * edgeFeather * (isBright > 0.5 ? 0.88 : 0.88) * vis;
      emGain = 0.28;
    }
  }

  if (alpha < 0.004) {
    discard;
  }

  outColor = vec4(col, alpha);
  outEmissive = isBright > 0.5 ? vec4(0.0, 0.0, 0.0, 0.0) : vec4(col * emGain, alpha);
}
`,H=`#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec2 aAnim;

uniform mat4 uViewProj;
uniform float uPoseZ;
uniform vec4 uStageParams;
uniform vec4 uAnchor;     // (x, y, z, scale)
uniform vec4 uCatParams;  // (curveSide, yawRad, flipX, isBalloon)
uniform vec4 uCatTime;    // (timeSec, phase, animOn, fade)
uniform vec4 uFlee;       // (fleeElapsed, fleeSideDir, fleeSpeed, fleeForward)

out vec3 vNormal;
out vec3 vColor;
out float vRelZ;
out vec3 vWorldPos;
out float vIsBalloon;
out float vFade;
${y}

vec3 rotY(vec3 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
}

void main() {
  float t = uCatTime.x;
  float phase = uCatTime.y;
  float animOn = uCatTime.z;
  float baseFade = uCatTime.w;

  float side = uCatParams.x;
  float yaw = uCatParams.y;
  float flipX = uCatParams.z;
  float isBalloon = uCatParams.w;
  float scale = uAnchor.w;
  float part = aAnim.y;

  vec3 p = aPos;
  vec3 n = aNormal;
  if (flipX > 0.5) {
    p.x = -p.x;
    n.x = -n.x;
  }

  float fleeT = uFlee.x;
  float fleeFade = 1.0;
  vec3 fleeOffset = vec3(0.0);

  if (isBalloon > 0.5) {
    // Glossy 3D Neko Balloon idle floating + fluttering ribbon string
    if (animOn > 0.5) {
      if (part > 4.5) {
        // Ribbon string gentle wind S-wave anchored near y = -0.63
        float below = max(0.0, -0.62 - p.y);
        p.x += sin(t * 2.8 + phase + below * 3.1) * 0.14 * below;
        p.z += cos(t * 2.2 + phase + below * 2.4) * 0.08 * below;
      }
      yaw += sin(t * 0.65 + phase) * 0.26;
      fleeOffset.y += sin(t * 1.25 + phase) * 0.22;
      fleeOffset.x += sin(t * 0.72 + phase * 1.3) * 0.14;
    }

    if (fleeT > 0.0) {
      if (animOn > 0.5) {
        // Balloon untethers and floats swiftly up into the darkening night sky!
        float lift = fleeT * (4.2 + uFlee.z * 0.9) + fleeT * fleeT * 2.1;
        fleeOffset.y += lift;
        fleeOffset.x += uFlee.y * fleeT * 1.4 + sin(fleeT * 3.2 + phase) * 0.45;
        fleeOffset.z += uFlee.w * fleeT * 1.2;
        yaw += fleeT * uFlee.y * 1.4;
      }
      fleeFade = 1.0 - smoothstep(1.9, 3.0, fleeT);
    }
  } else {
    // True 3D Sculpted Cat idle animations (breathing, tail sway, dangling kick, maneki wave)
    if (animOn > 0.5) {
      float breath = sin(t * 2.2 + phase);
      if (part < 0.5) {
        p.y *= (1.0 + 0.022 * breath);
      } else if (part < 1.5) {
        // Head curious slight tilt & breathing lift
        float tilt = sin(t * 1.35 + phase * 1.7) * 0.06;
        p.y += 0.015 * breath;
        p.x += tilt * max(0.0, p.y - 0.1) * 0.35;
      } else if (part < 2.5) {
        // Tail rhythmic gentle wag (or rapid startled swish when fleeing)
        float wagFreq = fleeT > 0.0 ? 15.0 : 2.6;
        float wagAmp = fleeT > 0.0 ? 0.22 : 0.11;
        p.x += sin(t * wagFreq + phase + p.y * 2.0) * wagAmp;
        if (fleeT > 0.0) {
          p.y += 0.16 * smoothstep(0.0, 0.25, fleeT);
        }
      } else if (part < 3.5) {
        // Legs: relaxed dangling kick on hanging cats, energetic gallop cycle when fleeing!
        if (fleeT > 0.0) {
          float runKick = sin(fleeT * 22.0 + phase + (p.x > 0.0 ? 3.14159 : 0.0));
          p.z += runKick * 0.18;
          p.y += max(0.0, runKick) * 0.10;
        } else if (p.y < -0.5) {
          float kick = sin(t * 2.4 + phase + (p.x > 0.0 ? 2.4 : 0.0)) * 0.065;
          p.z += kick;
          p.x += kick * 0.35;
        }
      } else if (part < 4.5) {
        // Maneki-neko lucky beckoning paw wave!
        float waveFreq = fleeT > 0.0 ? 18.0 : 3.4;
        float wave = sin(t * waveFreq + phase);
        float pivotY = 0.54;
        float dy = p.y - pivotY;
        float dz = p.z + 0.14;
        float a = wave * 0.34;
        float ca = cos(a);
        float sa = sin(a);
        p.y = pivotY + dy * ca - dz * sa;
        p.z = -0.14 + dy * sa + dz * ca;
      }
    }

    if (fleeT > 0.0) {
      if (animOn > 0.5) {
        // Phase 1 (0..0.28s): cute startled vertical hop!
        float hopU = clamp(fleeT / 0.28, 0.0, 1.0);
        float startleHop = sin(hopU * 3.14159265) * 0.62;

        // Phase 2 (0.22..3.0s): pivot toward escape direction & scamper away rapidly!
        float runT = max(0.0, fleeT - 0.22);
        float runRate = 4.6 + uFlee.z * 2.2;
        float targetYaw = uFlee.y > 0.0 ? -1.45 : 1.45;
        yaw = mix(yaw, targetYaw, smoothstep(0.14, 0.38, fleeT));

        // Rapid cartoon gallop bounce while darting off the signs toward building alleys & down-street
        float gallopBounce = runT > 0.0 ? abs(sin(runT * 13.0 + phase)) * 0.36 : 0.0;
        // Slight downward leap off high sign ledges as they scramble away
        float leapDrop = -min(1.8, runT * 0.72);
        fleeOffset.x += uFlee.y * runT * runRate;
        fleeOffset.y += startleHop + gallopBounce + leapDrop;
        fleeOffset.z += uFlee.w * runT * (runRate * 0.65);

        // Cute tiny forward lean while sprinting
        float sprintPitch = smoothstep(0.22, 0.45, fleeT) * 0.22;
        float cp = cos(sprintPitch);
        float sp = sin(sprintPitch);
        p = vec3(p.x, p.y * cp - p.z * sp, p.y * sp + p.z * cp);
      }
      fleeFade = 1.0 - smoothstep(2.15, 2.95, fleeT);
      scale *= mix(1.0, 0.55, smoothstep(2.25, 3.0, fleeT));
    }
  }

  vec3 localP = rotY(p * scale, yaw);
  vec3 localN = rotY(n, yaw);

  float anchorZ = uAnchor.z + fleeOffset.z;
  float anchorRelZ = anchorZ - uPoseZ;
  float spineSide = isBalloon > 0.5 ? 0.0 : side;
  vec4 sp = evalRoadSpine(anchorRelZ, spineSide);

  float curveX = isBalloon > 0.5 ? 0.0 : stageCurveOffsetX(anchorRelZ, side, sp.z);
  float lateral = uAnchor.x + fleeOffset.x + localP.x + curveX;
  float forwardOffset = localP.z;

  vec3 worldPos = vec3(
    sp.x + lateral * sp.z + forwardOffset * sp.w,
    uAnchor.y + fleeOffset.y + localP.y,
    uPoseZ + sp.y - lateral * sp.w + forwardOffset * sp.z
  );

  vec3 worldN = vec3(
    localN.x * sp.z + localN.z * sp.w,
    localN.y,
    -localN.x * sp.w + localN.z * sp.z
  );

  vNormal = safeNormalize(worldN, vec3(0.0, 1.0, 0.0));
  vColor = aColor;
  vRelZ = anchorRelZ + forwardOffset;
  vWorldPos = worldPos;
  vIsBalloon = isBalloon;
  vFade = baseFade * fleeFade;
  gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`,O=`#version 300 es
precision highp float;

uniform vec3 uSkyColor;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform vec4 uStyle; // (animeMode, isBright, 0, 0)

in vec3 vNormal;
in vec3 vColor;
in float vRelZ;
in vec3 vWorldPos;
in float vIsBalloon;
in float vFade;

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outEmissive;
${d}

void main() {
  if (vFade < 0.02) {
    discard;
  }
  float fogVis = safePow(1.0 - smoothstep(uFogRange.x, uFogRange.y, vRelZ), 1.25);
  if (fogVis < 0.005) {
    discard;
  }

  vec3 N = safeNormalize(vNormal, vec3(0.0, 1.0, 0.0));
  vec3 V = safeNormalize(uCamPos - vWorldPos, vec3(0.0, 0.0, -1.0));
  vec3 L = safeNormalize(vec3(0.38, 0.84, -0.42), vec3(0.0, 1.0, 0.0));

  float ndotl = dot(N, L);
  float hemi = N.y * 0.5 + 0.5;
  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = safePow(1.0 - ndotv, 2.6);

  vec3 H = safeNormalize(L + V, N);
  float specPow = vIsBalloon > 0.5 ? 28.0 : 14.0;
  float specAmt = vIsBalloon > 0.5 ? 0.58 : 0.14;
  float spec = safePow(clamp(dot(N, H), 0.0, 1.0), specPow) * specAmt;

  float diff;
  if (uStyle.x > 0.5) {
    // Crisp Japanese Anime 2-tone cel shading + dark ink contour rim!
    diff = mix(0.68, 1.06, smoothstep(-0.08, 0.18, ndotl));
  } else {
    // Warm sunlit storybook half-Lambert shading
    float wrap = clamp((ndotl + 0.45) / 1.45, 0.0, 1.0);
    diff = mix(0.62, 1.06, wrap);
  }

  vec3 skyTint = mix(vec3(0.95, 0.88, 0.84), vec3(1.0, 0.99, 0.96), hemi);
  vec3 lit = vColor * diff * skyTint + vec3(1.0, 0.98, 0.93) * spec;

  if (vIsBalloon > 0.5) {
    // Glossy festive sunlit rim sheen on floating neko balloons
    lit += mix(vColor, vec3(1.0), 0.55) * fresnel * 0.28;
  } else {
    // Soft warm daylight fur rim (or subtle ink rim in Anime mode)
    if (uStyle.x > 0.5) {
      float inkRim = smoothstep(0.62, 0.86, 1.0 - ndotv);
      lit = mix(lit, lit * 0.32, inkRim * 0.72);
    } else {
      lit += vec3(1.0, 0.96, 0.90) * fresnel * 0.14;
    }
  }

  // Slight dark-mode moonlight dimming only while cats are scampering away into Dark Mode
  if (uStyle.y < 0.5) {
    lit *= vec3(0.76, 0.80, 0.94);
  }

  vec3 col = mix(uSkyColor, clamp(lit, 0.0, 1.0), fogVis);
  outColor = vec4(col, vFade);
  outEmissive = vec4(0.0, 0.0, 0.0, 0.0);
}
`,W=`#version 300 es
precision highp float;

layout(location = 0) in vec3 aVert;

uniform mat4 uViewProj;
uniform float uPoseZ;
uniform vec4 uStageParams;
uniform vec4 uAnchor;       // (x, y, z, scale)
uniform vec4 uPaperParams;  // (curveSide, yawRad, flipX, animKind)
uniform vec4 uPivot;        // (pivotU, pivotV, walkSpan, fade)
uniform vec4 uPaperTime;    // (timeSec, phase, animOn, isRunSprite)
uniform vec4 uFlee;         // (fleeElapsed, fleeSideDir, fleeSpeed, fleeForward)

out vec2 vUv;
out float vLayer;
out float vRelZ;
out float vFade;
out float vFacing;
${y}

vec3 rotY(vec3 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
}

void main() {
  float u = aVert.x;
  float v = aVert.y;
  float layer = aVert.z;

  float t = uPaperTime.x;
  float phase = uPaperTime.y;
  float animOn = uPaperTime.z;
  float isRunSprite = uPaperTime.w;

  float side = uPaperParams.x;
  float yaw = uPaperParams.y;
  float flipX = uPaperParams.z;
  float animKind = uPaperParams.w; // 0 top, 1 nap, 2 melt, 3 maneki, 4 walk, 5 hang, 6 side-sign/building-peek

  float pivotU = uPivot.x;
  float pivotV = uPivot.y;
  float walkSpan = uPivot.z;
  float baseFade = uPivot.w;
  float scale = uAnchor.w;

  // Running sprite textures are centered cleanly around (0.5, 0.55)
  if (isRunSprite > 0.5) {
    pivotU = 0.5;
    pivotV = 0.55;
  }

  float lx = (u - pivotU) * scale;
  float ly = (pivotV - v) * scale;
  // Symmetric 2.5D double-sided cardstock: layer 0 back face (+0.024), layer 1 cream paper core (0.0), layer 2 front face (-0.024)
  float lz = (1.0 - layer) * 0.024;

  if (flipX > 0.5) {
    lx = -lx;
  }

  float fleeT = uFlee.x;
  float fleeFade = 1.0;
  vec3 offset = vec3(0.0);

  if (fleeT <= 0.0) {
    // =========================================================================
    // IDLE PAPER MARIO 2.5D ANIMATIONS (anchored cleanly at exact sign/wall pivot!)
    // =========================================================================
    if (animOn > 0.5) {
      if (animKind < 0.5) {
        // 0: Seated / box / bag / taiyaki — lively Paper Mario squash & stretch breathing
        float br = sin(t * 2.2 + phase);
        ly *= (1.0 + 0.028 * br);
        lx *= (1.0 - 0.016 * br);
      } else if (animKind < 1.5) {
        // 1: Cozy napping loaf — slow deep sleep-breathing swell
        float br = sin(t * 1.35 + phase);
        ly *= (1.0 + 0.042 * br);
        lx *= (1.0 - 0.014 * br);
      } else if (animKind < 2.5) {
        // 2: Liquid cat melting over sign top — gentle lazy breathing ripple
        float br = sin(t * 1.5 + phase);
        ly *= (1.0 + 0.030 * br);
      } else if (animKind < 3.5) {
        // 3: Maneki-neko — cheerful Paper Mario beckoning rock & bounce
        float rock = sin(t * 3.1 + phase);
        float a = rock * 0.075;
        float ca = cos(a);
        float sa = sin(a);
        vec2 rp = vec2(lx * ca - ly * sa, lx * sa + ly * ca);
        lx = rp.x;
        ly = rp.y * (1.0 + 0.022 * abs(rock));
      } else if (animKind < 4.5) {
        // 4: Walking / balancing cat pacing back and forth along wide sign top with Paper Mario flip!
        float walkCycle = t * 0.62 + phase;
        float pos = sin(walkCycle);
        float vel = cos(walkCycle);
        offset.x += pos * walkSpan;
        offset.y += abs(sin(t * 5.2 + phase)) * 0.065;
        // Crisp Paper Mario paper-flip turn right at each end of the sign!
        float flipSpin = smoothstep(-0.18, 0.18, vel) * 3.14159265;
        yaw += flipSpin;
        float stepTilt = sin(t * 5.2 + phase) * 0.045;
        float ca = cos(stepTilt);
        float sa = sin(stepTilt);
        vec2 rp = vec2(lx * ca - ly * sa, lx * sa + ly * ca);
        lx = rp.x;
        ly = rp.y;
      } else if (animKind < 5.5) {
        // 5: Hanging / dangling off sign front top lip — playful pendulum swing from hooked front paws!
        float swing = sin(t * 2.0 + phase) * 0.075;
        float ca = cos(swing);
        float sa = sin(swing);
        vec2 rp = vec2(lx * ca - ly * sa, lx * sa + ly * ca);
        lx = rp.x;
        ly = rp.y;
      } else {
        // 6: Side-clinging / peeking from vertical signs & building corners — shy playful peek-out lean!
        float peek = sin(t * 1.65 + phase);
        float lean = peek * 0.065;
        float ca = cos(lean);
        float sa = sin(lean);
        vec2 rp = vec2(lx * ca - ly * sa, lx * sa + ly * ca);
        lx = rp.x;
        ly = rp.y;
        float pushDir = flipX > 0.5 ? -1.0 : 1.0;
        offset.x += pushDir * (0.022 * (peek * 0.5 + 0.5));
      }
    }
  } else {
    // =========================================================================
    // ICONIC PAPER MARIO RUN-AWAY ESCAPE ANIMATION!
    // 0.00..0.30s: Startled hop + crisp 180° Paper Mario cardstock flip!
    // 0.22..3.05s: Texture swaps edge-on to startled mid-leap running cat & scampers off!
    // =========================================================================
    if (animOn > 0.5) {
      float hopU = clamp(fleeT / 0.30, 0.0, 1.0);
      float startleHop = sin(hopU * 3.14159265) * 0.72;

      // Iconic Paper Mario cardstock spin:
      // 0.04..0.21s: turn idle standee edge-on (+PI/2)
      // 0.21s: texture swaps while razor-thin to startled mid-leap running cat!
      // 0.21..0.38s: swing seamlessly from -PI/2 into final sprintAngle (zero double-flip!)
      float sprintAngle = uFlee.y * 0.22;
      if (isRunSprite < 0.5) {
        float tIn = smoothstep(0.04, 0.21, fleeT);
        yaw = mix(yaw, 1.5707963, tIn);
      } else {
        float tOut = smoothstep(0.21, 0.38, fleeT);
        yaw = mix(-1.5707963, sprintAngle, tOut);
      }

      float runT = max(0.0, fleeT - 0.21);
      float runRate = 5.2 + uFlee.z * 2.4;
      float gallop = runT > 0.0 ? abs(sin(runT * 13.5 + phase)) : 0.0;
      float gallopBounce = gallop * 0.44;
      float leapDrop = -min(1.65, runT * 0.65);

      offset.x += uFlee.y * runT * runRate;
      offset.y += startleHop + gallopBounce + leapDrop;
      offset.z += uFlee.w * runT * (runRate * 0.55);

      // Lively Paper Mario squash-stretch & bounding pitch tilt while sprinting
      float rock = runT > 0.0 ? sin(runT * 13.5 + phase) * 0.16 : 0.0;
      float ca = cos(rock);
      float sa = sin(rock);
      vec2 rp = vec2(lx * ca - ly * sa, lx * sa + ly * ca);
      lx = rp.x * (1.0 + 0.08 * gallop);
      ly = rp.y * (1.0 - 0.06 * gallop);
    }

    fleeFade = 1.0 - smoothstep(2.25, 3.0, fleeT);
  }

  vec3 localP = rotY(vec3(lx, ly, lz), yaw);
  float anchorZ = uAnchor.z + offset.z;
  float anchorRelZ = anchorZ - uPoseZ;
  vec4 sp = evalRoadSpine(anchorRelZ, side);
  float lateral = uAnchor.x + offset.x + localP.x + stageCurveOffsetX(anchorRelZ, side, sp.z);
  float forwardOffset = localP.z;

  vec3 worldPos = vec3(
    sp.x + lateral * sp.z + forwardOffset * sp.w,
    uAnchor.y + offset.y + localP.y,
    uPoseZ + sp.y - lateral * sp.w + forwardOffset * sp.z
  );

  vUv = vec2(u, v);
  vLayer = layer;
  vRelZ = anchorRelZ + forwardOffset;
  vFade = baseFade * fleeFade;
  // Subtle cardstock shading cue as the paper turns during Paper Mario flips
  vFacing = abs(cos(yaw));
  gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`,_=`#version 300 es
precision highp float;

uniform sampler2D uSpriteTex;
uniform vec3 uSkyColor;
uniform vec2 uFogRange;
uniform vec4 uStyle; // (animeMode, isBright, 0, 0)

in vec2 vUv;
in float vLayer;
in float vRelZ;
in float vFade;
in float vFacing;

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outEmissive;
${d}

void main() {
  vec4 tex = texture(uSpriteTex, vUv);
  // Hard die-cut cardstock cutout threshold so GPU depth writes stay crisp with zero halo Z-fighting
  if (tex.a < 0.45) {
    discard;
  }
  float alpha = vFade;
  if (alpha < 0.04) {
    discard;
  }
  float fogVis = safePow(1.0 - smoothstep(uFogRange.x, uFogRange.y, vRelZ), 1.25);
  if (fogVis < 0.005) {
    discard;
  }

  vec3 col;
  if (abs(vLayer - 1.0) < 0.5) {
    // Middle physical 2.5D cardstock thickness core (warm cream paper slab visible when edge-on!)
    col = vec3(0.92, 0.88, 0.81);
  } else {
    // Double-sided hand-painted Ghibli watercolor Paper Mario standee face (both front & flipped back!)
    float paperShade = mix(0.86, 1.02, smoothstep(0.15, 0.95, vFacing));
    col = tex.rgb * paperShade;
  }

  // Slight warm moonlight tint only while cats are scampering away into Dark Mode
  if (uStyle.y < 0.5) {
    col *= vec3(0.82, 0.86, 0.98);
  }

  vec3 finalCol = mix(uSkyColor, clamp(col, 0.0, 1.0), fogVis);
  outColor = vec4(finalCol, alpha * fogVis);
  outEmissive = vec4(0.0, 0.0, 0.0, 0.0);
}
`,j=`#version 300 es
precision highp float;

uniform sampler2D uTex;
uniform vec2 uSrcTexelSize;

in vec2 vUv;
out vec4 fragColor;

vec3 safeRgb(vec3 c) {
  return vec3(
    (isnan(c.r) || isinf(c.r)) ? 0.0 : max(c.r, 0.0),
    (isnan(c.g) || isinf(c.g)) ? 0.0 : max(c.g, 0.0),
    (isnan(c.b) || isinf(c.b)) ? 0.0 : max(c.b, 0.0)
  );
}

void main() {
  vec2 d = uSrcTexelSize * 0.85;
  vec3 c0 = safeRgb(texture(uTex, vUv + vec2(-d.x, -d.y)).rgb);
  vec3 c1 = safeRgb(texture(uTex, vUv + vec2( d.x, -d.y)).rgb);
  vec3 c2 = safeRgb(texture(uTex, vUv + vec2(-d.x,  d.y)).rgb);
  vec3 c3 = safeRgb(texture(uTex, vUv + vec2( d.x,  d.y)).rgb);
  fragColor = vec4((c0 + c1 + c2 + c3) * 0.25, 1.0);
}
`,X=`#version 300 es
precision highp float;

uniform sampler2D uTex;
uniform vec2 uStep;

in vec2 vUv;
out vec4 fragColor;

void main() {
  vec3 sum = texture(uTex, vUv).rgb * 0.22702703;
  sum += (texture(uTex, vUv + uStep * 1.0).rgb + texture(uTex, vUv - uStep * 1.0).rgb) * 0.19459459;
  sum += (texture(uTex, vUv + uStep * 2.0).rgb + texture(uTex, vUv - uStep * 2.0).rgb) * 0.12162162;
  sum += (texture(uTex, vUv + uStep * 3.0).rgb + texture(uTex, vUv - uStep * 3.0).rgb) * 0.05405405;
  sum += (texture(uTex, vUv + uStep * 4.0).rgb + texture(uTex, vUv - uStep * 4.0).rgb) * 0.01621622;
  fragColor = vec4(sum, 1.0);
}
`,q=`#version 300 es
precision highp float;

uniform sampler2D uSceneTex;
uniform sampler2D uBloomHalf;
uniform sampler2D uBloomQuarter;
uniform sampler2D uBloomEighth;
uniform float uGlowEnabled;
uniform float uDisplayStyle;
uniform float uIsBright;
uniform float uTime;
uniform vec2 uResolution;
uniform float uReducedMotion;

in vec2 vUv;
out vec4 fragColor;
${d}
vec3 safeRgb(vec3 c) {
  return vec3(
    (isnan(c.r) || isinf(c.r)) ? 0.0 : max(c.r, 0.0),
    (isnan(c.g) || isinf(c.g)) ? 0.0 : max(c.g, 0.0),
    (isnan(c.b) || isinf(c.b)) ? 0.0 : max(c.b, 0.0)
  );
}

vec3 softHighlightRolloff(vec3 x) {
  const float k = 0.78;
  const float s = 1.0 - k;
  vec3 over = max(x - vec3(k), vec3(0.0));
  return min(x, vec3(k)) + s * (over / (over + vec3(s)));
}

float luma709(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

float smoothCelBands(float x, float bands, float softness) {
  float scaled = clamp(x, 0.0, 1.0) * bands;
  float base = floor(scaled);
  float frac = fract(scaled);
  return (base + smoothstep(0.5 - softness, 0.5 + softness, frac)) / bands;
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 evalAnimeMotes(vec2 uv, float aspect, float animT, float isBright) {
  float canyonMask = 1.0 - smoothstep(0.16, 0.46, abs(uv.x - 0.5));
  float heightMask = smoothstep(0.08, 0.28, uv.y) * (1.0 - smoothstep(0.84, 0.99, uv.y));
  float env = canyonMask * heightMask;
  if (env < 0.005) {
    return vec3(0.0);
  }

  vec3 acc = vec3(0.0);
  for (int layer = 0; layer < 2; layer++) {
    float lf = float(layer);
    float scale = layer == 0 ? 7.5 : 13.0;
    vec2 drift = vec2(sin(animT * 0.22 + lf * 2.1) * 0.18, -animT * (0.045 + lf * 0.025));
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y) * scale + drift + vec2(lf * 7.3, lf * 4.1);
    vec2 cell = floor(p);
    vec2 local = fract(p);
    float rnd = hash12(cell + vec2(lf * 37.0, lf * 19.0));
    if (rnd > 0.74) {
      vec2 center = vec2(hash12(cell + 13.1), hash12(cell + 29.7)) * 0.56 + 0.22;
      center.x += sin(animT * (0.65 + fract(rnd * 13.0) * 0.5) + rnd * 6.2831) * 0.07;
      float rad = mix(0.055, 0.125, fract(rnd * 17.3));
      float d = length(local - center);
      float bokeh = 1.0 - smoothstep(rad * 0.28, rad, d);
      float shimmer = 0.65 + 0.35 * sin(animT * 1.4 + rnd * 43.1);
      vec3 moteCol = isBright > 0.5
        ? mix(vec3(1.0, 0.96, 0.82), vec3(0.95, 0.98, 1.0), fract(rnd * 23.7))
        : (fract(rnd * 31.1) < 0.45
            ? vec3(1.0, 0.68, 0.84)
            : (fract(rnd * 31.1) < 0.78 ? vec3(0.58, 0.94, 1.0) : vec3(1.0, 0.88, 0.56)));
      acc += moteCol * (bokeh * shimmer * (layer == 0 ? 0.15 : 0.10));
    }
  }
  return acc * env;
}

void main() {
  // 0 = Standard (bit-for-bit preserved original composite path)
  if (uDisplayStyle < 0.5) {
    vec3 scene = safeRgb(texture(uSceneTex, vUv).rgb);
    if (uGlowEnabled < 0.5) {
      fragColor = vec4(clamp(scene, 0.0, 1.0), 1.0);
      return;
    }

    vec3 bHalf = safeRgb(texture(uBloomHalf, vUv).rgb);
    vec3 bQuarter = safeRgb(texture(uBloomQuarter, vUv).rgb);
    vec3 bEighth = safeRgb(texture(uBloomEighth, vUv).rgb);

    vec3 bloom = bHalf * 0.66 + bQuarter * 0.56 + bEighth * 0.44;
    vec3 combined = scene + bloom;
    float peak = max(combined.r, max(combined.g, combined.b));
    float hotCore = smoothstep(1.15, 2.7, peak);
    vec3 incandescent = mix(combined, vec3(peak), hotCore * 0.25);
    fragColor = vec4(softHighlightRolloff(incandescent), 1.0);
    return;
  }

  // 1 = Japanese Anime (bold G-pen ink lineart, cel-painted stepping, split grading, OVA starburst + halation, drifting motes, 35mm cel grain)
  if (uDisplayStyle < 1.5) {
    vec3 scene = safeRgb(texture(uSceneTex, vUv).rgb);
    vec2 invRes = 1.0 / max(uResolution, vec2(1.0));
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    float animT = uReducedMotion > 0.5 ? 0.0 : uTime;

    // 3x3 RGB Sobel edge detection for bold G-pen ink lineart
    vec3 tl = safeRgb(texture(uSceneTex, vUv + vec2(-invRes.x,  invRes.y)).rgb);
    vec3 tc = safeRgb(texture(uSceneTex, vUv + vec2(      0.0,  invRes.y)).rgb);
    vec3 tr = safeRgb(texture(uSceneTex, vUv + vec2( invRes.x,  invRes.y)).rgb);
    vec3 ml = safeRgb(texture(uSceneTex, vUv + vec2(-invRes.x,       0.0)).rgb);
    vec3 mr = safeRgb(texture(uSceneTex, vUv + vec2( invRes.x,       0.0)).rgb);
    vec3 bl = safeRgb(texture(uSceneTex, vUv + vec2(-invRes.x, -invRes.y)).rgb);
    vec3 bc = safeRgb(texture(uSceneTex, vUv + vec2(      0.0, -invRes.y)).rgb);
    vec3 br = safeRgb(texture(uSceneTex, vUv + vec2( invRes.x, -invRes.y)).rgb);

    vec3 gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
    vec3 gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
    float edgeMag = sqrt(dot(gx, gx) + dot(gy, gy)) * 0.25;

    // Crisp 4-5 band smooth-stepped cel luminance quantization + G-pen ink contours
    float sceneLuma = luma709(scene);
    vec3 celBase = scene;
    if (uIsBright > 0.5) {
      float stepped = smoothCelBands(sceneLuma, 5.0, 0.11);
      vec3 banded = scene * ((stepped + 0.002) / (sceneLuma + 0.002));
      float celWeight = 0.66 * (1.0 - smoothstep(0.94, 1.0, sceneLuma) * 0.35);
      celBase = mix(scene, clamp(banded, 0.0, 1.0), celWeight);

      float inkMask = smoothstep(0.075, 0.22, edgeMag);
      celBase = mix(celBase, vec3(0.07, 0.08, 0.16), inkMask * 0.82);
    } else {
      float stepped = smoothCelBands(sceneLuma, 4.0, 0.12);
      vec3 banded = scene * ((stepped + 0.002) / (sceneLuma + 0.002));
      float midMask = smoothstep(0.025, 0.10, sceneLuma) * (1.0 - smoothstep(0.68, 0.92, sceneLuma));
      celBase = mix(scene, clamp(banded, 0.0, 1.0), 0.58 * midMask);

      float neighPeak = max(
        max(max(luma709(tl), luma709(tc)), max(luma709(tr), luma709(ml))),
        max(max(luma709(mr), luma709(bl)), max(luma709(bc), max(luma709(br), sceneLuma)))
      );
      float inkMask = smoothstep(0.075, 0.22, edgeMag) * smoothstep(0.04, 0.18, neighPeak);
      celBase = mix(celBase, vec3(0.025, 0.03, 0.075), inkMask * 0.78);
    }

    vec3 col = celBase;

    // 90s OVA / Makoto Shinkai optical bloom, celluloid halation, 4-point starburst & anamorphic streaks
    if (uIsBright > 0.5) {
      // Subtle dreamy Makoto Shinkai sunlit highlight bloom in Bright Mode
      vec2 dWide = invRes * 3.5;
      vec3 wideAvg = (
        safeRgb(texture(uSceneTex, vUv + vec2(-dWide.x,  dWide.y)).rgb) +
        safeRgb(texture(uSceneTex, vUv + vec2( dWide.x,  dWide.y)).rgb) +
        safeRgb(texture(uSceneTex, vUv + vec2(-dWide.x, -dWide.y)).rgb) +
        safeRgb(texture(uSceneTex, vUv + vec2( dWide.x, -dWide.y)).rgb) +
        tl + tc + tr + ml + mr + bl + bc + br
      ) * (1.0 / 12.0);
      vec3 sunlitBloom = max(wideAvg - vec3(0.74), vec3(0.0)) * vec3(1.08, 0.97, 0.88);
      col = softHighlightRolloff(col + sunlitBloom * 0.42);
    } else if (uGlowEnabled > 0.5) {
      vec3 bHalf = safeRgb(texture(uBloomHalf, vUv).rgb);
      vec3 bQuarter = safeRgb(texture(uBloomQuarter, vUv).rgb);
      vec3 bEighth = safeRgb(texture(uBloomEighth, vUv).rgb);

      vec2 hStep = vec2(invRes.x * 2.0, 0.0);
      vec2 vStep = vec2(0.0, invRes.y * 2.0);
      vec3 hTapNear = safeRgb(texture(uBloomHalf, vUv + hStep * 3.0).rgb) +
                      safeRgb(texture(uBloomHalf, vUv - hStep * 3.0).rgb);
      vec3 hTapMid  = safeRgb(texture(uBloomHalf, vUv + hStep * 6.5).rgb) +
                      safeRgb(texture(uBloomHalf, vUv - hStep * 6.5).rgb);
      vec3 hTapFar  = safeRgb(texture(uBloomHalf, vUv + hStep * 12.0).rgb) +
                      safeRgb(texture(uBloomHalf, vUv - hStep * 12.0).rgb);
      vec3 anamorphic = hTapNear * 0.28 + hTapMid * 0.18 + hTapFar * 0.10;
      vec3 flarePeak = max(anamorphic - vec3(0.20), vec3(0.0));
      vec3 flareTinted = mix(flarePeak, flarePeak * vec3(0.92, 0.97, 1.18), 0.36);

      // 4-point anime starburst on peak neon highlights
      vec3 vTapNear = safeRgb(texture(uBloomHalf, vUv + vStep * 2.8).rgb) +
                      safeRgb(texture(uBloomHalf, vUv - vStep * 2.8).rgb);
      vec3 vTapMid  = safeRgb(texture(uBloomHalf, vUv + vStep * 6.0).rgb) +
                      safeRgb(texture(uBloomHalf, vUv - vStep * 6.0).rgb);
      vec3 vRay = max(vTapNear * 0.34 + vTapMid * 0.18 - vec3(0.32), vec3(0.0));
      vec3 hRay = max(hTapNear * 0.34 - vec3(0.34), vec3(0.0));
      vec3 starburst = (vRay * 0.56 + hRay * 0.36) * vec3(1.10, 0.98, 1.14);

      // Stronger dreamy pastel-rose / gold celluloid halation
      vec3 halationQuarter = bQuarter * vec3(1.14, 0.93, 1.08);
      vec3 halationEighth = bEighth * vec3(1.22, 0.90, 0.84);

      vec3 bloom = bHalf * 0.72 + halationQuarter * 0.66 + halationEighth * 0.56 + flareTinted * 0.62 + starburst;
      vec3 combined = col + bloom;
      float peak = max(combined.r, max(combined.g, combined.b));
      float hotCore = smoothstep(1.08, 2.55, peak);
      vec3 incandescent = mix(combined, vec3(peak), hotCore * 0.28);
      col = softHighlightRolloff(incandescent);
    } else {
      col = clamp(col, 0.0, 1.0);
    }

    // Cool-shadow / warm-highlight anime split grading
    float gradeLuma = luma709(col);
    if (uIsBright > 0.5) {
      float shadowW = 1.0 - smoothstep(0.20, 0.64, gradeLuma);
      float highW = smoothstep(0.56, 0.94, gradeLuma);
      vec3 coolTint = col * vec3(0.86, 0.91, 1.07);
      vec3 warmTint = col * vec3(1.05, 0.99, 0.92);
      col = mix(col, coolTint, shadowW * 0.42);
      col = mix(col, warmTint, highW * 0.36);
    } else {
      float shadowW = 1.0 - smoothstep(0.06, 0.44, gradeLuma);
      float highW = smoothstep(0.38, 0.88, gradeLuma);
      col = mix(col, col * vec3(0.88, 0.84, 1.14) + vec3(0.016, 0.010, 0.036), shadowW * 0.48);
      col = mix(col, col * vec3(1.06, 0.98, 1.06), highW * 0.26);
    }

    // Delicate drifting anime bokeh / dust motes in the central canyon air
    col = clamp(col + evalAnimeMotes(vUv, aspect, animT, uIsBright), 0.0, 1.0);

    // Rich anime vibrance lift (+24% chroma boost on saturated colors without clipping)
    float vibLuma = luma709(col);
    float vibMax = max(col.r, max(col.g, col.b));
    float vibMin = min(col.r, min(col.g, col.b));
    float vibSat = vibMax - vibMin;
    float vibMask = smoothstep(0.03, 0.20, vibSat) * (1.0 - smoothstep(0.88, 1.0, vibMax) * 0.40);
    col = clamp(mix(vec3(vibLuma), col, 1.0 + 0.24 * vibMask), 0.0, 1.0);

    // Subtle 35 mm anime cel film grain (+/-1.6% luma noise, static when reducedMotion, ~12 fps stepped otherwise)
    float grainFrame = uReducedMotion > 0.5 ? 0.0 : mod(floor(uTime * 12.0), 256.0);
    float grain = hash12(floor(gl_FragCoord.xy) + vec2(grainFrame * 17.13, grainFrame * 31.71)) * 2.0 - 1.0;
    col = clamp(col + vec3(grain * 0.016), 0.0, 1.0);

    fragColor = vec4(col, 1.0);
    return;
  }

  // 2 = CRT (Trinitron barrel curvature, bezel + curved glass reflection, edge-weighted RGB CA, dynamic scanlines, aperture grille)
  vec2 centered = vUv * 2.0 - 1.0;
  vec2 offset = centered.yx / 3.6;
  vec2 crtNdc = centered + centered * offset * offset;
  vec2 uvCrt = crtNdc * 0.5 + 0.5;

  // Smooth rounded CRT bezel SDF in curved NDC space
  vec2 bezelQ = abs(crtNdc) - vec2(1.0 - 0.055);
  float bezelDist = length(max(bezelQ, vec2(0.0))) + min(max(bezelQ.x, bezelQ.y), 0.0) - 0.055;
  float screenMask = 1.0 - smoothstep(-0.008, 0.004, bezelDist);
  float topLeftSheen = clamp(0.45 + 0.55 * (crtNdc.y * 0.70 - crtNdc.x * 0.40), 0.0, 1.0);

  vec3 bezelCol = vec3(0.012, 0.013, 0.018);
  float bezelLip = exp(-abs(bezelDist - 0.010) * 65.0) * (0.40 + 0.60 * topLeftSheen);
  bezelCol += vec3(0.045, 0.050, 0.068) * bezelLip;

  if (uvCrt.x < 0.0 || uvCrt.x > 1.0 || uvCrt.y < 0.0 || uvCrt.y > 1.0 || screenMask < 0.001) {
    fragColor = vec4(bezelCol, 1.0);
    return;
  }

  // Occasional aperiodic analog CRT/VHS glitch bursts (disabled under reducedMotion):
  //   Type 0: Horizontal tracking band slip + VHS sync tear + snow edge
  //   Type 1: Brief V-Hold vertical jump + scanline jitter + static snow lines
  //   Type 2: Analog signal dropout wobble + clustered snow streaks + RGB convergence split
  vec2 sampleUv = uvCrt;
  float glitchCaBoost = 0.0;
  float glitchSnow = 0.0;
  float glitchDim = 1.0;

  if (uReducedMotion < 0.5) {
    float gEpochLen = 3.1;
    float gCell = floor(uTime / gEpochLen);
    float gLocalT = mod(uTime, gEpochLen);
    float gMod = mod(gCell, 4096.0);

    float gRoll = hash12(vec2(gMod * 13.37, 7.19));
    if (gRoll < 0.64 || gCell < 0.5) {
      float gStart = gCell < 0.5 ? 1.65 : (0.35 + hash12(vec2(gMod * 29.1, 3.7)) * 2.15);
      float gDur = 0.18 + hash12(vec2(gMod * 47.3, 11.3)) * 0.22;
      float gTau = gLocalT - gStart;

      if (gTau > 0.0 && gTau < gDur) {
        float gNorm = gTau / gDur;
        float gEnv = smoothstep(0.0, 0.08, gNorm) * (1.0 - smoothstep(0.84, 1.0, gNorm));
        float gType = hash12(vec2(gMod * 71.9, 19.3));
        float gTick = floor(uTime * 30.0);
        float scanRow = floor(uvCrt.y * 220.0);
        float rowRand = hash12(vec2(scanRow, gTick * 1.31 + gMod));

        if (gType < 0.45) {
          float bandStartY = hash12(vec2(gMod * 19.7, 5.1));
          float bandY = fract(bandStartY + gNorm * 0.35);
          float bandH = 0.07 + 0.09 * hash12(vec2(gMod * 31.3, 9.7));
          float dy = abs(uvCrt.y - bandY);
          float inBand = 1.0 - smoothstep(bandH * 0.4, bandH * 0.55, dy);
          float tearDir = hash12(vec2(gMod * 53.7, gTick * 0.7)) > 0.5 ? 1.0 : -1.0;
          float lineShift = (rowRand - 0.5) * 0.022 + tearDir * 0.018;
          sampleUv.x += lineShift * inBand * gEnv;
          glitchCaBoost += 0.0085 * inBand * gEnv;
          float edgeLine = exp(-abs(dy - bandH * 0.45) * 140.0);
          float dash = smoothstep(0.55, 0.92, hash12(vec2(floor(uvCrt.x * 48.0), scanRow + gTick * 3.1)));
          glitchSnow += (edgeLine * 0.45 + inBand * 0.18 * step(0.86, rowRand)) * dash * gEnv;
        } else if (gType < 0.78) {
          float vDir = hash12(vec2(gMod * 61.1, 2.3)) > 0.5 ? 1.0 : -1.0;
          float vKick = sin(gNorm * 9.424778) * exp(-gNorm * 3.2);
          sampleUv.y += vDir * 0.024 * vKick * gEnv;
          sampleUv.x += (rowRand - 0.5) * 0.009 * step(0.76, rowRand) * gEnv;
          glitchCaBoost += 0.0055 * gEnv;
          float snowLine = step(0.965, rowRand) * smoothstep(0.45, 0.88, hash12(vec2(floor(uvCrt.x * 36.0), scanRow + gTick * 2.7)));
          glitchSnow += snowLine * 0.42 * gEnv;
        } else {
          float wave = sin(uvCrt.y * 46.0 + uTime * 38.0) * 0.0065 * gEnv;
          float sliceShift = (step(0.84, rowRand) * (hash12(vec2(scanRow * 3.7, gTick)) - 0.5) * 0.042) * gEnv;
          sampleUv.x += wave + sliceShift;
          glitchCaBoost += 0.0075 * gEnv;
          glitchDim = 1.0 - 0.10 * gEnv;
          float streakBand = 1.0 - smoothstep(0.10, 0.22, abs(uvCrt.y - (0.25 + 0.50 * hash12(vec2(gMod * 23.9, 4.1)))));
          float dash = smoothstep(0.60, 0.94, hash12(vec2(floor(uvCrt.x * 42.0), scanRow + gTick * 4.3)));
          glitchSnow += streakBand * step(0.82, rowRand) * dash * 0.48 * gEnv;
        }
      }
    }
  }

  // Edge-weighted RGB chromatic aberration (Trinitron beam convergence + glitch convergence split)
  float r2 = dot(crtNdc, crtNdc);
  vec2 caShift = vec2(0.0008 + glitchCaBoost, 0.0) + crtNdc * (0.0014 + 0.0032 * r2);
  vec2 uvR = clamp(sampleUv + caShift, vec2(0.001), vec2(0.999));
  vec2 uvG = clamp(sampleUv, vec2(0.001), vec2(0.999));
  vec2 uvB = clamp(sampleUv - caShift, vec2(0.001), vec2(0.999));

  vec3 scene = vec3(
    safeRgb(texture(uSceneTex, uvR).rgb).r,
    safeRgb(texture(uSceneTex, uvG).rgb).g,
    safeRgb(texture(uSceneTex, uvB).rgb).b
  );

  vec3 col;
  if (uGlowEnabled > 0.5) {
    vec2 bCaShift = caShift * 0.75;
    vec3 bHalf = vec3(
      safeRgb(texture(uBloomHalf, clamp(sampleUv + bCaShift, vec2(0.001), vec2(0.999))).rgb).r,
      safeRgb(texture(uBloomHalf, uvG).rgb).g,
      safeRgb(texture(uBloomHalf, clamp(sampleUv - bCaShift, vec2(0.001), vec2(0.999))).rgb).b
    );
    vec3 bQuarter = safeRgb(texture(uBloomQuarter, uvG).rgb);
    vec3 bEighth = safeRgb(texture(uBloomEighth, uvG).rgb);

    vec3 bloom = bHalf * 0.68 + bQuarter * 0.58 + bEighth * 0.46;
    vec3 combined = scene + bloom;
    float peak = max(combined.r, max(combined.g, combined.b));
    float hotCore = smoothstep(1.15, 2.7, peak);
    vec3 incandescent = mix(combined, vec3(peak), hotCore * 0.25);
    col = softHighlightRolloff(incandescent);
  } else {
    col = clamp(scene, 0.0, 1.0);
  }

  // Apply intermittent analog static snow streaks & momentary signal dim before phosphor/scanline pass
  col = clamp(col * glitchDim + vec3(0.84, 0.94, 1.0) * glitchSnow, 0.0, 1.0);

  // Dynamic scanlines with bright-beam blooming (capped virtual lines -> zero moire on 4K or mobile)
  float scanLines = min(uResolution.y * 0.5, 340.0);
  float scanWave = safePow(0.5 + 0.5 * cos(uvCrt.y * scanLines * 6.2831853), 0.85);
  float luma = luma709(col);
  float scanFloor = mix(0.70, 0.95, clamp(luma, 0.0, 1.0));
  col *= mix(scanFloor, 1.05, scanWave);

  // Subtle RGB aperture grille / phosphor triad mask (~14% strength, *1.06 brightness compensation)
  float triad = mod(floor(gl_FragCoord.x), 3.0);
  vec3 phosphor = triad < 0.5
    ? vec3(1.0, 0.35, 0.35)
    : (triad < 1.5 ? vec3(0.35, 1.0, 0.35) : vec3(0.35, 0.35, 1.0));
  col *= mix(vec3(1.0), phosphor, 0.14) * 1.06;

  // Gentle phosphor contrast lift
  vec3 clampedCol = clamp(col, 0.0, 1.0);
  vec3 sCurve = clampedCol * clampedCol * (3.0 - 2.0 * clampedCol);
  col = mix(clampedCol, sCurve, uIsBright > 0.5 ? 0.12 : 0.16);

  // Ultra-subtle rolling hum bar (+/-2% slow vertical roll, disabled under reducedMotion)
  if (uReducedMotion < 0.5) {
    float humPhase = fract(uvCrt.y - uTime * 0.14);
    col *= 1.0 + 0.02 * sin(humPhase * 6.2831853);
  }

  // Subtle CRT glass vignette + curved glass edge reflection
  float vig = clamp(1.0 - r2 * (uIsBright > 0.5 ? 0.16 : 0.22), 0.56, 1.0);
  col *= vig;

  float glassRim = smoothstep(-0.05, -0.003, bezelDist) * screenMask;
  col += vec3(0.032, 0.038, 0.052) * glassRim * topLeftSheen;

  col = mix(bezelCol, clamp(col, 0.0, 1.0), screenMask);
  fragColor = vec4(col, 1.0);
}
`,Y=`#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;
layout(location = 3) in float aMatType;

uniform mat4 uViewProj;
uniform float uPoseZ;
uniform vec4 uStageParams;
uniform vec4 uAnchorWorld;
uniform float uIsSide;
uniform float uSide;

out vec2 vUv;
out float vMatType;
out float vRelZ;
${C}
void main() {
  float relZ;
  gl_Position = projectLocal3DSignVertex(aPos, relZ);
  vUv = aUv;
  vMatType = aMatType;
  vRelZ = relZ;
}
`,$=`#version 300 es
precision highp float;

uniform sampler2D uColorTex;
uniform sampler2D uEmissiveTex;
uniform vec3 uSkyColor;
uniform vec3 uSolidFillColor;
uniform vec2 uFogRange;
uniform float uNearFade;
uniform vec4 uFaceAnim;
uniform vec2 uFault;
uniform vec4 uThemeSwitch;
uniform vec4 uGlitch;

in vec2 vUv;
in float vMatType;
in float vRelZ;

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outEmissive;
${d}${T}
void main() {
  vec3 surfaceCol;
  vec3 faceEmissive = vec3(0.0);
  float fogVis = safePow(1.0 - smoothstep(uFogRange.x, uFogRange.y, vRelZ), 1.35);

  if (vMatType < 0.5 || vMatType >= 2.5) {
    float emGain = uFaceAnim.x;
    float t = uFaceAnim.y;
    float mode = uFaceAnim.z;
    float phase0 = uFaceAnim.w;

    bool isHolo = vMatType < 0.5 && mode > 2.5 && mode < 3.5;
    bool isLedScreen = vMatType < 0.5 && mode > 3.5;
    vec2 sampleUv = vUv;
    float holoChroma = 0.0;
    float holoScanMul = 1.0;
    float holoBeamBoost = 0.0;
    vec3 holoAdd = vec3(0.0);
    float ledMul = 1.0;
    vec3 ledAdd = vec3(0.0);

    // Live 60 FPS GPU Hologram Projection Animation (floating levitation, sway, glitch slices,
    // chromatic dispersion, scrolling scanlines, ascending projector laser sweep & rising light motes)
    if (isHolo && t >= 0.0) {
      float maskX = smoothstep(0.025, 0.10, vUv.x) * (1.0 - smoothstep(0.90, 0.975, vUv.x));
      float maskY = smoothstep(0.035, 0.12, vUv.y) * (1.0 - smoothstep(0.73, 0.83, vUv.y));
      float projMask = maskX * maskY;

      // Gentle vertical levitation bob + organic wave sway + subtle holographic breath zoom
      float hoverY = sin(t * 2.15 + phase0) * 0.017;
      float swayX = sin(vUv.y * 5.2 - t * 2.4 + phase0) * 0.006;
      float breath = 1.0 + sin(t * 1.65 + phase0 * 1.3) * 0.014;
      vec2 pivot = vec2(0.5, 0.43);
      vec2 warped = pivot + (vUv - pivot) / mix(1.0, breath, projMask);

      // Periodic brief horizontal hologram sync-glitch slices (~0.18s every ~2.6s, WCAG-safe)
      float gCycle = fract(t * 0.38 + phase0 * 0.17);
      float gWin = smoothstep(0.0, 0.016, gCycle) * (1.0 - smoothstep(0.055, 0.088, gCycle));
      float band = floor(vUv.y * 22.0 + floor(t * 12.0) * 0.37);
      float bandRnd = hash11(band * 19.3 + floor(t * 6.0) * 31.7 + phase0);
      float sliceMask = step(0.76, bandRnd) * gWin;
      float sliceShift = (hash11(band * 41.1 + phase0) - 0.5) * 0.054 * sliceMask;

      sampleUv = clamp(
        warped + vec2(swayX + sliceShift, hoverY) * projMask,
        vec2(0.002),
        vec2(0.998)
      );

      // Live RGB chromatic aberration dispersion (subtle idle + burst during sync slice)
      holoChroma = (0.0036 + 0.0072 * sliceMask + 0.0020 * (0.5 + 0.5 * sin(t * 3.0 + vUv.y * 7.5 + phase0))) * projMask;

      // Scrolling fine projection scanlines + ascending floor-emitter laser beam
      float fineScan = 0.89 + 0.11 * sin(vUv.y * 140.0 - t * 18.0 + phase0);
      float beamPos = 1.0 - fract(t * 0.36 + phase0 * 0.21);
      float dBeam = (vUv.y - beamPos) * 11.5;
      float beamCrest = exp(-(dBeam * dBeam));
      float shimmer = 0.5 + 0.5 * sin(t * 3.1 - vUv.y * 8.5 + phase0);
      holoScanMul = mix(1.0, fineScan * mix(0.92, 1.12, shimmer), 0.72 * projMask);
      holoBeamBoost = beamCrest * (0.28 + 0.20 * projMask);

      // Iridescent cyan-to-magenta hologram beam tint + tiny rising digital light motes
      vec3 beamTint = mix(vec3(0.18, 0.96, 1.0), vec3(0.98, 0.34, 0.92), 0.5 + 0.5 * sin(t * 1.4 + vUv.x * 3.2 + phase0));
      vec2 moteGrid = vec2(vUv.x * 15.0, vUv.y * 20.0 + t * 2.35 + phase0 * 3.0);
      vec2 moteCell = floor(moteGrid);
      vec2 moteLocal = fract(moteGrid) - 0.5;
      float moteSeed = hash11(moteCell.x * 37.1 + moteCell.y * 91.7 + phase0);
      float moteOn = step(0.84, moteSeed);
      float moteDist = length(moteLocal - vec2((moteSeed - 0.92) * 2.8, 0.0));
      float moteGlow = moteOn * smoothstep(0.24, 0.03, moteDist) * projMask;

      holoAdd = beamTint * (beamCrest * 0.14 * projMask + moteGlow * 0.36 + sliceMask * 0.12 * projMask);
    } else if (isLedScreen && t >= 0.0) {
      // Live 60 FPS Modern Tokyo Giant LCD/LED Video Wall Animation (both Normal & Akihabara modes):
      // 1) Crisp inner screen viewport mask keeping metallic bezel stationary
      float inScreenX = step(0.028, vUv.x) * step(vUv.x, 0.972);
      float inStageY = step(0.032, vUv.y) * step(vUv.y, 0.884);
      float inTickerY = step(0.888, vUv.y) * step(vUv.y, 0.972);
      float stageMask = inScreenX * inStageY;
      float tickerMask = inScreenX * inTickerY;

      // 2) Smooth horizontal marquee scroll on the bottom Japanese ticker strip
      if (tickerMask > 0.5) {
        float normX = (vUv.x - 0.028) / 0.944;
        float scrolledX = fract(normX + t * 0.105 + phase0 * 0.13);
        sampleUv.x = 0.028 + scrolledX * 0.944;
      } else if (stageMask > 0.5) {
        // 3) Smooth Ken-Burns commercial video motion (gentle rhythmic zoom & slow camera drift)
        float kbZoom = 1.0 + 0.024 * (0.5 + 0.5 * sin(t * 0.92 + phase0));
        vec2 kbPan = vec2(sin(t * 0.58 + phase0 * 1.3) * 0.014, cos(t * 0.44 + phase0) * 0.008);
        vec2 stageCenter = vec2(0.5, 0.45);
        vec2 zoomed = stageCenter + (vUv - stageCenter) / kbZoom + kbPan;
        sampleUv = clamp(zoomed, vec2(0.030, 0.034), vec2(0.970, 0.882));
      }

      // 4) Fine RGB LED pixel-pitch micro-grid + soft refresh scan shimmer
      float ledGridX = 0.95 + 0.05 * sin(vUv.x * 260.0);
      float ledGridY = 0.95 + 0.05 * sin(vUv.y * 190.0);
      float refreshWave = 0.96 + 0.04 * sin(vUv.y * 18.0 - t * 6.5 + phase0);
      ledMul = mix(1.0, ledGridX * ledGridY * refreshWave, clamp(stageMask + tickerMask, 0.0, 1.0));

      // 5) Periodic diagonal broadcast commercial-cut sheen sweep (~every 4.4s)
      float sweepCycle = fract(t * 0.225 + phase0 * 0.19);
      float sweepPos = sweepCycle * 2.2 - 0.55;
      float diagDist = ((vUv.x * 0.85 + vUv.y * 0.55) - sweepPos) * 9.0;
      float diagSheen = exp(-(diagDist * diagDist)) * smoothstep(0.0, 0.08, sweepCycle) * (1.0 - smoothstep(0.55, 0.72, sweepCycle));
      vec3 sweepTint = mix(vec3(0.32, 0.92, 1.0), vec3(1.0, 0.52, 0.88), 0.5 + 0.5 * sin(t * 0.9 + phase0));

      // 6) Live dancing 18-band spectrum equalizer tucked cleanly along the lower stage rim (above ticker divider)
      float eqBandY = smoothstep(0.858, 0.863, vUv.y) * (1.0 - smoothstep(0.878, 0.883, vUv.y)) * inScreenX;
      float barCount = 18.0;
      float barX = fract((vUv.x - 0.028) / 0.944 * barCount);
      float barIdx = floor((vUv.x - 0.028) / 0.944 * barCount);
      float barGap = step(0.18, barX) * step(barX, 0.82);
      float barAmp = 0.22 + 0.78 * (0.5 + 0.5 * sin(t * 6.4 + barIdx * 1.45 + phase0 * 2.0) * cos(t * 3.1 - barIdx * 0.85));
      float barRelY = clamp((0.882 - vUv.y) / 0.024, 0.0, 1.0);
      float barLit = step(barRelY, barAmp) * barGap * eqBandY;
      vec3 eqCol = mix(vec3(0.18, 0.95, 1.0), vec3(1.0, 0.34, 0.82), barIdx / barCount);

      // 7) Subtle pulsing LIVE broadcast edge sparkle
      float liveBlink = 0.5 + 0.5 * sin(t * 4.2 + phase0);
      float liveSpot = smoothstep(0.036, 0.008, length((vUv - vec2(0.82, 0.072)) * vec2(1.4, 1.0))) * stageMask;

      ledAdd = sweepTint * (diagSheen * 0.24 * stageMask)
        + eqCol * (barLit * 0.26)
        + vec3(1.0, 0.16, 0.28) * (liveSpot * liveBlink * 0.26);
    }

    // Sign-local digital glitch (only affects this sign's face — buildings & sky stay untouched)
    vec2 gUvR;
    vec2 gUvG;
    vec2 gUvB;
    vec3 gTint;
    float gMix;
    float gDim;
    bool hasSignGlitch = uGlitch.x > 0.001;
    evalSignGlitch(sampleUv, uGlitch, gUvR, gUvG, gUvB, gTint, gMix, gDim);

    if (hasSignGlitch) {
      surfaceCol = vec3(
        texture(uColorTex, gUvR).r,
        texture(uColorTex, gUvG).g,
        texture(uColorTex, gUvB).b
      );
      if (isHolo) {
        surfaceCol = clamp(surfaceCol * (holoScanMul + holoBeamBoost * 0.28) + holoAdd * 0.82, 0.0, 1.0);
      } else if (isLedScreen) {
        surfaceCol = clamp(surfaceCol * ledMul + ledAdd * 0.78, 0.0, 1.0);
      }
      surfaceCol = clamp(mix(surfaceCol * gDim, gTint, gMix), 0.0, 1.0);
    } else if (isHolo && holoChroma > 0.0001) {
      vec2 uvR = clamp(sampleUv + vec2(holoChroma, 0.0), vec2(0.002), vec2(0.998));
      vec2 uvB = clamp(sampleUv - vec2(holoChroma, 0.0), vec2(0.002), vec2(0.998));
      surfaceCol = vec3(
        texture(uColorTex, uvR).r,
        texture(uColorTex, sampleUv).g,
        texture(uColorTex, uvB).b
      );
      surfaceCol = clamp(surfaceCol * (holoScanMul + holoBeamBoost * 0.28) + holoAdd * 0.82, 0.0, 1.0);
    } else {
      surfaceCol = texture(uColorTex, sampleUv).rgb;
      if (isHolo) {
        surfaceCol = clamp(surfaceCol * holoScanMul + holoAdd * 0.82, 0.0, 1.0);
      } else if (isLedScreen) {
        surfaceCol = clamp(surfaceCol * ledMul + ledAdd * 0.78, 0.0, 1.0);
      }
    }

    if (vMatType < 0.5 && emGain > 0.001) {
      vec3 emTex;
      if (hasSignGlitch) {
        emTex = vec3(
          texture(uEmissiveTex, gUvR).r,
          texture(uEmissiveTex, gUvG).g,
          texture(uEmissiveTex, gUvB).b
        );
        emTex = clamp(mix(emTex * gDim, gTint * 1.15, gMix), 0.0, 1.25);
      } else if (isHolo && holoChroma > 0.0001) {
        vec2 uvR = clamp(sampleUv + vec2(holoChroma, 0.0), vec2(0.002), vec2(0.998));
        vec2 uvB = clamp(sampleUv - vec2(holoChroma, 0.0), vec2(0.002), vec2(0.998));
        emTex = vec3(
          texture(uEmissiveTex, uvR).r,
          texture(uEmissiveTex, sampleUv).g,
          texture(uEmissiveTex, uvB).b
        );
      } else {
        emTex = texture(uEmissiveTex, sampleUv).rgb;
      }

      float pulse = 1.0;
      if (isLedScreen && t >= 0.0) {
        pulse = (0.94 + 0.06 * sin(t * 2.2 + phase0)) * ledMul;
        emTex = clamp(emTex + ledAdd * 0.65, 0.0, 1.18);
      } else if (isHolo && t >= 0.0) {
        pulse = (0.90 + 0.08 * sin(t * 2.8 + phase0)) * holoScanMul + holoBeamBoost * 0.28;
        emTex = clamp(emTex + holoAdd * 0.48, 0.0, 1.1);
      } else if (mode > 1.5 && t >= 0.0) {
        float scanPos = fract(t * 0.42 + phase0 * 0.15915);
        float dScan = (vUv.y - scanPos) * 7.5;
        float crest = exp(-(dScan * dScan));
        float ripple = 0.5 + 0.5 * sin(t * 4.2 - vUv.y * 9.0 + phase0);
        pulse = mix(0.82, 1.24, ripple) + crest * 0.34;
        surfaceCol = clamp(surfaceCol * mix(0.86, 1.18, clamp(pulse * 0.72, 0.0, 1.1)), 0.0, 1.0);
      } else if (mode > 0.5 && t >= 0.0) {
        pulse = 0.995 + 0.05 * sin(t * 2.4 + phase0);
      }

      int faultCode = int(uFault.x + 0.5);
      float faultSeed = uFault.y;
      float faultSig = 1.0;
      if (faultCode == 1) {
        faultSig = 0.0;
      } else if (faultCode == 2) {
        float deadBand = evalBandFaultMask(vUv.y, 0.20 + faultSeed * 0.60, 0.14);
        faultSig = 1.0 - deadBand;
      } else if (faultCode == 3) {
        float blinkVal = t >= 0.0 ? evalBrokenBlink(t, faultSeed, 0.95) : 0.20;
        if (faultSeed < 0.52) {
          float blinkBand = evalBandFaultMask(vUv.y, 0.22 + fract(faultSeed * 1.9) * 0.56, 0.18);
          faultSig = mix(1.0, blinkVal, blinkBand);
        } else {
          faultSig = blinkVal;
        }
      } else if (faultCode == 4) {
        float deadBand = evalBandFaultMask(vUv.y, 0.18 + faultSeed * 0.36, 0.12);
        float blinkBand = evalBandFaultMask(vUv.y, 0.56 + fract(faultSeed * 2.7) * 0.28, 0.14);
        float blinkVal = t >= 0.0 ? evalBrokenBlink(t, fract(faultSeed + 0.37), 1.05) : 0.20;
        faultSig = (1.0 - deadBand) * mix(1.0, blinkVal, blinkBand);
      }

      // Element-level staggered internal fluorescent tube / LED module turn-on/off during Dark <-> Bright
      float swElapsed = uThemeSwitch.x;
      float swTargetDark = uThemeSwitch.y;
      float swBaseDelay = uThemeSwitch.z;
      float swEnvBright = uThemeSwitch.w;
      float elemSwitch = 1.0;
      if (swElapsed >= 0.0) {
        float signSeed = fract(phase0 * 0.15915 + faultSeed * 0.73);
        if (mode > 1.5) {
          // LED matrix: discrete 2x4 panel module tiles sparking on/off individually
          vec2 cell = floor(vUv * vec2(2.0, 4.0));
          float elemId = cell.x + cell.y * 3.0 + 80.0;
          elemSwitch = evalElementSwitchPower(elemId, swBaseDelay, signSeed, swElapsed, swTargetDark);
        } else {
          // Acrylic lightbox / poster / plaque: 3 softly feathered internal fluorescent tube banks
          float d0 = (vUv.y - 0.18) * 3.8;
          float d1 = (vUv.y - 0.50) * 3.8;
          float d2 = (vUv.y - 0.82) * 3.8;
          float w0 = exp(-(d0 * d0));
          float w1 = exp(-(d1 * d1));
          float w2 = exp(-(d2 * d2));
          float wSum = max(w0 + w1 + w2, 0.001);
          float p0 = evalElementSwitchPower(81.0, swBaseDelay, signSeed, swElapsed, swTargetDark);
          float p1 = evalElementSwitchPower(82.0, swBaseDelay, signSeed, swElapsed, swTargetDark);
          float p2 = evalElementSwitchPower(83.0, swBaseDelay, signSeed, swElapsed, swTargetDark);
          elemSwitch = (p0 * w0 + p1 * w1 + p2 * w2) / wSum;
        }
      } else if (swTargetDark < 0.5) {
        elemSwitch = 0.0;
      }

      float totalSig = faultSig * elemSwitch;
      float faultLit = clamp(totalSig, 0.0, 1.0);
      float strikeFlash = max(totalSig - 1.0, 0.0);
      vec3 unlitFace = mix(surfaceCol * 0.16, surfaceCol, swEnvBright);
      surfaceCol = clamp(mix(unlitFace, surfaceCol, faultLit) + vec3(strikeFlash * 0.34), 0.0, 1.0);
      faceEmissive = emTex * (emGain * pulse * (faultLit * faultLit + strikeFlash * 1.15) * fogVis);
    } else if (vMatType < 0.5 && hasSignGlitch) {
      // Subtle cyan/magenta electric emissive edge pulse on glitching daylight signs
      faceEmissive = gTint * (gMix * 0.35 * fogVis);
    }
  } else {
    surfaceCol = uSolidFillColor;
  }

  vec3 finalCol = mix(uSkyColor, surfaceCol, fogVis);
  outColor = vec4(finalCol, uNearFade);
  outEmissive = vec4(faceEmissive, uNearFade);
}
`,K=`#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;

uniform mat4 uViewProj;
uniform float uPoseZ;
uniform vec4 uStageParams;
uniform vec4 uAnchorWorld;
uniform float uIsSide;
uniform float uSide;

out float vRelZ;
${C}
void main() {
  float relZ;
  gl_Position = projectLocal3DSignVertex(aPos, relZ);
  vRelZ = relZ;
}
`,Q=`#version 300 es
precision highp float;

uniform vec4 uLineColor;
uniform vec2 uFogRange;
uniform float uNearFade;

in float vRelZ;

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outEmissive;
${d}
void main() {
  float fogVis = safePow(1.0 - smoothstep(uFogRange.x, uFogRange.y, vRelZ), 1.35);
  float alpha = uLineColor.a * fogVis * uNearFade;
  if (alpha < 0.004) {
    discard;
  }
  outColor = vec4(uLineColor.rgb, alpha);
  outEmissive = vec4(0.0, 0.0, 0.0, 0.0);
}
`,J=`#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec2 aAnimMeta;

uniform mat4 uViewProj;
uniform float uPoseZ;
uniform vec4 uStageParams;
uniform vec4 uAnchorWorld;
uniform float uIsSide;
uniform float uSide;

out vec3 vNormal;
out vec3 vColor;
out vec2 vAnimMeta;
out float vRelZ;
${C}
void main() {
  float relZ;
  gl_Position = projectLocal3DSignVertex(aPos, relZ);
  vNormal = safeNormalize(aNormal, vec3(0.0, 0.0, 1.0));
  vColor = aColor;
  vAnimMeta = aAnimMeta;
  vRelZ = relZ;
}
`,ee=`#version 300 es
precision highp float;

uniform vec3 uSkyColor;
uniform vec2 uFogRange;
uniform vec4 uParams;
uniform vec4 uAnimA;
uniform vec4 uAnimB;
uniform vec4 uThemeSwitch;
uniform vec4 uGlitch;

in vec3 vNormal;
in vec3 vColor;
in vec2 vAnimMeta;
in float vRelZ;

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outEmissive;
${M}
void main() {
  vec3 N = safeNormalize(vNormal, vec3(0.0, 0.0, 1.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fogVis = safePow(1.0 - smoothstep(uFogRange.x, uFogRange.y, vRelZ), 1.35);
  float fade = uParams.y;
  float seqPhase = vAnimMeta.x;
  float groupId = vAnimMeta.y;
  float envBrightT = clamp(uParams.w, 0.0, 1.0);

  // Physical 3D painted fiberglass / lantern / glossy lacquer statues (isolated from neon bloom & fault logic)
  if (groupId >= 3.5) {
    bool isGlossBlack = groupId >= 4.75;
    bool isLanternGlow = groupId >= 4.25 && groupId < 4.75;
    if (envBrightT > 0.5) {
      vec3 baseCol = isGlossBlack ? vColor * 0.35 : vColor;
      vec3 L1 = safeNormalize(vec3(-0.36, 0.72, 0.60), vec3(0.0, 0.0, 1.0));
      vec3 H1 = safeNormalize(L1 + V, vec3(0.0, 0.0, 1.0));
      float wrapDiff = 0.42 + 0.58 * clamp(dot(N, L1) * 0.5 + 0.5, 0.0, 1.0);
      float skyBottomFill = 0.10 * clamp(-N.y, 0.0, 1.0);
      float spec = safePow(clamp(dot(N, H1), 0.0, 1.0), isGlossBlack ? 64.0 : 34.0) * (isGlossBlack ? 0.85 : 0.45);
      float rimFres = safePow(1.0 - ndotv, 2.8) * 0.12;
      vec3 warmLift = isLanternGlow ? vec3(0.04, 0.03, 0.01) : vec3(0.0);
      vec3 sculptCol = baseCol * wrapDiff
        + vec3(0.74, 0.86, 1.0) * skyBottomFill
        + vec3(1.0, 0.99, 0.96) * (spec + rimFres)
        + warmLift;
      vec3 finalCol = mix(uSkyColor, clamp(sculptCol, 0.0, 1.0), fogVis);
      outColor = vec4(finalCol, fade);
      outEmissive = vec4(0.0, 0.0, 0.0, fade);
      return;
    }

    vec3 L1 = safeNormalize(vec3(-0.34, 0.72, 0.60), vec3(0.0, 0.0, 1.0));
    vec3 H1 = safeNormalize(L1 + V, vec3(0.0, 0.0, 1.0));
    vec3 L2 = safeNormalize(vec3(0.50, -0.52, 0.46), vec3(0.0, 0.0, 1.0));
    vec3 H2 = safeNormalize(L2 + V, vec3(0.0, 0.0, 1.0));

    float keyWrap = clamp(dot(N, L1) * 0.5 + 0.5, 0.0, 1.0);
    float keyShade = 0.20 + 0.88 * (keyWrap * keyWrap * 0.45 + keyWrap * 0.55);
    float bounceWrap = clamp(dot(N, L2) * 0.5 + 0.5, 0.0, 1.0);
    float bounceShade = bounceWrap * bounceWrap * 0.34;

    float spec1 = safePow(clamp(dot(N, H1), 0.0, 1.0), isGlossBlack ? 64.0 : 36.0)
      * (isGlossBlack ? 0.90 : (isLanternGlow ? 0.28 : 0.58));
    float spec2 = safePow(clamp(dot(N, H2), 0.0, 1.0), 22.0) * (isGlossBlack ? 0.22 : 0.12);
    float rimPow = safePow(1.0 - ndotv, 2.4);
    vec3 rimCol = rimPow * vec3(1.0, 0.68, 0.40) * (isGlossBlack ? 0.16 : 0.30);

    vec3 litCol;
    vec3 emCol;
    if (isLanternGlow) {
      float coreGlow = 0.68 + 0.32 * ndotv;
      float rimLift = safePow(1.0 - ndotv, 1.9) * 0.24;
      litCol = vColor * (vec3(1.0, 0.94, 0.80) * (0.58 + 0.48 * keyWrap) * coreGlow
        + vec3(0.45, 0.58, 0.95) * (bounceShade * 0.42))
        + vec3(1.0, 0.94, 0.78) * (spec1 + rimLift);
      emCol = vColor * ((0.58 + rimLift * 0.45) * fogVis);
    } else if (isGlossBlack) {
      vec3 baseCol = vColor * 0.22;
      litCol = baseCol * (vec3(1.0, 0.92, 0.78) * keyShade + vec3(0.45, 0.58, 0.95) * bounceShade)
        + vec3(1.0, 0.98, 0.95) * spec1
        + vec3(0.55, 0.70, 1.0) * spec2
        + rimCol;
      emCol = vec3(0.0);
    } else {
      litCol = vColor * (vec3(1.0, 0.92, 0.78) * keyShade + vec3(0.45, 0.58, 0.95) * bounceShade)
        + vec3(1.0, 0.95, 0.86) * spec1
        + vec3(0.55, 0.72, 1.0) * spec2
        + rimCol;
      emCol = clamp(litCol, 0.0, 1.0) * (0.16 * fogVis);
    }

    vec3 finalCol = mix(uSkyColor, clamp(litCol, 0.0, 1.0), fogVis);
    outColor = vec4(finalCol, fade);
    outEmissive = vec4(emCol, fade);
    return;
  }

  // Unlit pastel daylight glass look (used directly when settled Bright, or blended per-bulb during transitions)
  vec3 Lday = safeNormalize(vec3(-0.36, 0.72, 0.60), vec3(0.0, 0.0, 1.0));
  vec3 Hday = safeNormalize(Lday + V, vec3(0.0, 0.0, 1.0));
  float specDay = safePow(clamp(dot(N, Hday), 0.0, 1.0), 40.0) * 0.42;
  float fresDay = safePow(1.0 - ndotv, 3.0) * 0.14;
  vec3 pastelBase = mix(vColor, vec3(0.95, 0.94, 0.92), 0.34);
  float lumaDay = dot(pastelBase, vec3(0.2126, 0.7152, 0.0722));
  pastelBase = clamp(mix(vec3(lumaDay), pastelBase, 0.90), 0.0, 1.0);
  vec3 daylightGlass = clamp(pastelBase * (0.94 + 0.08 * ndotv) + vec3(1.0, 0.995, 0.98) * (specDay + fresDay), 0.0, 1.0);

  bool isBulb = groupId >= 1.75 && groupId < 2.75;
  bool isLedBulb = groupId >= 2.25 && groupId < 2.75;
  bool isLanternRib = groupId >= 2.75 && groupId < 3.5;

  float t = uAnimA.x;
  int style = int(uAnimA.y + 0.5);
  float phase0 = uAnimA.z;
  float speed = uAnimA.w;
  float animEnabled = uAnimB.x;
  float bulbCount = max(uAnimB.y, 8.0);

  // Unique element ID per light bulb / per lantern / per neon glass tube segment!
  float elemId = isBulb
    ? (floor(seqPhase * bulbCount + 0.5) + 1.0)
    : (isLanternRib
        ? (floor(seqPhase * 4.0 + 0.5) + 120.0)
        : (floor(seqPhase * 5.0) + groupId * 17.0 + 200.0));

  // Sign-local digital glitch flicker on individual bulbs & tubes
  float gStrength = clamp(uGlitch.x, 0.0, 1.0);
  float gSubtle = uGlitch.w;
  float gSpark = 0.0;
  vec3 gSparkCol = vec3(0.18, 0.96, 1.0);
  if (gStrength > 0.001) {
    float gTick = floor(uGlitch.y * 24.0);
    float gRnd = hash11(elemId * 29.31 + gTick * 13.73 + uGlitch.z * 97.1);
    float gThresh = gSubtle > 0.5 ? 0.74 : 0.60;
    if (gRnd > gThresh) {
      gSpark = gStrength * (gSubtle > 0.5 ? 0.65 : 1.0);
      gSparkCol = gRnd > 0.86 ? vec3(0.18, 0.96, 1.0) : vec3(1.0, 0.26, 0.80);
    }
  }

  // Fast path when settled in Bright Mode (zero emission unless brief sign-local glitch spark)
  if (uThemeSwitch.x < 0.0 && uThemeSwitch.y < 0.5) {
    vec3 surf = gSpark > 0.001 ? mix(daylightGlass, gSparkCol, gSpark * 0.55) : daylightGlass;
    vec3 finalCol = mix(uSkyColor, surf, fogVis);
    outColor = vec4(finalCol, fade);
    outEmissive = vec4(gSparkCol * (gSpark * 0.32 * fogVis), fade);
    return;
  }

  float showGain = 1.0;
  vec3 tintColor = vColor;

  if (animEnabled > 0.5) {
    if (isBulb) {
      float bulbLevel = 1.0;
      if (style == 1) {
        float wave = fract(seqPhase * 4.0 - t * (speed * 0.52) + phase0 * 0.15915);
        float plateau = smoothstep(0.0, 0.14, wave) * (1.0 - smoothstep(0.60, 0.80, wave));
        bulbLevel = plateau;
      } else if (style == 2) {
        float bIdx = floor(seqPhase * bulbCount + 0.5);
        float parity = mod(bIdx, 2.0);
        float osc = 0.5 + 0.5 * sin(t * (speed * 4.4) + phase0 + parity * 3.14159265);
        bulbLevel = smoothstep(0.10, 0.90, osc);
      } else {
        float shimmer = 0.5 + 0.5 * sin(t * (speed * 3.2) - seqPhase * 12.56637 + phase0);
        bulbLevel = mix(0.35, 1.0, shimmer);
      }

      if (isLedBulb) {
        showGain = mix(0.18, 1.62, smoothstep(0.08, 0.86, bulbLevel));
      } else {
        float thermal = safePow(clamp(bulbLevel, 0.0, 1.0), 0.78);
        showGain = mix(0.24, 1.52, thermal);
        tintColor = mix(vec3(1.0, 0.44, 0.10), mix(vColor, vec3(1.0, 0.96, 0.84), 0.45), thermal);
      }
    } else if (isLanternRib) {
      float breath = 0.5 + 0.5 * sin(t * (speed * 2.5) + phase0 + seqPhase * 4.4);
      showGain = mix(0.62, 1.38, breath);
    } else if (style == 1 || style == 2) {
      float counter = 0.5 + 0.5 * sin(t * (speed * 2.2) + phase0 + 1.57);
      showGain = mix(0.76, 1.26, counter);
    } else if (style == 3) {
      if (groupId >= 0.5) {
        showGain = evalCascadeLevel(seqPhase, t, phase0, speed);
      } else {
        float crest = safePow(0.5 + 0.5 * cos((seqPhase * 2.0 - t * speed * 0.48) * 6.2831853 + phase0), 3.0);
        showGain = mix(0.68, 1.38, crest);
      }
    } else if (style == 4) {
      float ringPhase = groupId < 0.5 ? 0.0 : 3.14159265;
      float ringBreath = 0.5 + 0.5 * sin(t * (speed * 3.1) + phase0 + ringPhase);
      float arcDir = groupId < 0.5 ? -1.0 : 1.0;
      float arcCrest = safePow(0.5 + 0.5 * cos((seqPhase + arcDir * t * speed * 0.42) * 6.2831853 + phase0), 3.5);
      showGain = mix(0.38, 1.36, ringBreath) + arcCrest * 0.34;
    } else if (style == 5) {
      if (groupId < 0.5) {
        float crest = safePow(0.5 + 0.5 * cos((seqPhase * 2.0 - t * speed * 0.52) * 6.2831853 + phase0), 2.8);
        showGain = mix(0.50, 1.48, crest);
      } else {
        float pulse = 0.5 + 0.5 * sin(t * (speed * 3.0) + phase0 + 1.57);
        showGain = mix(0.46, 1.42, pulse);
      }
    } else if (style == 7) {
      showGain = evalVintageBuzz(t, phase0, speed);
    }
  }

  float core = safePow(ndotv, isBulb ? 1.65 : 2.1);
  float rim = safePow(1.0 - ndotv, 1.6);
  float flicker = uParams.z;
  float totalPower = showGain * flicker;

  int faultCode = int(uAnimB.z + 0.5);
  float faultSeed = uAnimB.w;
  float faultSig = 1.0;

  if (faultCode == 1) {
    faultSig = 0.0;
  } else if (faultCode == 2) {
    if (isBulb) {
      float bIdx = floor(seqPhase * bulbCount + 0.5);
      float bh = hash11(bIdx * 17.31 + faultSeed * 113.7);
      if (bh < 0.34) {
        faultSig = 0.0;
      }
    } else if (isLanternRib) {
      float lIdx = floor(seqPhase * 4.0 + 0.5);
      float lh = hash11(lIdx * 19.7 + faultSeed * 71.3);
      if (lh < 0.42) {
        faultSig = 0.0;
      }
    } else {
      faultSig = 1.0 - evalSegmentFaultMask(seqPhase, faultSeed, 0.36);
    }
  } else if (faultCode == 3) {
    if (isBulb) {
      float bIdx = floor(seqPhase * bulbCount + 0.5);
      float bh = hash11(bIdx * 23.17 + faultSeed * 97.3);
      if (bh < 0.32) {
        faultSig = animEnabled > 0.5 ? evalBrokenBlink(t, fract(faultSeed + bh * 3.7), speed) : 0.16;
      }
    } else if (isLanternRib) {
      float lIdx = floor(seqPhase * 4.0 + 0.5);
      float lh = hash11(lIdx * 13.7 + faultSeed * 53.1);
      if (lh < 0.52) {
        faultSig = animEnabled > 0.5 ? evalBrokenBlink(t, fract(faultSeed + lh * 2.1), speed) : 0.22;
      }
    } else {
      float blinkVal = animEnabled > 0.5 ? evalBrokenBlink(t, faultSeed, speed) : 0.18;
      if (faultSeed < 0.52) {
        float segMask = evalSegmentFaultMask(seqPhase, fract(faultSeed * 1.93), 0.44);
        faultSig = mix(1.0, blinkVal, segMask);
      } else {
        faultSig = blinkVal;
      }
    }
  } else if (faultCode == 4) {
    if (isBulb) {
      float bIdx = floor(seqPhase * bulbCount + 0.5);
      float bh = hash11(bIdx * 31.41 + faultSeed * 83.9);
      if (bh < 0.22) {
        faultSig = 0.0;
      } else if (bh < 0.44) {
        faultSig = animEnabled > 0.5 ? evalBrokenBlink(t, fract(faultSeed + bh * 5.3), speed) : 0.16;
      }
    } else {
      float deadMask = evalSegmentFaultMask(seqPhase, faultSeed, 0.26);
      float blinkMask = evalSegmentFaultMask(seqPhase, fract(faultSeed + 0.52), 0.30);
      float blinkVal = animEnabled > 0.5 ? evalBrokenBlink(t, fract(faultSeed + 0.41), speed) : 0.18;
      faultSig = (1.0 - deadMask) * mix(1.0, blinkVal, blinkMask);
    }
  }

  // Element-level staggered ignition/shutdown during Dark <-> Bright transitions
  float elemSwitch = evalElementSwitchPower(
    elemId,
    uThemeSwitch.z,
    uThemeSwitch.w,
    uThemeSwitch.x,
    uThemeSwitch.y
  );
  float totalSig = faultSig * elemSwitch;

  float faultLit = clamp(totalSig, 0.0, 1.0);
  float strikeFlash = max(totalSig - 1.0, 0.0);

  // Physical filament / gas color shift during brownout, broken blink, & element-level switch-on/off
  vec3 faultTint = tintColor;
  float faultBlend = faultLit;
  if (faultCode >= 3 || uThemeSwitch.x >= 0.0) {
    if (isBulb && !isLedBulb) {
      faultBlend = safePow(faultLit, 0.72);
      float emberMask = smoothstep(0.02, 0.28, faultLit) * (1.0 - smoothstep(0.45, 0.92, faultLit));
      faultTint = mix(faultTint, vec3(1.0, 0.34, 0.05), emberMask * 0.78);
    } else if (!isBulb) {
      // Weak-current neon gas glows slightly cooler/paler before full ionization
      float brownMask = smoothstep(0.05, 0.32, faultLit) * (1.0 - smoothstep(0.45, 0.88, faultLit));
      faultTint = mix(faultTint, faultTint * 0.72 + vec3(0.10, 0.11, 0.18), brownMask * 0.45);
    }
  }
  if (gSpark > 0.001) {
    faultTint = mix(faultTint, gSparkCol, gSpark * 0.65);
  }

  float hotCoreMix = isBulb
    ? clamp(core * (isLedBulb ? 0.82 : 0.88) * smoothstep(0.35, 1.35, showGain) + strikeFlash * 0.85, 0.0, 0.98)
    : clamp(core * 0.74 * smoothstep(0.25, 1.15, showGain) + strikeFlash * 0.95, 0.0, 0.99);
  vec3 hotCoreCol = (isBulb && !isLedBulb) ? vec3(1.0, 0.97, 0.86) : vec3(1.0, 0.99, 1.0);

  vec3 plasma = mix(faultTint * 1.15, hotCoreCol, hotCoreMix);
  vec3 litTube = (plasma + faultTint * (rim * 0.26)) * clamp(totalPower + strikeFlash * 0.95, 0.14, 2.0)
    + hotCoreCol * (strikeFlash * 0.62);
  vec3 deadGlass = mix(vec3(0.055, 0.06, 0.085), vColor * 0.16, 0.38)
    + vec3(0.09, 0.105, 0.145) * safePow(1.0 - ndotv, 2.2);
  vec3 unlitGlass = mix(deadGlass, daylightGlass, envBrightT);
  vec3 tubeSurface = mix(unlitGlass, clamp(litTube, 0.0, 1.0), faultBlend);
  vec3 finalCol = mix(uSkyColor, tubeSurface, fogVis);

  float bulbBloomBoost = isBulb ? 1.24 : 1.0;
  float emFaultGain = faultBlend * faultBlend + strikeFlash * 1.35;
  vec3 emCol = mix(faultTint, hotCoreCol, clamp(strikeFlash * 0.55, 0.0, 0.5))
    * (uParams.x * totalPower * emFaultGain * bulbBloomBoost * (0.76 + 0.58 * core) * fogVis);
  outColor = vec4(finalCol, fade);
  outEmissive = vec4(emCol, fade);
}
`,ae=`#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;
layout(location = 3) in float aLayer;

uniform mat4 uViewProj;
uniform float uPoseZ;
uniform vec4 uStageParams;
uniform vec4 uAnchorWorld;
uniform float uIsSide;
uniform float uSide;

out vec2 vUv;
out float vLayer;
out float vRelZ;
${C}
void main() {
  float relZ;
  gl_Position = projectLocal3DSignVertex(aPos, relZ);
  vUv = aUv;
  vLayer = aLayer;
  vRelZ = relZ;
}
`,oe=`#version 300 es
precision highp float;

uniform sampler2D uReliefTex;
uniform sampler2D uEmissiveTex;
uniform vec3 uSkyColor;
uniform vec2 uFogRange;
uniform vec4 uParams;
uniform vec4 uAnimA;
uniform vec4 uAnimB;
uniform float uIsBright;
uniform vec4 uThemeSwitch;
uniform vec4 uGlitch;

in vec2 vUv;
in float vLayer;
in float vRelZ;

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outEmissive;
${M}
void main() {
  vec2 gUvR;
  vec2 gUvG;
  vec2 gUvB;
  vec3 gTint;
  float gMix;
  float gDim;
  bool hasSignGlitch = uGlitch.x > 0.001;
  evalSignGlitch(vUv, uGlitch, gUvR, gUvG, gUvB, gTint, gMix, gDim);

  vec4 relSample = texture(uReliefTex, hasSignGlitch ? gUvG : vUv);
  if (relSample.a < uParams.z) {
    discard;
  }
  if (hasSignGlitch) {
    vec3 splitRel = vec3(
      texture(uReliefTex, gUvR).r,
      relSample.g,
      texture(uReliefTex, gUvB).b
    );
    relSample.rgb = clamp(mix(splitRel * gDim, gTint, gMix), 0.0, 1.0);
  }

  float fogVis = safePow(1.0 - smoothstep(uFogRange.x, uFogRange.y, vRelZ), 1.35);
  float fade = uParams.y;
  float outAlpha = relSample.a * fade;

  float layerShade = mix(0.70, 1.0, vLayer);
  vec3 pastelLit = relSample.rgb * mix(0.90, 1.0, vLayer);

  // Fast path when settled in Bright Mode (strictly zero emission unless brief sign-local glitch spark)
  if (uThemeSwitch.x < 0.0 && uThemeSwitch.y < 0.5) {
    vec3 finalCol = mix(uSkyColor, clamp(pastelLit, 0.0, 1.0), fogVis);
    outColor = vec4(finalCol, outAlpha);
    outEmissive = vec4(hasSignGlitch ? (gTint * (gMix * 0.35 * fogVis)) : vec3(0.0), outAlpha);
    return;
  }

  float showGain = 1.0;
  float t = uAnimA.x;
  float speed = uAnimA.w;
  float animEnabled = uAnimB.x;
  if (animEnabled > 0.5) {
    int style = int(uAnimA.y + 0.5);
    float phase0 = uAnimA.z;

    if (style == 1 || style == 2) {
      float swell = 0.5 + 0.5 * sin(t * (speed * 2.4) + phase0);
      showGain = mix(0.84, 1.24, swell);
    } else if (style == 3) {
      showGain = evalCascadeLevel(vUv.y, t, phase0, speed);
    } else if (style == 4) {
      float swell = 0.5 + 0.5 * sin(t * (speed * 3.1) + phase0);
      showGain = mix(0.76, 1.34, swell);
    } else if (style == 5) {
      float iconMask = 1.0 - smoothstep(0.24, 0.34, vUv.y);
      float iconPulse = mix(0.54, 1.44, 0.5 + 0.5 * sin(t * (speed * 3.4) + phase0 + 1.57));
      float sheen = mix(0.84, 1.22, 0.5 + 0.5 * sin(t * (speed * 2.2) - vUv.y * 4.0 + phase0));
      showGain = mix(sheen, iconPulse, iconMask);
    } else if (style == 6) {
      float breath = 0.5 + 0.5 * sin(t * (speed * 2.5) + phase0);
      showGain = mix(0.74, 1.30, breath);
    } else if (style == 7) {
      showGain = evalVintageBuzz(t, phase0, speed);
    }
  }

  int faultCode = int(uAnimB.z + 0.5);
  float faultSeed = uAnimB.w;
  float faultSig = 1.0;
  if (faultCode == 1) {
    faultSig = 0.0;
  } else if (faultCode == 2) {
    float deadBand = evalBandFaultMask(vUv.y, 0.18 + faultSeed * 0.64, 0.14);
    faultSig = 1.0 - deadBand;
  } else if (faultCode == 3) {
    float blinkVal = animEnabled > 0.5 ? evalBrokenBlink(t, faultSeed, speed) : 0.18;
    if (faultSeed < 0.55) {
      float blinkBand = evalBandFaultMask(vUv.y, 0.20 + fract(faultSeed * 2.13) * 0.60, 0.16);
      faultSig = mix(1.0, blinkVal, blinkBand);
    } else {
      faultSig = blinkVal;
    }
  } else if (faultCode == 4) {
    float deadBand = evalBandFaultMask(vUv.y, 0.18 + faultSeed * 0.34, 0.12);
    float blinkBand = evalBandFaultMask(vUv.y, 0.56 + fract(faultSeed * 2.91) * 0.28, 0.14);
    float blinkVal = animEnabled > 0.5 ? evalBrokenBlink(t, fract(faultSeed + 0.43), speed) : 0.18;
    faultSig = (1.0 - deadBand) * mix(1.0, blinkVal, blinkBand);
  }

  // Element-level staggered ignition/shutdown per kanji / typography block on raised neon letters
  vec2 charCell = floor(vUv * vec2(3.0, 6.0));
  float charElemId = charCell.x + charCell.y * 4.0 + 60.0;
  float elemSwitch = evalElementSwitchPower(
    charElemId,
    uThemeSwitch.z,
    uThemeSwitch.w,
    uThemeSwitch.x,
    uThemeSwitch.y
  );
  float totalSig = faultSig * elemSwitch;

  float faultLit = clamp(totalSig, 0.0, 1.0);
  float strikeFlash = max(totalSig - 1.0, 0.0);

  vec4 emSample;
  if (hasSignGlitch) {
    emSample = vec4(
      texture(uEmissiveTex, gUvR).r,
      texture(uEmissiveTex, gUvG).g,
      texture(uEmissiveTex, gUvB).b,
      1.0
    );
    emSample.rgb = clamp(mix(emSample.rgb * gDim, gTint * 1.15, gMix), 0.0, 1.25);
  } else {
    emSample = texture(uEmissiveTex, vUv);
  }

  float colorGain = clamp(mix(0.32, 1.22, clamp(showGain * 0.85, 0.0, 1.15)), 0.30, 1.28);
  vec3 litRel = clamp(
    relSample.rgb * (layerShade * colorGain)
      + emSample.rgb * ((uParams.w - 1.0) * 0.6)
      + vec3(strikeFlash * 0.52),
    0.0,
    1.0
  );
  vec3 deadRel = mix(relSample.rgb * (0.14 * layerShade), clamp(pastelLit, 0.0, 1.0), clamp(uIsBright, 0.0, 1.0));
  vec3 surfaceRel = mix(deadRel, litRel, faultLit);
  vec3 finalCol = mix(uSkyColor, surfaceRel, fogVis);
  vec3 emRgb = emSample.rgb * (uParams.x * showGain * (faultLit * faultLit + strikeFlash * 1.25) * layerShade * fogVis);
  outColor = vec4(finalCol, outAlpha);
  outEmissive = vec4(emRgb, outAlpha);
}
`;function ce(e,t){if(e===null)throw new Error(`Failed to allocate WebGL2 ${t}`);return e}function ue(e){return e}const te=`#version 300 es
precision highp float;

layout(location = 0) in vec3 aUnitPos;
layout(location = 1) in float aFaceType;
layout(location = 2) in float aInstSide;
layout(location = 3) in vec3 aInstBoxMin;
layout(location = 4) in vec3 aInstBoxSize;
layout(location = 5) in float aInstAlpha;

uniform mat4 uViewProj;
uniform float uPoseZ;
uniform vec4 uStageParams;

out float vFaceType;
out float vRelZ;
out vec3 vWorldPos;
out vec3 vNormal;
out float vAlpha;
out vec3 vLocalSize;
out vec3 vLocalCoord;
out float vBuildingSeed;
${y}
void main() {
  vec3 rawPos = aInstBoxMin + aUnitPos * aInstBoxSize;
  float relZ = rawPos.z - uPoseZ;
  vec4 sp = evalRoadSpine(relZ, aInstSide);
  float lateral = rawPos.x + stageCurveOffsetX(relZ, aInstSide, sp.z);
  vec3 worldPos = vec3(
    sp.x + lateral * sp.z,
    rawPos.y,
    uPoseZ + sp.y - lateral * sp.w
  );
  gl_Position = uViewProj * vec4(worldPos, 1.0);
  vFaceType = aFaceType;
  vRelZ = relZ;
  vWorldPos = worldPos;
  vAlpha = aInstAlpha;
  vLocalSize = aInstBoxSize;
  vLocalCoord = aUnitPos * aInstBoxSize;
  vBuildingSeed = (aInstBoxMin.z + aInstBoxSize.z) * 0.37 + aInstSide * 19.3;

  vec3 localNormal;
  int fIdx = int(aFaceType + 0.5);
  if (fIdx == 0) {
    localNormal = aUnitPos.z < 0.5 ? vec3(0.0, 0.0, -1.0) : vec3(0.0, 0.0, 1.0);
  } else if (fIdx == 1) {
    localNormal = aUnitPos.x < 0.5 ? vec3(-1.0, 0.0, 0.0) : vec3(1.0, 0.0, 0.0);
  } else {
    localNormal = aUnitPos.y > 0.5 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, -1.0, 0.0);
  }
  vNormal = vec3(
    localNormal.x * sp.z + localNormal.z * sp.w,
    localNormal.y,
    -localNormal.x * sp.w + localNormal.z * sp.z
  );
}
`,le=`#version 300 es
precision highp float;

uniform vec3 uFaceColors[3];
uniform vec3 uSkyColor;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform int uLightCount;
uniform vec4 uLightPos[${g}];
uniform vec4 uLightColor[${g}];
uniform float uAnimeMode;

in float vFaceType;
in float vRelZ;
in vec3 vWorldPos;
in vec3 vNormal;
in float vAlpha;
in vec3 vLocalSize;
in vec3 vLocalCoord;
in float vBuildingSeed;

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outEmissive;
${d}
float bldgHash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  int idx = int(vFaceType + 0.5);
  vec3 base = idx == 0 ? uFaceColors[0] : (idx == 1 ? uFaceColors[1] : uFaceColors[2]);
  float fogVis = safePow(1.0 - smoothstep(uFogRange.x, uFogRange.y, vRelZ), 1.35);

  vec3 refl = vec3(0.0);
  if (uLightCount > 0) {
    vec3 N = safeNormalize(vNormal, vec3(0.0, 0.0, -1.0));
    vec3 V = safeNormalize(uCamPos - vWorldPos, vec3(0.0, 0.0, -1.0));
    for (int i = 0; i < ${g}; i++) {
      if (i >= uLightCount) break;
      vec4 lp = uLightPos[i];
      vec4 lc = uLightColor[i];
      vec3 toLight = lp.xyz - vWorldPos;
      float dist = length(toLight);
      float rad = max(lp.w, 0.5);
      vec3 L = safeNormalize(toLight, vec3(0.0, 0.0, -1.0));
      float wrap = clamp((dot(N, L) + 0.35) / 1.35, 0.0, 1.0);
      vec3 H = safeNormalize(L + V, N);
      float spec = safePow(clamp(dot(N, H), 0.0, 1.0), 18.0) * 0.35;
      float atten = 1.0 / (1.0 + (dist * dist) / (rad * rad * 0.22));
      float cutoff = 1.0 - smoothstep(rad * 0.65, rad * 1.45, dist);
      refl += lc.rgb * (lc.a * atten * cutoff * (wrap * 0.14 + spec * 0.12));
    }
    refl = refl / (vec3(1.0) + refl * 1.2);
  }

  // Standard & CRT modes: 100% preserved original building shading
  if (uAnimeMode < 0.5) {
    vec3 col = mix(uSkyColor, clamp(base + refl, 0.0, 1.0), fogVis);
    outColor = vec4(col, vAlpha);
    outEmissive = vec4(0.0, 0.0, 0.0, vAlpha);
    return;
  }

  // Japanese Anime mode: cel-stepped neon reflections + hand-painted architectural slabs & windows
  float reflLuma = dot(refl, vec3(0.2126, 0.7152, 0.0722));
  if (reflLuma > 0.002) {
    float celB1 = smoothstep(0.03, 0.065, reflLuma) * 0.28;
    float celB2 = smoothstep(0.14, 0.20, reflLuma) * 0.34;
    float celB3 = smoothstep(0.32, 0.42, reflLuma) * 0.46;
    float steppedRefl = celB1 + celB2 + celB3;
    refl = refl * (steppedRefl / max(reflLuma, 0.002)) * 1.16;
  }

  bool isBrightAnime = uSkyColor.r > 0.5;
  vec3 wallCol;
  if (isBrightAnime) {
    wallCol = idx == 0
      ? vec3(0.98, 0.94, 0.87)
      : (idx == 1 ? vec3(0.70, 0.78, 0.93) : vec3(0.60, 0.68, 0.85));
  } else {
    wallCol = idx == 0
      ? vec3(0.075, 0.095, 0.19)
      : (idx == 1 ? vec3(0.11, 0.145, 0.27) : vec3(0.095, 0.125, 0.235));
  }

  // Subtle vertical hand-painted architectural shading
  float hRatio = clamp(vLocalCoord.y / max(vLocalSize.y, 1.0), 0.0, 1.0);
  if (isBrightAnime) {
    wallCol *= mix(0.91, 1.04, smoothstep(0.15, 0.92, hRatio));
  } else {
    wallCol *= mix(0.84, 1.12, smoothstep(0.12, 0.95, hRatio));
  }

  vec3 animeEmissive = vec3(0.0);

  if (idx == 0 || idx == 1) {
    float wallU = idx == 0 ? vLocalCoord.x : (vLocalSize.z - vLocalCoord.z);
    float wallW = idx == 0 ? vLocalSize.x : vLocalSize.z;
    float wallV = vLocalCoord.y;
    float wallH = vLocalSize.y;

    // Concrete horizontal floor slabs every 2.6 world units in Y
    float floorFrac = fract(wallV / 2.6);
    float slabShadow = 1.0 - smoothstep(0.0, 0.055, floorFrac);
    float slabLedge = smoothstep(0.045, 0.075, floorFrac) * (1.0 - smoothstep(0.075, 0.125, floorFrac));
    float parapetBand = smoothstep(wallH - 0.95, wallH - 0.85, wallV);

    if (isBrightAnime) {
      wallCol = mix(wallCol, wallCol * vec3(0.74, 0.78, 0.88), slabShadow * 0.62);
      wallCol = mix(wallCol, vec3(1.0, 0.98, 0.94), slabLedge * (idx == 0 ? 0.45 : 0.24));
      wallCol = mix(wallCol, wallCol * vec3(0.88, 0.90, 0.96), parapetBand * 0.45);
    } else {
      wallCol = mix(wallCol, wallCol * 0.52, slabShadow * 0.70);
      wallCol = mix(wallCol, wallCol * 1.28 + vec3(0.015, 0.02, 0.04), slabLedge * 0.55);
      wallCol = mix(wallCol, wallCol * 1.16, parapetBand * 0.45);
    }

    // Crisp recessed anime window grid (cellW = 1.15, cellH = 2.6) away from building corners/roof
    const float cellW = 1.15;
    const float cellH = 2.6;
    float colIdx = floor(wallU / cellW);
    float rowIdx = floor(wallV / cellH);
    bool inWinRegion =
      wallU > 0.45 &&
      wallU < (wallW - 0.45) &&
      wallV > 1.8 &&
      wallV < (wallH - 1.15);

    if (inWinRegion) {
      float fx = fract(wallU / cellW);
      float fy = fract(wallV / cellH);

      bool inFrame = fx > 0.12 && fx < 0.88 && fy > 0.18 && fy < 0.84;
      bool inGlass = fx > 0.17 && fx < 0.83 && fy > 0.23 && fy < 0.79;
      bool isSill = fx > 0.10 && fx < 0.90 && fy > 0.13 && fy <= 0.18;

      if (isSill) {
        wallCol = isBrightAnime
          ? mix(wallCol, vec3(1.0, 0.97, 0.92), 0.52)
          : mix(wallCol, wallCol * 1.32 + vec3(0.02, 0.025, 0.05), 0.48);
      } else if (inFrame) {
        vec3 mullionCol = isBrightAnime ? vec3(0.16, 0.20, 0.34) : vec3(0.025, 0.032, 0.072);
        if (!inGlass) {
          wallCol = mullionCol;
        } else {
          vec2 winUv = vec2((fx - 0.17) / 0.66, (fy - 0.23) / 0.56);
          bool isMullionBar = abs(winUv.x - 0.5) < 0.042 || abs(winUv.y - 0.46) < 0.042;

          if (isBrightAnime) {
            if (isMullionBar) {
              wallCol = mullionCol;
            } else {
              // Painted sky-reflecting blue glass with top recess shadow & crisp diagonal anime reflection slash
              vec3 glassBot = idx == 0 ? vec3(0.64, 0.85, 0.99) : vec3(0.46, 0.70, 0.94);
              vec3 glassTop = idx == 0 ? vec3(0.28, 0.54, 0.88) : vec3(0.20, 0.40, 0.74);
              vec3 glassCol = mix(glassBot, glassTop, smoothstep(0.05, 0.95, winUv.y));

              // Crisp diagonal Shinkai/Ghibli glass specular slashes
              float diag = winUv.x * 0.72 + winUv.y * 0.52;
              float slash1 = smoothstep(0.42, 0.45, diag) * (1.0 - smoothstep(0.56, 0.59, diag));
              float slash2 = smoothstep(0.64, 0.66, diag) * (1.0 - smoothstep(0.70, 0.72, diag));
              float slash = clamp(slash1 * 0.82 + slash2 * 0.52, 0.0, 1.0);
              glassCol = mix(glassCol, vec3(0.96, 0.99, 1.0), slash);

              // Recessed upper lintel shadow inside the glass pane
              float recessShadow = smoothstep(0.82, 0.98, winUv.y);
              wallCol = mix(glassCol, vec3(0.16, 0.24, 0.44), recessShadow * 0.55);
            }
          } else {
            // Dark Anime: deep window recesses with ~30% glowing tungsten/cyan windows & venetian blinds
            float seedCell = floor(vBuildingSeed * 13.0);
            float winHash = bldgHash12(vec2(colIdx + seedCell, rowIdx + float(idx) * 31.0));
            float winTone = bldgHash12(vec2(colIdx * 3.7 + seedCell * 0.5, rowIdx * 5.3 + 11.7));

            if (isMullionBar) {
              wallCol = mullionCol;
            } else if (winHash < 0.30) {
              vec3 warmAmber = vec3(1.0, 0.78, 0.42);
              vec3 coolCyan = vec3(0.58, 0.92, 1.0);
              vec3 winColor = winTone < 0.68 ? warmAmber : coolCyan;

              // Subtle venetian-blind stripes & interior warm depth gradient
              float blindSlat = 0.76 + 0.24 * smoothstep(0.32, 0.62, fract(winUv.y * 7.0));
              float halfBlind = winTone > 0.42 ? mix(1.0, 0.58, smoothstep(0.52, 0.58, winUv.y)) : 1.0;
              float vGrad = mix(0.84, 1.08, 1.0 - winUv.y * 0.55);
              float lumScale = (0.82 + 0.24 * fract(winTone * 7.3)) * blindSlat * halfBlind * vGrad;

              vec3 winGlow = winColor * lumScale;
              wallCol = clamp(winGlow, 0.0, 1.0);
              animeEmissive = winGlow * (0.42 * fogVis);
            } else {
              // Unlit recessed dark night glass with faint diagonal twilight sky reflection
              vec3 darkGlass = vec3(0.03, 0.04, 0.09);
              float diag = winUv.x * 0.72 + winUv.y * 0.52;
              float faintSlash = smoothstep(0.46, 0.49, diag) * (1.0 - smoothstep(0.56, 0.59, diag));
              wallCol = darkGlass + vec3(0.035, 0.05, 0.11) * faintSlash;
            }
          }
        }
      }
    }
  }

  vec3 col = mix(uSkyColor, clamp(wallCol + refl, 0.0, 1.0), fogVis);
  outColor = vec4(col, vAlpha);
  outEmissive = vec4(animeEmissive, vAlpha);
}
`,ie=`#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in float aSide;

uniform mat4 uViewProj;
uniform float uPoseZ;
uniform vec4 uStageParams;

out float vRelZ;
out vec3 vWorldPos;
${y}
void main() {
  float relZ = aPos.z - uPoseZ;
  vec4 sp = evalRoadSpine(relZ, aSide);
  float lateral = aPos.x + stageCurveOffsetX(relZ, aSide, sp.z);
  vec3 worldPos = vec3(
    sp.x + lateral * sp.z,
    aPos.y,
    uPoseZ + sp.y - lateral * sp.w
  );
  gl_Position = uViewProj * vec4(worldPos, 1.0);
  vRelZ = relZ;
  vWorldPos = worldPos;
}
`,se=`#version 300 es
precision highp float;

uniform vec4 uLineColor;
uniform vec2 uFogRange;
uniform int uLightCount;
uniform vec4 uLightPos[${g}];
uniform vec4 uLightColor[${g}];

in float vRelZ;
in vec3 vWorldPos;

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outEmissive;
${d}
void main() {
  float fogVis = safePow(1.0 - smoothstep(uFogRange.x, uFogRange.y, vRelZ), 1.35);
  float alpha = uLineColor.a * fogVis;
  if (alpha < 0.004) {
    discard;
  }

  vec3 lineRgb = uLineColor.rgb;
  if (uLightCount > 0) {
    vec3 rimTint = vec3(0.0);
    for (int i = 0; i < ${g}; i++) {
      if (i >= uLightCount) break;
      vec4 lp = uLightPos[i];
      vec4 lc = uLightColor[i];
      float dist = length(lp.xyz - vWorldPos);
      float rad = max(lp.w, 0.5);
      float atten = 1.0 / (1.0 + (dist * dist) / (rad * rad * 0.20));
      float cutoff = 1.0 - smoothstep(rad * 0.60, rad * 1.35, dist);
      rimTint += lc.rgb * (lc.a * atten * cutoff * 0.28);
    }
    rimTint = rimTint / (vec3(1.0) + rimTint * 1.4);
    lineRgb = clamp(lineRgb + rimTint, 0.0, 1.0);
  }

  outColor = vec4(lineRgb, alpha);
  outEmissive = vec4(0.0, 0.0, 0.0, 0.0);
}
`,re=`#version 300 es
precision highp float;

uniform float uIsBright;
uniform float uTime;
uniform float uReducedMotion;
uniform vec2 uCamAngles;

in vec2 vUv;

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outEmissive;
${d}
float skyHash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float skyValueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = skyHash12(i);
  float b = skyHash12(i + vec2(1.0, 0.0));
  float c = skyHash12(i + vec2(0.0, 1.0));
  float d = skyHash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float skyFbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.52;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    sum += amp * skyValueNoise(p);
    p = rot * p * 2.04 + vec2(13.7, 9.2);
    amp *= 0.50;
  }
  return sum;
}

float animeCumulusDensity(vec2 p, float yNorm) {
  vec2 warp = vec2(skyFbm(p * 0.65 + vec2(4.2, 1.7)), skyFbm(p * 0.65 + vec2(9.1, 6.3))) - 0.5;
  float base = skyFbm(p + warp * 0.72);
  float arch = smoothstep(0.18, 0.42, yNorm) * (1.0 - smoothstep(0.68, 0.96, yNorm));
  float tower = smoothstep(0.32, 0.78, base) * arch;
  float detail = skyValueNoise(p * 2.4 + warp * 0.9) * 0.22 * arch;
  return base * (0.48 + 0.72 * arch) + tower * 0.28 + detail - 0.16;
}

float diamondGlint(vec2 uv, vec2 center, float size, float twinkle) {
  vec2 d = (uv - center) / max(size, 1e-4);
  float adx = abs(d.x);
  float ady = abs(d.y);
  float core = exp(-(d.x * d.x + d.y * d.y) * 9.5);
  float rayH = exp(-ady * 14.0) * exp(-adx * 2.4);
  float rayV = exp(-adx * 14.0) * exp(-ady * 2.4);
  return clamp((core * 1.15 + (rayH + rayV) * 0.68) * twinkle, 0.0, 1.4);
}

void main() {
  float animT = uReducedMotion > 0.5 ? 0.0 : uTime;
  float ySky = clamp(vUv.y - (uCamAngles.y - 0.183) * 0.36, 0.0, 1.0);
  float parallaxX = uCamAngles.x * 0.55;

  if (uIsBright > 0.5) {
    // Iconic Makoto Shinkai daylight gradient: cerulean zenith -> bright azure mid -> sunlit peach-gold horizon
    vec3 horizonCol = vec3(1.0, 0.90, 0.77);
    vec3 midCol = vec3(0.46, 0.78, 0.99);
    vec3 zenithCol = vec3(0.14, 0.44, 0.90);

    vec3 skyCol = mix(horizonCol, midCol, smoothstep(0.16, 0.56, ySky));
    skyCol = mix(skyCol, zenithCol, smoothstep(0.52, 0.98, ySky));

    // Luminous sunlit horizon halo
    vec2 sunPos = vec2(0.44 - parallaxX * 0.18, 0.38);
    float sunDist = length((vUv - sunPos) * vec2(1.15, 1.65));
    skyCol += vec3(1.0, 0.94, 0.80) * exp(-sunDist * 3.4) * 0.22;

    // Layered cel-shaded cumulus clouds (3 crisp smooth-stepped anime cel bands)
    vec2 cloudP = vec2((vUv.x - 0.5) * 2.55 + parallaxX + animT * 0.014, (ySky - 0.22) * 2.15);
    float cDens = animeCumulusDensity(cloudP, ySky);
    float cLit = animeCumulusDensity(cloudP + vec2(-0.11, 0.14), ySky + 0.045);

    float cloudAlpha = smoothstep(0.42, 0.48, cDens) * smoothstep(0.16, 0.34, ySky);
    float lightDiff = (cDens - cLit) * 2.6 + (ySky - 0.42) * 0.85;

    float bandMid = smoothstep(-0.10, 0.02, lightDiff);
    float bandCrest = smoothstep(0.16, 0.28, lightDiff);
    vec3 cloudShadow = vec3(0.55, 0.68, 0.88);
    vec3 cloudMid = vec3(0.99, 0.95, 0.89);
    vec3 cloudCrest = vec3(1.0, 0.995, 0.98);
    vec3 cloudCol = mix(cloudShadow, cloudMid, bandMid);
    cloudCol = mix(cloudCol, cloudCrest, bandCrest);

    float rimMask = smoothstep(0.46, 0.54, cDens) * (1.0 - smoothstep(0.56, 0.72, cDens)) * bandCrest;
    cloudCol = mix(cloudCol, vec3(1.0, 0.96, 0.88), rimMask * 0.55);

    // High airy cirrus wisps
    vec2 cirrusP = vec2((vUv.x - 0.5) * 3.2 + parallaxX * 0.6 + animT * 0.008, ySky * 5.8);
    float cirrus = smoothstep(0.58, 0.72, skyFbm(cirrusP)) * smoothstep(0.58, 0.88, ySky) * 0.34;
    skyCol = mix(skyCol, vec3(0.95, 0.98, 1.0), cirrus);

    float horizonFade = smoothstep(0.14, 0.36, ySky);
    skyCol = mix(skyCol, cloudCol, cloudAlpha * (0.28 + 0.72 * horizonFade));

    float bottomMist = 1.0 - smoothstep(0.0, 0.26, ySky);
    skyCol = mix(skyCol, vec3(0.93, 0.92, 0.93), bottomMist * 0.45);

    outColor = vec4(clamp(skyCol, 0.0, 1.0), 1.0);
    outEmissive = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  // Iconic Akira / Your Name Tokyo night sky:
  // midnight cobalt zenith -> Prussian indigo -> warm violet-magenta Tokyo light-pollution haze + faint amber street glow
  vec3 nightZenith = vec3(0.03, 0.05, 0.16);
  vec3 nightIndigo = vec3(0.09, 0.12, 0.30);
  vec3 tokyoHaze = vec3(0.24, 0.12, 0.32);

  vec3 skyCol = mix(tokyoHaze, nightIndigo, smoothstep(0.18, 0.56, ySky));
  skyCol = mix(skyCol, nightZenith, smoothstep(0.52, 0.98, ySky));

  float amberGlow = exp(-ySky * 6.2) * (0.65 + 0.35 * exp(-abs(vUv.x - 0.5) * 4.5));
  skyCol += vec3(0.19, 0.085, 0.055) * amberGlow;

  // Soft backlit twilight-night cloud wisps
  vec2 nCloudP = vec2((vUv.x - 0.5) * 2.8 + parallaxX * 0.7 + animT * 0.010, ySky * 3.8);
  float nCloud = skyFbm(nCloudP);
  float nCloudBelow = skyFbm(nCloudP + vec2(0.0, -0.14));
  float nMask = smoothstep(0.49, 0.62, nCloud) * smoothstep(0.22, 0.44, ySky) * (1.0 - smoothstep(0.76, 0.96, ySky));
  float underRim = smoothstep(0.02, 0.16, nCloud - nCloudBelow);
  vec3 nCloudCol = mix(vec3(0.055, 0.065, 0.18), vec3(0.32, 0.17, 0.40), underRim * (1.0 - ySky * 0.65));
  skyCol = mix(skyCol, nCloudCol, nMask * 0.58);

  // Subtle crisp pinpoint anime stars & 3 tiny 4-point diamond glints in upper sky
  float starZone = smoothstep(0.44, 0.76, ySky) * (1.0 - nMask * 0.75);
  if (starZone > 0.01) {
    vec2 starGrid = vec2(vUv.x + parallaxX * 0.18, ySky) * vec2(110.0, 68.0);
    vec2 sCell = floor(starGrid);
    vec2 sLocal = fract(starGrid);
    float sRand = skyHash12(sCell);
    if (sRand > 0.935) {
      vec2 sOff = vec2(skyHash12(sCell + 17.3), skyHash12(sCell + 43.7)) * 0.64 + 0.18;
      float sDist = length(sLocal - sOff);
      float sCore = 1.0 - smoothstep(0.03, 0.14, sDist);
      float sTwinkle = uReducedMotion > 0.5
        ? 0.85
        : (0.68 + 0.32 * sin(animT * (1.6 + fract(sRand * 37.0) * 1.4) + sRand * 62.8));
      vec3 sTint = mix(vec3(0.78, 0.88, 1.0), vec3(1.0, 0.93, 0.82), fract(sRand * 91.3));
      skyCol += sTint * (sCore * sTwinkle * starZone * 0.85);
    }

    vec2 glintUv = vec2(vUv.x + parallaxX * 0.16, ySky);
    float tw1 = uReducedMotion > 0.5 ? 0.92 : (0.75 + 0.25 * sin(animT * 1.8 + 0.7));
    float tw2 = uReducedMotion > 0.5 ? 0.88 : (0.72 + 0.28 * sin(animT * 2.1 + 2.6));
    float tw3 = uReducedMotion > 0.5 ? 0.85 : (0.76 + 0.24 * sin(animT * 1.5 + 4.4));

    float g1 = diamondGlint(glintUv, vec2(0.45, 0.84), 0.015, tw1);
    float g2 = diamondGlint(glintUv, vec2(0.57, 0.76), 0.012, tw2);
    float g3 = diamondGlint(glintUv, vec2(0.49, 0.67), 0.010, tw3);
    skyCol += (vec3(0.84, 0.94, 1.0) * g1 + vec3(1.0, 0.92, 0.82) * g2 + vec3(0.92, 0.86, 1.0) * g3)
      * starZone * 0.75;
  }

  outColor = vec4(clamp(skyCol, 0.0, 1.0), 1.0);
  outEmissive = vec4(0.0, 0.0, 0.0, 1.0);
}
`;function L(e,t,p){const o=e.createShader(t);if(!o)throw new Error("Failed to allocate WebGL2 shader");if(e.shaderSource(o,p),e.compileShader(o),!e.getShaderParameter(o,e.COMPILE_STATUS)){const h=e.getShaderInfoLog(o)??"Unknown shader compile error";throw e.deleteShader(o),new Error(`WebGL2 shader compilation failed: ${h}`)}return o}function v(e,t,p){const o=L(e,e.VERTEX_SHADER,t),h=L(e,e.FRAGMENT_SHADER,p),l=e.createProgram();if(!l)throw e.deleteShader(o),e.deleteShader(h),new Error("Failed to allocate WebGL2 program");if(e.attachShader(l,o),e.attachShader(l,h),e.linkProgram(l),e.deleteShader(o),e.deleteShader(h),!e.getProgramParameter(l,e.LINK_STATUS)){const k=e.getProgramInfoLog(l)??"Unknown program link error";throw e.deleteProgram(l),new Error(`WebGL2 program link failed: ${k}`)}return l}function a(e,t,p){const o=e.getUniformLocation(t,p);if(!o)throw new Error(`Missing required WebGL2 uniform "${p}"`);return o}function fe(e){const t=v(e,w,re),p={program:t,uIsBright:a(e,t,"uIsBright"),uTime:a(e,t,"uTime"),uReducedMotion:a(e,t,"uReducedMotion"),uCamAngles:a(e,t,"uCamAngles")},o=v(e,te,le),h={program:o,uViewProj:a(e,o,"uViewProj"),uPoseZ:a(e,o,"uPoseZ"),uStageParams:a(e,o,"uStageParams"),uRoadSpine:a(e,o,"uRoadSpine[0]"),uActiveFork:a(e,o,"uActiveFork"),uActiveForkFrame:a(e,o,"uActiveForkFrame"),uFaceColors:a(e,o,"uFaceColors[0]"),uSkyColor:a(e,o,"uSkyColor"),uFogRange:a(e,o,"uFogRange"),uCamPos:a(e,o,"uCamPos"),uLightCount:a(e,o,"uLightCount"),uLightPos:a(e,o,"uLightPos[0]"),uLightColor:a(e,o,"uLightColor[0]"),uAnimeMode:a(e,o,"uAnimeMode")},l=v(e,ie,se),k={program:l,uViewProj:a(e,l,"uViewProj"),uPoseZ:a(e,l,"uPoseZ"),uStageParams:a(e,l,"uStageParams"),uRoadSpine:a(e,l,"uRoadSpine[0]"),uActiveFork:a(e,l,"uActiveFork"),uActiveForkFrame:a(e,l,"uActiveForkFrame"),uLineColor:a(e,l,"uLineColor"),uFogRange:a(e,l,"uFogRange"),uLightCount:a(e,l,"uLightCount"),uLightPos:a(e,l,"uLightPos[0]"),uLightColor:a(e,l,"uLightColor[0]")},i=v(e,Y,$),P={program:i,uViewProj:a(e,i,"uViewProj"),uPoseZ:a(e,i,"uPoseZ"),uStageParams:a(e,i,"uStageParams"),uRoadSpine:a(e,i,"uRoadSpine[0]"),uActiveFork:a(e,i,"uActiveFork"),uActiveForkFrame:a(e,i,"uActiveForkFrame"),uAnchorWorld:a(e,i,"uAnchorWorld"),uIsSide:a(e,i,"uIsSide"),uSide:a(e,i,"uSide"),uSkyColor:a(e,i,"uSkyColor"),uSolidFillColor:a(e,i,"uSolidFillColor"),uFogRange:a(e,i,"uFogRange"),uNearFade:a(e,i,"uNearFade"),uFaceAnim:a(e,i,"uFaceAnim"),uFault:a(e,i,"uFault"),uThemeSwitch:a(e,i,"uThemeSwitch"),uGlitch:a(e,i,"uGlitch"),uColorTex:a(e,i,"uColorTex"),uEmissiveTex:a(e,i,"uEmissiveTex")};e.useProgram(i),e.uniform1i(P.uColorTex,0),e.uniform1i(P.uEmissiveTex,1);const f=v(e,K,Q),G={program:f,uViewProj:a(e,f,"uViewProj"),uPoseZ:a(e,f,"uPoseZ"),uStageParams:a(e,f,"uStageParams"),uRoadSpine:a(e,f,"uRoadSpine[0]"),uActiveFork:a(e,f,"uActiveFork"),uActiveForkFrame:a(e,f,"uActiveForkFrame"),uAnchorWorld:a(e,f,"uAnchorWorld"),uIsSide:a(e,f,"uIsSide"),uSide:a(e,f,"uSide"),uLineColor:a(e,f,"uLineColor"),uFogRange:a(e,f,"uFogRange"),uNearFade:a(e,f,"uNearFade")},r=v(e,J,ee),z={program:r,uViewProj:a(e,r,"uViewProj"),uPoseZ:a(e,r,"uPoseZ"),uStageParams:a(e,r,"uStageParams"),uRoadSpine:a(e,r,"uRoadSpine[0]"),uActiveFork:a(e,r,"uActiveFork"),uActiveForkFrame:a(e,r,"uActiveForkFrame"),uAnchorWorld:a(e,r,"uAnchorWorld"),uIsSide:a(e,r,"uIsSide"),uSide:a(e,r,"uSide"),uSkyColor:a(e,r,"uSkyColor"),uFogRange:a(e,r,"uFogRange"),uParams:a(e,r,"uParams"),uAnimA:a(e,r,"uAnimA"),uAnimB:a(e,r,"uAnimB"),uThemeSwitch:a(e,r,"uThemeSwitch"),uGlitch:a(e,r,"uGlitch")},s=v(e,ae,oe),R={program:s,uViewProj:a(e,s,"uViewProj"),uPoseZ:a(e,s,"uPoseZ"),uStageParams:a(e,s,"uStageParams"),uRoadSpine:a(e,s,"uRoadSpine[0]"),uActiveFork:a(e,s,"uActiveFork"),uActiveForkFrame:a(e,s,"uActiveForkFrame"),uAnchorWorld:a(e,s,"uAnchorWorld"),uIsSide:a(e,s,"uIsSide"),uSide:a(e,s,"uSide"),uSkyColor:a(e,s,"uSkyColor"),uFogRange:a(e,s,"uFogRange"),uParams:a(e,s,"uParams"),uAnimA:a(e,s,"uAnimA"),uAnimB:a(e,s,"uAnimB"),uIsBright:a(e,s,"uIsBright"),uThemeSwitch:a(e,s,"uThemeSwitch"),uGlitch:a(e,s,"uGlitch"),uReliefTex:a(e,s,"uReliefTex"),uEmissiveTex:a(e,s,"uEmissiveTex")};e.useProgram(s),e.uniform1i(R.uReliefTex,0),e.uniform1i(R.uEmissiveTex,1);const x=v(e,w,j),B={program:x,uTex:a(e,x,"uTex"),uSrcTexelSize:a(e,x,"uSrcTexelSize")};e.useProgram(x),e.uniform1i(B.uTex,0);const S=v(e,w,X),F={program:S,uTex:a(e,S,"uTex"),uStep:a(e,S,"uStep")};e.useProgram(S),e.uniform1i(F.uTex,0);const m=v(e,w,q),b={program:m,uSceneTex:a(e,m,"uSceneTex"),uBloomHalf:a(e,m,"uBloomHalf"),uBloomQuarter:a(e,m,"uBloomQuarter"),uBloomEighth:a(e,m,"uBloomEighth"),uGlowEnabled:a(e,m,"uGlowEnabled"),uDisplayStyle:a(e,m,"uDisplayStyle"),uIsBright:a(e,m,"uIsBright"),uTime:a(e,m,"uTime"),uResolution:a(e,m,"uResolution"),uReducedMotion:a(e,m,"uReducedMotion")};e.useProgram(m),e.uniform1i(b.uSceneTex,0),e.uniform1i(b.uBloomHalf,1),e.uniform1i(b.uBloomQuarter,2),e.uniform1i(b.uBloomEighth,3);const u=v(e,N,Z),U={program:u,uViewProj:a(e,u,"uViewProj"),uPoseZ:a(e,u,"uPoseZ"),uRoadSpine:a(e,u,"uRoadSpine"),uActiveFork:a(e,u,"uActiveFork"),uActiveForkFrame:a(e,u,"uActiveForkFrame"),uAnchor:a(e,u,"uAnchor"),uHoloTime:a(e,u,"uHoloTime"),uHoloTex:a(e,u,"uHoloTex"),uPrimaryCol:a(e,u,"uPrimaryCol"),uSecondaryCol:a(e,u,"uSecondaryCol"),uFogRange:a(e,u,"uFogRange"),uFade:a(e,u,"uFade")};e.useProgram(u),e.uniform1i(U.uHoloTex,0);const c=v(e,H,O),E={program:c,uViewProj:a(e,c,"uViewProj"),uPoseZ:a(e,c,"uPoseZ"),uStageParams:a(e,c,"uStageParams"),uRoadSpine:a(e,c,"uRoadSpine"),uActiveFork:a(e,c,"uActiveFork"),uActiveForkFrame:a(e,c,"uActiveForkFrame"),uAnchor:a(e,c,"uAnchor"),uCatParams:a(e,c,"uCatParams"),uCatTime:a(e,c,"uCatTime"),uFlee:a(e,c,"uFlee"),uSkyColor:a(e,c,"uSkyColor"),uFogRange:a(e,c,"uFogRange"),uCamPos:a(e,c,"uCamPos"),uStyle:a(e,c,"uStyle")},n=v(e,W,_),A={program:n,uViewProj:a(e,n,"uViewProj"),uPoseZ:a(e,n,"uPoseZ"),uStageParams:a(e,n,"uStageParams"),uRoadSpine:a(e,n,"uRoadSpine"),uActiveFork:a(e,n,"uActiveFork"),uActiveForkFrame:a(e,n,"uActiveForkFrame"),uAnchor:a(e,n,"uAnchor"),uPaperParams:a(e,n,"uPaperParams"),uPivot:a(e,n,"uPivot"),uPaperTime:a(e,n,"uPaperTime"),uFlee:a(e,n,"uFlee"),uSpriteTex:a(e,n,"uSpriteTex"),uSkyColor:a(e,n,"uSkyColor"),uFogRange:a(e,n,"uFogRange"),uStyle:a(e,n,"uStyle")};return e.useProgram(n),e.uniform1i(A.uSpriteTex,0),e.useProgram(null),{animeSky:p,building:h,line:k,signMesh:P,signOutline:G,tube:z,relief:R,holo3d:U,nekoCat:E,nekoPaper:A,downsample:B,blur:F,composite:b}}function ve(e,t){e.deleteProgram(t.animeSky.program),e.deleteProgram(t.building.program),e.deleteProgram(t.line.program),e.deleteProgram(t.signMesh.program),e.deleteProgram(t.signOutline.program),e.deleteProgram(t.tube.program),e.deleteProgram(t.relief.program),e.deleteProgram(t.holo3d.program),e.deleteProgram(t.nekoCat.program),e.deleteProgram(t.nekoPaper.program),e.deleteProgram(t.downsample.program),e.deleteProgram(t.blur.program),e.deleteProgram(t.composite.program)}export{ue as a,ve as d,fe as i,ce as r};
