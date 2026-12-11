"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export function SkinCrossSectionCanvas({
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
      38,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 1.8, 6.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xf6f0e6, 0.75));
    const dirLight = new THREE.DirectionalLight(0xe7c9a0, 2.0);
    dirLight.position.set(4, 6, 4);
    scene.add(dirLight);

    const tissueGlow = new THREE.PointLight(0xb83245, 3.0, 14);
    tissueGlow.position.set(0, 0.9, 1.5);
    scene.add(tissueGlow);

    const crossSection = new THREE.Group();

    // 3 Layered Anatomical Cross-Section: Subcutaneous, Dermis, Epidermis
    const subcutMat = new THREE.MeshPhysicalMaterial({
      color: 0x6b2c26,
      roughness: 0.5,
      transparent: true,
      opacity: 0.92,
    });
    const subcut = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.7, 2.2),
      subcutMat
    );
    subcut.position.y = -0.85;
    crossSection.add(subcut);

    const dermisMat = new THREE.MeshPhysicalMaterial({
      color: 0xa44248,
      roughness: 0.35,
      transmission: 0.25,
      transparent: true,
      opacity: 0.88,
    });
    const dermis = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.65, 2.2),
      dermisMat
    );
    dermis.position.y = -0.15;
    crossSection.add(dermis);

    // Deformable Epidermis surface showing injury depression -> continuous skin
    const epiGeom = new THREE.PlaneGeometry(4.6, 2.2, 44, 20);
    epiGeom.rotateX(-Math.PI / 2);
    const basePositions = new Float32Array(
      epiGeom.attributes.position.array.length
    );
    basePositions.set(epiGeom.attributes.position.array);

    const epiMat = new THREE.MeshPhysicalMaterial({
      color: 0xe7c9a0,
      roughness: 0.42,
      clearcoat: 0.2,
      side: THREE.DoubleSide,
    });
    const epidermis = new THREE.Mesh(epiGeom, epiMat);
    epidermis.position.y = 0.28;
    crossSection.add(epidermis);

    // Inflammatory / Repair cellular particles concentrated at wound center
    const count = window.innerWidth < 768 ? 60 : 120;
    const pts = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pts[i * 3] = (Math.random() - 0.5) * 1.4;
      pts[i * 3 + 1] = (Math.random() - 0.3) * 0.7;
      pts[i * 3 + 2] = (Math.random() - 0.5) * 1.1;
    }
    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xb83245,
      size: 0.055,
      transparent: true,
      opacity: 0.85,
    });
    const cells = new THREE.Points(pGeom, pMat);
    crossSection.add(cells);

    scene.add(crossSection);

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
      const p = prefersReduced ? 0.5 : progressRef.current;

      // Camera sweeps horizontally across the 4 stages
      camera.position.x = -1.2 + p * 2.4;
      camera.lookAt(0, -0.1, 0);

      // Epidermis crater smoothly heals from p=0 (deep breach) -> p=1 (continuous)
      const healFactor = Math.min(1, Math.max(0, p));
      const posAttr = epiGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = basePositions[i * 3];
        const bz = basePositions[i * 3 + 2];
        const dist = Math.sqrt(bx * bx * 1.2 + bz * bz * 1.8);
        const craterDepth = Math.exp(-dist * dist * 2.2) * 0.42 * (1 - healFactor);
        posAttr.setY(i, -craterDepth);
      }
      posAttr.needsUpdate = true;
      epiGeom.computeVertexNormals();

      // Inflammatory glow peaks in stage 2 (p ~ 0.35), then calms to sage/ivory
      const inflamPeak = Math.exp(-Math.pow((p - 0.35) / 0.25, 2));
      tissueGlow.intensity = 1.2 + inflamPeak * 4.2;
      pMat.opacity = Math.max(0.12, 0.9 - healFactor * 0.75);
      epiMat.color.lerpColors(
        new THREE.Color(0xc98a73),
        new THREE.Color(0xe7c9a0),
        healFactor
      );

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      subcut.geometry.dispose();
      subcutMat.dispose();
      dermis.geometry.dispose();
      dermisMat.dispose();
      epiGeom.dispose();
      epiMat.dispose();
      pGeom.dispose();
      pMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressRef]);

  return <div ref={containerRef} aria-hidden="true" className="h-full w-full" />;
}
