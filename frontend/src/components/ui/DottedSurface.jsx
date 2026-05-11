'use client';
import { useEffect, useRef } from "react";

/**
 * Background dot-field with lazy-loaded Three.js (no bundler dependency on three).
 * Theme inferred from document data-theme (light/dark).
 */
export function DottedSurface({ className = "" }) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    let mounted = true;

    const loadAndInit = async () => {
      const THREE = await import(
        "https://unpkg.com/three@0.170.0/build/three.module.js"
      );

      if (!mounted || !containerRef.current) return;

      const theme =
        document.documentElement.dataset.theme ||
        document.body.dataset.theme ||
        "light";

      const SEPARATION = 120;
      const AMOUNTX = 50;
      const AMOUNTY = 35;

      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(0xffffff, 2000, 10000);

      const camera = new THREE.PerspectiveCamera(
        60,
        window.innerWidth / window.innerHeight,
        1,
        10000
      );
      camera.position.set(0, 355, 1220);

      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(window.devicePixelRatio);
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setClearColor(scene.fog.color, 0);
      containerRef.current.appendChild(renderer.domElement);

      const positions = [];
      const colors = [];
      const geometry = new THREE.BufferGeometry();

      for (let ix = 0; ix < AMOUNTX; ix++) {
        for (let iy = 0; iy < AMOUNTY; iy++) {
          const x = ix * SEPARATION - (AMOUNTX * SEPARATION) / 2;
          const y = 0;
          const z = iy * SEPARATION - (AMOUNTY * SEPARATION) / 2;

          positions.push(x, y, z);
          if (theme === "dark") colors.push(200, 200, 200);
          else colors.push(0, 0, 0);
        }
      }

      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3)
      );
      geometry.setAttribute(
        "color",
        new THREE.Float32BufferAttribute(colors, 3)
      );

      const material = new THREE.PointsMaterial({
        size: 6,
        vertexColors: true,
        transparent: true,
        opacity: 0.75,
        sizeAttenuation: true,
      });

      const points = new THREE.Points(geometry, material);
      scene.add(points);

      let count = 0;
      let animationId;

      const animate = () => {
        animationId = requestAnimationFrame(animate);
        const positionAttribute = geometry.attributes.position;
        const posArr = positionAttribute.array;
        let i = 0;
        for (let ix = 0; ix < AMOUNTX; ix++) {
          for (let iy = 0; iy < AMOUNTY; iy++) {
            const idx = i * 3;
            posArr[idx + 1] =
              Math.sin((ix + count) * 0.3) * 40 +
              Math.sin((iy + count) * 0.5) * 40;
            i++;
          }
        }
        positionAttribute.needsUpdate = true;
        renderer.render(scene, camera);
        count += 0.1;
      };

      const handleResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };
      window.addEventListener("resize", handleResize);
      animate();

      sceneRef.current = { scene, camera, renderer, animationId };

      return () => {
        window.removeEventListener("resize", handleResize);
        if (sceneRef.current) {
          cancelAnimationFrame(sceneRef.current.animationId);
          sceneRef.current.scene.traverse((object) => {
            if (object instanceof THREE.Points) {
              object.geometry.dispose();
              if (Array.isArray(object.material)) {
                object.material.forEach((m) => m.dispose());
              } else object.material.dispose();
            }
          });
          sceneRef.current.renderer.dispose();
          if (containerRef.current) containerRef.current.innerHTML = "";
        }
      };
    };

    loadAndInit();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none fixed inset-0 -z-10 ${className}`}
    />
  );
}
