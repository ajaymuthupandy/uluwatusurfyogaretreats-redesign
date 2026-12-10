"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const vert = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  varying float vH;
  varying float vD;
  void main() {
    vec3 p = position;
    float w = sin(p.x * 0.55 + uTime * 0.9) * 0.35
            + sin(p.y * 0.8 + uTime * 0.6) * 0.25
            + sin((p.x + p.y) * 0.35 + uTime * 1.2) * 0.2;
    float d = distance(p.xy, uMouse);
    w += exp(-d * d * 0.18) * 0.9 * sin(uTime * 2.4 - d * 1.6);
    p.z = w;
    vH = w;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vD = -mv.z;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (2.8 + w * 1.5) * (15.0 / -mv.z);
  }
`;

const frag = /* glsl */ `
  varying float vH;
  varying float vD;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (length(c) > 0.5) discard;
    vec3 taupe = vec3(0.79, 0.74, 0.67);
    vec3 foam = vec3(1.0);
    vec3 col = mix(taupe, foam, smoothstep(-0.2, 0.9, vH));
    float a = (0.5 + smoothstep(-0.4, 0.9, vH) * 0.5) * smoothstep(34.0, 10.0, vD);
    gl_FragColor = vec4(col, a);
  }
`;

function Field() {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const target = useRef(new THREE.Vector2(0, 0));
  const { viewport } = useThree();

  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(44, 26, 150, 80);
    return g;
  }, []);

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uMouse: { value: new THREE.Vector2(0, 0) } }),
    []
  );

  useFrame((state, dt) => {
    if (!mat.current) return;
    mat.current.uniforms.uTime.value += dt;
    // map pointer to plane coords
    target.current.set(state.pointer.x * 18, state.pointer.y * 10 + 4);
    (mat.current.uniforms.uMouse.value as THREE.Vector2).lerp(target.current, 0.06);
  });

  return (
    <points geometry={geo} rotation={[-1.05, 0, 0]} position={[0, -1.6, 0]} scale={viewport.aspect < 1 ? 0.8 : 1}>
      <shaderMaterial
        ref={mat}
        vertexShader={vert}
        fragmentShader={frag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  );
}

export default function Ocean() {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 3.2, 12], fov: 50 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      eventSource={typeof document !== "undefined" ? (document.getElementById("book") as HTMLElement) : undefined}
      eventPrefix="client"
    >
      <Field />
    </Canvas>
  );
}
