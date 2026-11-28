"use client";
import { useEffect, useRef, useState } from "react";
import { useCRM } from "@/cliente/store";

/** Shader de la aurora. No modificar: es la base visual validada. */
const FRAG = `precision mediump float;
uniform vec2 uRes; uniform float uTime;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p);
  float a = hash(i), b = hash(i + vec2(1.0,0.0)), c = hash(i + vec2(0.0,1.0)), d = hash(i + vec2(1.0,1.0));
  vec2 u = f*f*(3.0-2.0*f);
  return mix(a,b,u.x) + (c-a)*u.y*(1.0-u.x) + (d-b)*u.x*u.y;
}
const mat2 R = mat2(0.8,-0.6,0.6,0.8);
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=R*p*2.03+11.7; a*=0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (uv - 0.5) * vec2(uRes.x/uRes.y, 1.0) * 1.7;
  float t = uTime * 0.03;
  vec2 q = vec2(fbm(p + vec2(0.0,t)), fbm(p + vec2(5.2,1.3) - t));
  vec2 r = vec2(fbm(p + 3.0*q + vec2(1.7,9.2) + t*0.6), fbm(p + 3.0*q + vec2(8.3,2.8) - t*0.5));
  float f = fbm(p + 3.0*r);
  float fil = 1.0 - abs(fbm(p*2.4 + 2.6*r + vec2(t*0.9,-t*0.6))*2.0 - 1.0);
  fil = pow(clamp(fil,0.0,1.0), 7.0);
  vec3 violeta = vec3(0.537,0.263,0.890), electrico = vec3(0.608,0.169,1.0);
  vec3 magenta = vec3(0.949,0.224,1.0), lila = vec3(0.788,0.659,1.0);
  vec3 col = mix(violeta, electrico, smoothstep(0.15,0.85,f));
  col = mix(col, magenta, smoothstep(0.42,0.95,r.x)*0.6);
  vec2 c = (uv - vec2(0.5)) * vec2(1.05,1.0);
  float centro = smoothstep(1.0, 0.05, length(c));
  float intensidad = (f*f*1.55 + 0.10) * (0.25 + 0.75*centro);
  vec3 salida = vec3(0.027,0.016,0.055);
  salida += col * intensidad * 0.78;
  salida += lila * fil * 0.42 * centro;
  gl_FragColor = vec4(salida, 1.0);
}`;

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

function modoForzado(): "css" | "shader" | null {
  if (typeof window === "undefined") return null;
  const q = new URLSearchParams(window.location.search).get("aurora");
  return q === "css" || q === "shader" ? q : null;
}

export function Aurora({ activa }: { activa: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pref = useCRM((s) => s.prefs.fondo);
  const [css, setCss] = useState(false);
  const activaRef = useRef(activa);
  activaRef.current = activa;

  useEffect(() => {
    const forzado = modoForzado() ?? (pref === "auto" ? null : pref);
    if (forzado === "css") {
      setCss(true);
      return;
    }
    setCss(false);
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return setCss(true);

    const compilar = (tipo: number, src: string) => {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compilar(gl.VERTEX_SHADER, VERT);
    const fs = compilar(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return setCss(true);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return setCss(true);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");

    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const escala = () => (window.innerWidth < 768 ? 0.4 : 0.5);
    const medir = () => {
      const e = escala();
      canvas.width = Math.max(1, Math.round(window.innerWidth * e));
      canvas.height = Math.max(1, Math.round(window.innerHeight * e));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    medir();

    // El tiempo avanza solo con la pestaña visible, sin contar lo pausado.
    let acumulado = 8; // arranca en un punto con forma
    let ultimo = performance.now();
    let raf = 0;
    let cuadros = 0;
    let inicioMedicion = 0;
    const inicio = performance.now();
    const dibujar = () => {
      gl.uniform1f(uTime, acumulado);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    dibujar(); // cuadro estático inicial

    const bucle = (t: number) => {
      const dt = Math.min(0.1, (t - ultimo) / 1000);
      ultimo = t;
      if (activaRef.current && t - inicio > 1200) {
        acumulado += dt;
        // Medición de rendimiento sobre ~80 cuadros: si no sostiene 50 fps, pasa a CSS.
        if (!modoForzado() && cuadros < 80) {
          if (cuadros === 0) inicioMedicion = t;
          cuadros++;
          if (cuadros === 80) {
            const fps = 80 / ((t - inicioMedicion) / 1000);
            if (fps < 50) {
              setCss(true);
              return;
            }
          }
        }
      }
      dibujar();
      raf = requestAnimationFrame(bucle);
    };

    const visibilidad = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else if (!reducido) {
        ultimo = performance.now();
        raf = requestAnimationFrame(bucle);
      }
    };
    if (!reducido) raf = requestAnimationFrame(bucle);
    document.addEventListener("visibilitychange", visibilidad);
    const alRedimensionar = () => {
      medir();
      dibujar();
    };
    window.addEventListener("resize", alRedimensionar);
    canvas.addEventListener("webglcontextlost", () => setCss(true));
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", visibilidad);
      window.removeEventListener("resize", alRedimensionar);
    };
  }, [pref]);

  return (
    <>
      {css ? <div className="aurora-css" aria-hidden /> : <canvas ref={ref} className="aurora-canvas" aria-hidden />}
      <div className="vineta" aria-hidden />
      <div className="grano" aria-hidden />
    </>
  );
}
