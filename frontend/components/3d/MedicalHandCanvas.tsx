"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export function MedicalHandCanvas({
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
      40,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 0.4, 5.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xf6f0e6, 0.7);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xe7c9a0, 2.2);
    key.position.set(4, 5, 5);
    scene.add(key);

    const rim = new THREE.PointLight(0xb83245, 3.8, 15);
    rim.position.set(-3, 1.5, 2.5);
    scene.add(rim);

    // Sculptural 3D Hand with Non-Graphic Dermal Analysis Target
    const handGroup = new THREE.Group();
    const skinMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9b39b,
      roughness: 0.48,
      metalness: 0.02,
      clearcoat: 0.18,
      clearcoatRoughness: 0.55,
      sheen: 0.4,
      sheenColor: new THREE.Color(0xf6f0e6),
    });

    const palm = new THREE.Mesh(new THREE.SphereGeometry(1.05, 32, 32), skinMat);
    palm.scale.set(1.05, 1.32, 0.42);
    handGroup.add(palm);

    const wrist = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.68, 1.2, 24),
      skinMat
    );
    wrist.position.set(0, -1.55, 0);
    wrist.scale.set(1, 1, 0.58);
    handGroup.add(wrist);

    const fingerSpecs = [
      { x: -0.72, y: 1.05, len: 0.92, rot: 0.14 },
      { x: -0.25, y: 1.28, len: 1.12, rot: 0.04 },
      { x: 0.22, y: 1.24, len: 1.04, rot: -0.04 },
      { x: 0.68, y: 1.02, len: 0.84, rot: -0.14 },
    ];
    fingerSpecs.forEach((f) => {
      const mesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.15, f.len, 10, 20),
        skinMat
      );
      mesh.position.set(f.x, f.y, 0);
      mesh.rotation.z = f.rot;
      handGroup.add(mesh);
    });

    const thumb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.17, 0.72, 10, 20),
      skinMat
    );
    thumb.position.set(-1.12, -0.1, 0.12);
    thumb.rotation.z = 0.68;
    handGroup.add(thumb);

    // Respectful, non-graphic dermal target region
    const woundMat = new THREE.MeshStandardMaterial({
      color: 0xb83245,
      emissive: 0x581525,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    const woundZone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.32, 0.06, 32),
      woundMat
    );
    woundZone.rotation.x = Math.PI / 2;
    woundZone.position.set(0.05, 0.15, 0.42);
    handGroup.add(woundZone);

    // Crimson ribbon tracing the wound boundary
    const ringCurvePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      ringCurvePts.push(
        new THREE.Vector3(
          0.05 + Math.cos(a) * 0.36,
          0.15 + Math.sin(a) * 0.31,
          0.46
        )
      );
    }
    const boundaryCurve = new THREE.CatmullRomCurve3(ringCurvePts, true);
    const boundaryGeom = new THREE.TubeGeometry(
      boundaryCurve,
      72,
      0.018,
      10,
      true
    );
    const boundaryMat = new THREE.MeshBasicMaterial({
      color: 0xb83245,
      transparent: true,
      opacity: 0.9,
    });
    const boundaryRing = new THREE.Mesh(boundaryGeom, boundaryMat);
    handGroup.add(boundaryRing);

    // Optical Scanning Grid Plane
    const grid = new THREE.GridHelper(2.8, 18, 0xe7c9a0, 0x849477);
    grid.rotation.x = Math.PI / 2;
    grid.position.set(0.05, 0.15, 0.68);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.28;
    handGroup.add(grid);

    scene.add(handGroup);

    const onResize = () => {
      if (!container) return;
      camera.aspect =
        container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const p = prefersReduced ? 0.45 : progressRef.current;

      // Orbit hand smoothly with scroll
      handGroup.rotation.y = -0.35 + p * 0.85;
      handGroup.rotation.x = 0.12 - p * 0.2;

      // Sweep optical scan grid across wound surface
      grid.position.y = -0.6 + Math.sin(p * Math.PI * 2) * 0.75;
      boundaryRing.scale.setScalar(0.95 + Math.sin(p * Math.PI * 3) * 0.08);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      skinMat.dispose();
      woundMat.dispose();
      boundaryGeom.dispose();
      boundaryMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressRef]);

  return <div ref={containerRef} aria-hidden="true" className="h-full w-full" />;
}
