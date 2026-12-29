import { useEffect, useRef } from "react";

interface StormShaderProps {
  intensity: number; // 0..1 based on active entropy bits
}

const VERT = `
  attribute vec2 a_pos;
  void main() {
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAG = `
  precision highp float;
  uniform vec2 u_res;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform float u_intensity;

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
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_res.xy;
    vec2 p = (gl_FragCoord.xy - 0.5 * u_res.xy) / min(u_res.x, u_res.y);

    // Heavy, cinematic parallax camera drift
    vec2 cam = (u_mouse - 0.5) * 0.09;
    p += cam;

    float t = u_time * 0.04;

    // 1. Deep cold storm fog (layered FBM)
    float mist1 = fbm(p * 1.15 + vec2(t * 0.9, -t * 0.15));
    float mist2 = fbm(p * 2.1 - vec2(t * 0.5, t * 0.25) + mist1 * 0.8);
    float fog = mix(mist1, mist2, 0.55);

    vec3 abyss = vec3(0.015, 0.025, 0.036);      // near-black trench blue
    vec3 stormBlue = vec3(0.06, 0.12, 0.17);    // cold steel-blue mist
    vec3 paleFog = vec3(0.24, 0.33, 0.39);      // blown-out horizon haze

    vec3 col = mix(abyss, stormBlue, smoothstep(0.15, 0.78, fog));

    // 2. Horizon mist bank separating sky and ground silhouette
    float horizonY = 0.26;
    float horizonBand = exp(-abs(uv.y - horizonY) * 6.5);
    col = mix(col, paleFog, horizonBand * (0.45 + fog * 0.35));

    // Dark wet foreground silhouette floor
    float groundMask = smoothstep(horizonY + 0.03, horizonY - 0.09, uv.y);
    col *= mix(1.0, 0.22, groundMask);

    // 3. Diagonal volumetric god-rays (top-right slicing through mist)
    vec2 lightDir = normalize(vec2(0.62, 0.78));
    float rayCoord = dot(p - vec2(0.35, 0.55), vec2(-lightDir.y, lightDir.x));
    float rayMask = fbm(vec2(rayCoord * 5.2 + t * 0.35, p.y * 0.4));
    float raySpread = smoothstep(0.95, 0.0, abs(rayCoord + 0.08));
    float rayFalloff = smoothstep(-0.35, 0.75, uv.y);
    vec3 rayColor = vec3(0.72, 0.84, 0.92);
    col += rayColor * rayMask * raySpread * rayFalloff * (0.28 + 0.18 * u_intensity);

    // 4. Distant warm flare / ember glow on horizon
    float flarePos = length(vec2(p.x - 0.42, uv.y - (horizonY + 0.02)) * vec2(1.0, 2.2));
    float flare = exp(-flarePos * 4.5);
    vec3 ember = vec3(1.0, 0.42, 0.12);
    col += ember * flare * (0.25 + 0.75 * u_intensity) * (0.75 + 0.25 * sin(u_time * 1.4));

    // Subtle wet-ground reflection of the ember flare
    float reflX = abs(p.x - 0.42);
    float refl = exp(-reflX * 5.0) * groundMask * (0.5 + 0.5 * noise(vec2(p.x * 18.0, uv.y * 65.0 + u_time * 0.5)));
    col += ember * refl * 0.32 * u_intensity;

    // 6. Theatrical vignette
    float vig = smoothstep(1.32, 0.22, length(p * vec2(0.85, 1.0)));
    col *= mix(0.18, 1.0, vig);

    // 7. Analog 35mm film grain
    float grain = (hash(gl_FragCoord.xy + fract(u_time) * 120.0) - 0.5) * 0.05;
    col += grain;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function StormShader({ intensity }: StormShaderProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const targetMouseRef = useRef({ x: 0.5, y: 0.5 });
  const intensityRef = useRef(intensity);

  useEffect(() => {
    intensityRef.current = intensity;
  }, [intensity]);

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
      // Heavy damped lerp so the camera feels weighty, not twitchy
      mouseRef.current.x += (targetMouseRef.current.x - mouseRef.current.x) * 0.035;
      mouseRef.current.y += (targetMouseRef.current.y - mouseRef.current.y) * 0.035;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.uniform2f(uMouse, mouseRef.current.x, mouseRef.current.y);
      gl.uniform1f(uIntensity, intensityRef.current);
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
