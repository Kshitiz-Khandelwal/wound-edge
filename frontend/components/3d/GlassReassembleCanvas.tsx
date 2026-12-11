"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export function GlassReassembleCanvas({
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
    camera.position.set(0, 0, 5.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xf6f0e6, 0.9));
    const key = new THREE.DirectionalLight(0xe7c9a0, 1.8);
    key.position.set(3, 4, 5);
    scene.add(key);

    // Two crossing glass-like bandage bars that reassemble from scattered offsets
    const matA = new THREE.MeshPhysicalMaterial({
      color: 0xd9a796,
      roughness: 0.15,
      transmission: 0.4,
      transparent: true,
      opacity: 0.92,
      clearcoat: 1,
    });
    const matB = new THREE.MeshPhysicalMaterial({
      color: 0xb85e46,
      roughness: 0.15,
      transmission: 0.35,
      transparent: true,
      opacity: 0.95,
      clearcoat: 1,
    });

    const barA = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.68, 0.18), matA);
    barA.rotation.z = -0.66;
    const barB = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.68, 0.18), matB);
    barB.rotation.z = 0.66;
    barB.position.z = 0.08;

    const group = new THREE.Group();
    group.add(barA);
    group.add(barB);
    scene.add(group);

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
      const p = prefersReduced ? 1 : Math.min(1, Math.max(0, progressRef.current * 1.4));
      const scatter = 1 - p;

      barA.position.set(-scatter * 1.6, scatter * 0.9, scatter * 0.8);
      barB.position.set(scatter * 1.6, -scatter * 0.9, 0.08 + scatter * 0.8);
      group.rotation.y = scatter * 0.6;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      barA.geometry.dispose();
      barB.geometry.dispose();
      matA.dispose();
      matB.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressRef]);

  return <div ref={containerRef} aria-hidden="true" className="h-full w-full" />;
}
