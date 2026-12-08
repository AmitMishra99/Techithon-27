import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export function CyberScene() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x11131a, 0.032);

    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      100
    );
    camera.position.set(0, 0, 14);

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const ambientLight = new THREE.AmbientLight(0x222638, 1.4);
    scene.add(ambientLight);

    const cyanLight = new THREE.PointLight(0x00f0ff, 3.2, 35);
    cyanLight.position.set(6, 4, 8);
    scene.add(cyanLight);

    const magentaLight = new THREE.PointLight(0xff007f, 2.8, 35);
    magentaLight.position.set(-6, -4, 6);
    scene.add(magentaLight);

    const blueLight = new THREE.PointLight(0x3b82f6, 2.4, 40);
    blueLight.position.set(0, 6, -4);
    scene.add(blueLight);

    const sweepLight = new THREE.PointLight(0x00f0ff, 2.2, 28);
    sweepLight.position.set(0, 14, 6);
    scene.add(sweepLight);

    const heroGroup = new THREE.Group();
    heroGroup.position.set(3.8, 0.5, 0);
    scene.add(heroGroup);

    const coreGeo = new THREE.IcosahedronGeometry(2.3, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x11131a,
      metalness: 0.85,
      roughness: 0.2,
      emissive: 0x002028,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    heroGroup.add(coreMesh);

    const wireGeo = new THREE.IcosahedronGeometry(2.55, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    heroGroup.add(wireMesh);

    const ringGeo1 = new THREE.TorusGeometry(3.6, 0.04, 12, 80);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0xff007f,
      transparent: true,
      opacity: 0.65,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI / 3;
    heroGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(4.3, 0.03, 12, 80);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.5,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.y = Math.PI / 4;
    heroGroup.add(ring2);

    interface FloatingShape {
      mesh: THREE.Mesh;
      baseY: number;
      rotSpeedX: number;
      rotSpeedY: number;
      floatOffset: number;
    }

    const shapes: FloatingShape[] = [];
    const geometries = [
      new THREE.OctahedronGeometry(0.6, 0),
      new THREE.TetrahedronGeometry(0.65, 0),
      new THREE.BoxGeometry(0.75, 0.75, 0.75),
      new THREE.TorusKnotGeometry(0.45, 0.14, 48, 8),
    ];
    const neonColors = [0x00f0ff, 0xff007f, 0x3b82f6];
    const shapeMaterials: THREE.MeshStandardMaterial[] = [];

    for (let i = 0; i < 28; i++) {
      const geo = geometries[i % geometries.length];
      const accent = neonColors[i % neonColors.length];
      const mat = new THREE.MeshStandardMaterial({
        color: 0x191b23,
        metalness: 0.8,
        roughness: 0.25,
        emissive: accent,
        emissiveIntensity: 0.18,
        wireframe: i % 3 === 0,
      });
      shapeMaterials.push(mat);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 24,
        (Math.random() - 0.5) * 28,
        (Math.random() - 0.5) * 16 - 4
      );
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      const scale = 0.6 + Math.random() * 0.9;
      mesh.scale.set(scale, scale, scale);
      scene.add(mesh);
      shapes.push({
        mesh,
        baseY: mesh.position.y,
        rotSpeedX: (Math.random() - 0.5) * 0.012,
        rotSpeedY: (Math.random() - 0.5) * 0.014,
        floatOffset: Math.random() * Math.PI * 2,
      });
    }

    const particleCount = 420;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 40;
      positions[i + 1] = (Math.random() - 0.5) * 40;
      positions[i + 2] = (Math.random() - 0.5) * 30 - 5;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x00f0ff,
      size: 0.08,
      transparent: true,
      opacity: 0.6,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    let mouseX = 0;
    let mouseY = 0;
    let targetScrollY = window.scrollY || 0;
    let currentScrollY = targetScrollY;
    let animationFrameId = 0;

    const getResponsiveLayout = () => {
      const width = window.innerWidth;
      const height = Math.max(1, window.innerHeight);
      const aspect = width / height;
      const isCompact = width < 1024;
      const isShortLandscape = isCompact && aspect > 1.4;
      const baseZ = aspect < 0.75 ? 18.5 : aspect < 1.1 ? 16 : isShortLandscape ? 15.5 : 14;
      const heroX = isCompact ? 0 : 3.8;
      const heroBaseY = isCompact ? (isShortLandscape ? 0.2 : 1.0) : 0.5;
      return { baseZ, heroX, heroBaseY, isCompact };
    };

    let layout = getResponsiveLayout();
    heroGroup.position.x = layout.heroX;
    camera.position.z = layout.baseZ;

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const handleScroll = () => {
      targetScrollY = window.scrollY || 0;
    };

    const handleResize = () => {
      const width = window.innerWidth;
      const height = Math.max(1, window.innerHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      layout = getResponsiveLayout();
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);

    let timer: THREE.Timer | null = null;

    if (prefersReducedMotion) {
      renderer.render(scene, camera);
    } else {
      timer = new THREE.Timer();
      timer.connect(document);
      const animate = (timestamp?: number) => {
        animationFrameId = requestAnimationFrame(animate);
        timer?.update(timestamp);
        const t = timer?.getElapsed() ?? 0;

        currentScrollY += (targetScrollY - currentScrollY) * 0.08;
        const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
        const scrollProgress = currentScrollY / maxScroll;

        cyanLight.position.x += (mouseX * 10 - cyanLight.position.x) * 0.08;
        cyanLight.position.y += (mouseY * 8 - cyanLight.position.y) * 0.08;
        magentaLight.position.x += (-mouseX * 9 - magentaLight.position.x) * 0.06;
        magentaLight.position.y += (-mouseY * 7 - magentaLight.position.y) * 0.06;

        const sweepPhase = (t % 7.5) / 7.5;
        sweepLight.position.y = 14 - sweepPhase * 28 - scrollProgress * 6.0;

        camera.position.x += (mouseX * (layout.isCompact ? 0.6 : 1.4) - camera.position.x) * 0.05;
        camera.position.y += (mouseY * (layout.isCompact ? 0.5 : 1.0) - scrollProgress * 6.0 - camera.position.y) * 0.05;
        camera.position.z = layout.baseZ - scrollProgress * 4.5;
        camera.lookAt(0, -scrollProgress * 4.0, 0);

        coreMesh.rotation.y = t * 0.25 + mouseX * 0.4;
        coreMesh.rotation.x = t * 0.15 + mouseY * 0.3;
        wireMesh.rotation.y = -t * 0.18;
        wireMesh.rotation.z = t * 0.12;
        ring1.rotation.z = t * 0.35;
        ring2.rotation.x = t * 0.28;
        heroGroup.position.x += (layout.heroX - heroGroup.position.x) * 0.08;
        heroGroup.position.y = layout.heroBaseY + Math.sin(t * 0.8) * 0.25 - scrollProgress * 2.5;

        for (let i = 0; i < shapes.length; i++) {
          const s = shapes[i];
          s.mesh.rotation.x += s.rotSpeedX;
          s.mesh.rotation.y += s.rotSpeedY;
          s.mesh.position.y = s.baseY + Math.sin(t * 0.9 + s.floatOffset) * 0.45;
        }

        particles.rotation.y = t * 0.02 + mouseX * 0.05;
        renderer.render(scene, camera);
      };
      animationFrameId = requestAnimationFrame(animate);
    }

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);

      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      geometries.forEach((g) => g.dispose());
      shapeMaterials.forEach((m) => m.dispose());
      particleGeo.dispose();
      particleMat.dispose();
      timer?.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      id="cyber-canvas"
      className="fixed inset-0 w-full h-full z-0 pointer-events-none"
      aria-hidden="true"
    />
  );
}
