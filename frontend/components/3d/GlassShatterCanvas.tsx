"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface ShardMeta {
  mesh: THREE.Mesh;
  dir: THREE.Vector3;
  rotSpeed: THREE.Vector3;
  origin: THREE.Vector3;
}

export function GlassShatterCanvas({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 0, 7.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Cinematic Oxblood & Champagne Lighting
    const ambient = new THREE.AmbientLight(0xf6f0e6, 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xe7c9a0, 2.4);
    keyLight.position.set(4, 5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xb83245, 5.5, 18);
    rimLight.position.set(-3.5, -1.5, 3.2);
    scene.add(rimLight);

    const backGlow = new THREE.PointLight(0x581525, 4.0, 16);
    backGlow.position.set(0, 0, -3);
    scene.add(backGlow);

    // Sculptural hand-like silhouette behind the glass
    const handGroup = new THREE.Group();
    const silhouetteMat = new THREE.MeshStandardMaterial({
      color: 0x4a1624,
      roughness: 0.65,
      metalness: 0.1,
      transparent: true,
      opacity: 0.72,
    });
    const palm = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 28, 28),
      silhouetteMat
    );
    palm.scale.set(1.05, 1.35, 0.42);
    palm.position.set(0.15, -0.35, -1.35);
    handGroup.add(palm);

    const fingerOffsets = [-0.62, -0.22, 0.18, 0.56];
    fingerOffsets.forEach((fx, idx) => {
      const f = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.14, 0.95 - Math.abs(idx - 1.5) * 0.12, 8, 16),
        silhouetteMat
      );
      f.position.set(0.15 + fx, 0.95 - Math.abs(idx - 1.5) * 0.08, -1.35);
      f.rotation.z = -fx * 0.12;
      handGroup.add(f);
    });
    scene.add(handGroup);

    // Glass Sheet composed of 20 Voronoi-inspired shards
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xf6f0e6,
      transmission: 0.86,
      opacity: 1,
      transparent: true,
      roughness: 0.08,
      ior: 1.52,
      thickness: 0.45,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      side: THREE.DoubleSide,
    });

    const shardsGroup = new THREE.Group();
    const shards: ShardMeta[] = [];
    const cols = 5;
    const rows = 4;
    const w = 3.8;
    const h = 4.4;
    const cellW = w / cols;
    const cellH = h / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = -w / 2 + (c + 0.5) * cellW;
        const cy = -h / 2 + (r + 0.5) * cellH;

        const shape = new THREE.Shape();
        const jx = (Math.sin(r * 7 + c * 13) * 0.12) * cellW;
        const jy = (Math.cos(r * 11 + c * 5) * 0.12) * cellH;
        shape.moveTo(-cellW * 0.52, -cellH * 0.52);
        shape.lineTo(cellW * 0.52 + jx, -cellH * 0.48);
        shape.lineTo(cellW * 0.48, cellH * 0.52 + jy);
        shape.lineTo(-cellW * 0.5 + jx, cellH * 0.5);
        shape.closePath();

        const geom = new THREE.ExtrudeGeometry(shape, {
          depth: 0.06,
          bevelEnabled: true,
          bevelThickness: 0.015,
          bevelSize: 0.015,
          bevelSegments: 2,
        });
        const mesh = new THREE.Mesh(geom, glassMat);
        mesh.position.set(cx, cy, 0);
        shardsGroup.add(mesh);

        const dir = new THREE.Vector3(
          cx * 1.35 + Math.sin(r + c) * 0.4,
          cy * 1.15 + Math.cos(r * 2 + c) * 0.35,
          1.2 + Math.abs(Math.sin(r * 3 + c)) * 2.2
        ).normalize();

        shards.push({
          mesh,
          dir,
          rotSpeed: new THREE.Vector3(
            Math.sin(r * 3 + c) * 1.4,
            Math.cos(c * 5 + r) * 1.6,
            Math.sin(r + c * 2) * 1.1
          ),
          origin: new THREE.Vector3(cx, cy, 0),
        });
      }
    }
    scene.add(shardsGroup);

    // Fracture Glow Lines
    const fracturePts: THREE.Vector3[] = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const len = 1.4 + (i % 3) * 0.55;
      fracturePts.push(new THREE.Vector3(0, 0, 0.08));
      fracturePts.push(
        new THREE.Vector3(Math.cos(a) * len, Math.sin(a) * len, 0.08)
      );
    }
    const fractureGeom = new THREE.BufferGeometry().setFromPoints(fracturePts);
    const fractureMat = new THREE.LineBasicMaterial({
      color: 0xe7c9a0,
      transparent: true,
      opacity: 0,
    });
    const fractures = new THREE.LineSegments(fractureGeom, fractureMat);
    scene.add(fractures);

    // Crimson Silk-Like Ribbon emerging through fracture
    const ribbonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.3, -0.2, -1.6),
      new THREE.Vector3(0.05, 0.1, -0.3),
      new THREE.Vector3(0.35, -0.15, 0.9),
      new THREE.Vector3(-0.15, -0.85, 2.1),
      new THREE.Vector3(0.1, -2.1, 3.0),
    ]);
    const ribbonGeom = new THREE.TubeGeometry(ribbonCurve, 96, 0.055, 16, false);
    const ribbonMat = new THREE.MeshPhysicalMaterial({
      color: 0xb83245,
      emissive: 0x581525,
      emissiveIntensity: 0.7,
      roughness: 0.22,
      metalness: 0.15,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0,
    });
    const ribbon = new THREE.Mesh(ribbonGeom, ribbonMat);
    scene.add(ribbon);

    // Fine Atmospheric Particles
    const particleCount = window.innerWidth < 768 ? 80 : 180;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 9;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 7;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 5;
    }
    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xe7c9a0,
      size: 0.032,
      transparent: true,
      opacity: 0.55,
    });
    const particles = new THREE.Points(pGeom, pMat);
    scene.add(particles);

    // Subtle pointer parallax
    let targetMouseX = 0;
    let targetMouseY = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (prefersReduced) return;
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 0.35;
      targetMouseY = -(e.clientY / window.innerHeight - 0.5) * 0.25;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      camera.aspect =
        container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let clockTime = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      clockTime += 0.008;
      const p = prefersReduced ? 0.35 : progressRef.current;

      // Fracture lines peak around p=0.22 then fade as shards scatter
      fractureMat.opacity =
        p < 0.28 ? Math.min(0.85, p * 3.5) : Math.max(0, 0.85 - (p - 0.28) * 3);

      // Shatter scatter from p=0.18 -> 0.95
      const shatter = Math.max(0, (p - 0.18) / 0.77);
      const easeShatter = shatter * shatter * (3 - 2 * shatter);

      shards.forEach((s) => {
        s.mesh.position.set(
          s.origin.x + s.dir.x * easeShatter * 4.4,
          s.origin.y + s.dir.y * easeShatter * 3.8,
          s.origin.z + s.dir.z * easeShatter * 3.4
        );
        s.mesh.rotation.set(
          s.rotSpeed.x * easeShatter * 1.8,
          s.rotSpeed.y * easeShatter * 1.8,
          s.rotSpeed.z * easeShatter * 1.4
        );
      });

      // Crimson ribbon emerges from p=0.35 -> 1.0
      const ribbonProg = Math.max(0, Math.min(1, (p - 0.32) / 0.55));
      ribbonMat.opacity = ribbonProg;
      ribbon.position.z = -0.8 + ribbonProg * 1.4;
      ribbon.rotation.z = Math.sin(clockTime * 0.8) * 0.06;

      // Subtle camera & group parallax
      camera.position.x += (targetMouseX - camera.position.x) * 0.05;
      camera.position.y += (targetMouseY - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);

      particles.rotation.y = clockTime * 0.08;
      handGroup.rotation.y = Math.sin(clockTime * 0.6) * 0.08;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      shards.forEach((s) => s.mesh.geometry.dispose());
      glassMat.dispose();
      silhouetteMat.dispose();
      fractureGeom.dispose();
      fractureMat.dispose();
      ribbonGeom.dispose();
      ribbonMat.dispose();
      pGeom.dispose();
      pMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressRef]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="h-full w-full"
    />
  );
}
