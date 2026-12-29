import { useEffect, useRef } from "react";

export type SceneId = 0 | 1 | 2;

interface StormShaderProps {
  intensity: number; // 0..1 based on active entropy bits
  scene: SceneId;    // 0: Ridge, 1: Shore, 2: Dusk
}

const VERT = `
  attribute vec2 a_pos;
  void main() {
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAG = `
  #extension GL_OES_standard_derivatives : enable
  precision highp float;
  uniform vec2 u_res;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform float u_intensity;
  uniform float u_scene;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 6; i++) {
      v += a * noise(p);
      p = rot * p * 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_res.xy;
    vec2 p = (gl_FragCoord.xy - 0.5 * u_res.xy) / min(u_res.x, u_res.y);

    // Smooth drone camera kinematics
    vec2 look = (u_mouse - 0.5);
    float hoverBob = sin(u_time * 0.42) * 0.005;
    float roll = look.x * -0.022;
    mat2 rollMat = mat2(cos(roll), -sin(roll), sin(roll), cos(roll));
    vec2 rp = rollMat * p;

    float horizonY = 0.31 + look.y * -0.045 + hoverBob;
    float t = u_time * 0.032;

    // Scene crossfade weights
    float w0 = clamp(1.0 - u_scene, 0.0, 1.0);
    float w1 = clamp(1.0 - abs(u_scene - 1.0), 0.0, 1.0);
    float w2 = clamp(u_scene - 1.0, 0.0, 1.0);

    // Multi-layer drifting atmospheric clouds / mist
    vec2 skyP = rp + look * 0.045;
    float mist1 = fbm(skyP * 1.1 + vec2(t * 0.85, -t * 0.08));
    float mist2 = fbm(skyP * 2.15 - vec2(t * 0.42, t * 0.16) + mist1 * 0.72);
    float fog = mix(mist1, mist2, 0.55);

    // --- ODYSSEY BIOME PALETTES ---
    // 01 RIDGE: Deep trench-blue storm mist + ember warmth
    vec3 s0SkyTop = vec3(0.024, 0.082, 0.142);
    vec3 s0SkyHor = vec3(0.102, 0.232, 0.318);
    vec3 s0Ground = vec3(0.010, 0.018, 0.028);

    // 02 SHORE: Warm bronze-gold sky & wet sand
    vec3 s1SkyTop = vec3(0.76, 0.67, 0.47);
    vec3 s1SkyHor = vec3(0.95, 0.87, 0.67);
    vec3 s1Ground = vec3(0.24, 0.19, 0.13);

    // 03 DUSK: Slate-steel sea + pale warm dusk horizon band
    vec3 s2SkyTop = vec3(0.072, 0.158, 0.242);
    vec3 s2SkyHor = vec3(0.72, 0.63, 0.51);
    vec3 s2Ground = vec3(0.016, 0.040, 0.058);

    vec3 skyTop = s0SkyTop * w0 + s1SkyTop * w1 + s2SkyTop * w2;
    vec3 skyHor = s0SkyHor * w0 + s1SkyHor * w1 + s2SkyHor * w2;
    vec3 groundBase = s0Ground * w0 + s1Ground * w1 + s2Ground * w2;

    // Sky gradient + volumetric cloud depth
    float skyGrad = smoothstep(horizonY, 0.96, uv.y);
    vec3 col = mix(skyHor, skyTop, skyGrad);
    col = mix(col, mix(skyTop, skyHor, 0.52) * 1.14, fog * 0.28);

    // Diagonal volumetric god-rays
    vec2 lightDir = normalize(vec2(0.58, 0.81));
    float rayCoord = dot(rp + look * 0.04 - vec2(0.30, 0.52), vec2(-lightDir.y, lightDir.x));
    float rayMask = fbm(vec2(rayCoord * 5.0 + t * 0.28, rp.y * 0.35));
    float raySpread = smoothstep(0.95, 0.0, abs(rayCoord + 0.05));
    float rayFalloff = smoothstep(-0.2, 0.8, uv.y);
    vec3 rayTint = vec3(0.65, 0.82, 0.92) * w0 + vec3(1.0, 0.92, 0.72) * w1 + vec3(0.98, 0.80, 0.58) * w2;
    col += rayTint * rayMask * raySpread * rayFalloff * (0.16 + 0.14 * u_intensity);

    // Far & mid parallax mountain/dune ridges (pure organic FBM)
    float rxFar = (rp.x + look.x * 0.10) * 2.2 + u_time * 0.008;
    float rHFar = fbm(vec2(rxFar, 2.3)) * 0.11 + 0.025;
    float rMaskFar = smoothstep(horizonY + rHFar, horizonY + rHFar - 0.015, uv.y)
                   * smoothstep(horizonY - 0.01, horizonY + 0.012, uv.y);
    vec3 rColFar = mix(skyHor, groundBase, 0.45);
    col = mix(col, rColFar, rMaskFar * 0.55);

    float rxNear = (rp.x + look.x * 0.18) * 3.1 + u_time * 0.015;
    float rHNear = (fbm(vec2(rxNear, 1.7)) * 0.07 + 0.012) * (1.0 - 0.35 * w1);
    float rMaskNear = smoothstep(horizonY + rHNear, horizonY + rHNear - 0.009, uv.y)
                    * smoothstep(horizonY - 0.01, horizonY + 0.010, uv.y);
    vec3 rColNear = mix(s0Ground * 1.4, vec3(0.32, 0.25, 0.17), w1) * (1.0 - w2) + vec3(0.02, 0.04, 0.055) * w2;
    col = mix(col, rColNear, rMaskNear * 0.82);

    // Atmospheric focal light source per biome
    float flicker = 0.88 + 0.12 * sin(u_time * 7.2 + sin(u_time * 12.4));
    float lightX = rp.x - (0.34 * w0 + 0.12 * w1 - 0.04 * w2) + look.x * 0.12;
    float lightDist = length(vec2(lightX, uv.y - (horizonY + 0.04 + 0.12 * w1)) * vec2(0.82, 2.1));
    vec3 flareCol = vec3(1.0, 0.38, 0.10) * flicker * w0
                  + vec3(1.0, 0.93, 0.74) * w1
                  + vec3(1.0, 0.82, 0.56) * w2;
    col += flareCol * exp(-lightDist * 3.8) * (0.36 + 0.42 * u_intensity);

    // Soft horizon mist seam
    float horizonBand = exp(-abs(uv.y - horizonY) * 8.2);
    col = mix(col, skyHor, horizonBand * (0.42 * w0 + 0.52 * w1 + 0.30 * w2));

    // Perspective water / terrain plane scrolling toward camera
    float groundMask = smoothstep(horizonY + 0.012, horizonY - 0.012, uv.y);
    if (uv.y < horizonY + 0.012) {
      float depth = max(horizonY - uv.y, 0.004);
      float z = 0.22 / depth;
      float x = (rp.x + look.x * 0.32) * z * 1.4;
      vec2 world = vec2(x, z + u_time * (0.44 * w0 + 0.24 * w1 + 0.62 * w2));

      float ripples = fbm(vec2(world.x * 0.95, world.y * 2.5));
      vec3 gCol = mix(groundBase, mix(skyHor, groundBase, 0.60), ripples * exp(-z * 0.12));

      // Shimmering specular path across the surface
      float specTrack = exp(-abs(lightX) * 5.8) * (0.32 + 0.68 * ripples);
      gCol += flareCol * specTrack * (0.36 * w0 + 0.60 * w1 + 0.34 * w2);

      // Subtle rolling wave highlights on Dusk
      if (w2 > 0.05) {
        float crest = smoothstep(0.56, 0.80, ripples) * exp(-z * 0.18);
        gCol += vec3(0.75, 0.72, 0.66) * crest * 0.22 * w2;
      }

      // Ultra-subtle brutalist horizon grid on 01 RIDGE
      if (w0 > 0.05) {
        vec2 grid = abs(fract(world * 0.85 - 0.5) - 0.5) / fwidth(world * 0.85);
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);
        float gridFade = exp(-z * 0.22) * smoothstep(0.0, 0.08, depth);
        gCol += vec3(0.45, 0.65, 0.78) * line * gridFade * 0.075 * w0;
      }

      col = mix(col, gCol, groundMask);
    }

    // Center readability pocket (keeps hero typography razor-sharp without killing the mood)
    float centerPocket = exp(-length(p * vec2(0.78, 1.25)) * 1.9);
    col *= mix(1.0, 0.86 * w0 + 0.48 * w1 + 0.64 * w2, centerPocket);

    // Outer cinema vignette + fine 35mm film grain
    float vig = smoothstep(1.36, 0.24, length(p * vec2(0.86, 1.0)));
    col *= mix(0.28 * w0 + 0.58 * w1 + 0.32 * w2, 1.0, vig);
    col += (hash(gl_FragCoord.xy + fract(u_time) * 120.0) - 0.5) * 0.038;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function StormShader({ intensity, scene }: StormShaderProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const targetMouseRef = useRef({ x: 0.5, y: 0.5 });
  const intensityRef = useRef(intensity);
  const sceneRef = useRef<number>(scene);
  const targetSceneRef = useRef<number>(scene);

  useEffect(() => {
    intensityRef.current = intensity;
  }, [intensity]);

  useEffect(() => {
    targetSceneRef.current = scene;
  }, [scene]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      targetMouseRef.current = {
        x: e.clientX / Math.max(window.innerWidth, 1),
        y: 1 - e.clientY / Math.max(window.innerHeight, 1),
      };
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl");
    if (!gl) return;
    gl.getExtension("OES_standard_derivatives");

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const loc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "u_res");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");
    const uIntensity = gl.getUniformLocation(prog, "u_intensity");
    const uScene = gl.getUniformLocation(prog, "u_scene");

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      mouseRef.current.x += (targetMouseRef.current.x - mouseRef.current.x) * 0.032;
      mouseRef.current.y += (targetMouseRef.current.y - mouseRef.current.y) * 0.032;
      sceneRef.current += (targetSceneRef.current - sceneRef.current) * 0.035;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.uniform2f(uMouse, mouseRef.current.x, mouseRef.current.y);
      gl.uniform1f(uIntensity, intensityRef.current);
      gl.uniform1f(uScene, sceneRef.current);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 z-0 w-full h-full" />;
}
