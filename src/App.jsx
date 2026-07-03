import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { EnergyRing, ShaderPlane } from "./components/ui/background-paper-shaders.jsx";
import backgroundMusic from "../music/1.mp3?url";

const CARD_COUNT = 14;
const RADIUS = 2.62;
const CARD_GAP_RATIO = 0.96;
const CARD_STEP = (Math.PI * 2) / CARD_COUNT;
const CARD_THETA = CARD_STEP * CARD_GAP_RATIO;
const CARD_ASPECT = 1.08;
const CARD_HEIGHT = (RADIUS * CARD_THETA) / CARD_ASPECT;
const ORBIT_SPEED = -0.22;
const HERO_TEXTURE_WIDTH = 4096;
const HERO_TEXTURE_HEIGHT = 1197;
const HERO_ASPECT = HERO_TEXTURE_WIDTH / HERO_TEXTURE_HEIGHT;
const RING_TILT_X = Math.PI / 6.2;
const RING_INITIAL_Y = CARD_STEP / 2;
const RING_TILT_Z = -Math.PI / 5.35;
const RING_LIFT = 0.08;

const GRADIENTS = [
  ["#050b12", "#08235f", "#0f75ff", "#1fe5ff", "#f4f1d7"],
  ["#050708", "#123047", "#d47a1f", "#f2c76a", "#f7f1df"],
  ["#080b16", "#162262", "#4d5dff", "#94dfff", "#f2f7ff"],
  ["#020610", "#0038ff", "#00d7c8", "#f7ffe7", "#12324e"],
  ["#04080d", "#143f8f", "#39b7ff", "#080811", "#ffe066"],
  ["#000000", "#1c2dff", "#635dff", "#070707", "#f4edff"],
  ["#0f0702", "#9b3c05", "#f0a51f", "#44250a", "#030303"],
  ["#040811", "#00a7ff", "#e9fbff", "#1f49ff", "#163456"],
  ["#101010", "#f5eee5", "#b16d28", "#6d768f", "#283f8a"],
  ["#000000", "#06207e", "#1c4ed8", "#ffef9c", "#101010"],
  ["#060812", "#2436c7", "#07182f", "#000000", "#76c7ff"],
];

function traceRoundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function makeGradientTexture(colors, index) {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d");
  const inset = 12;
  const radius = size * 0.14;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  traceRoundRect(ctx, inset, inset, size - inset * 2, size - inset * 2, radius);
  ctx.clip();

  const angle = index * 0.5;
  const gradient = ctx.createLinearGradient(
    size * (0.5 + Math.cos(angle) * 0.62),
    size * (0.5 + Math.sin(angle) * 0.62),
    size * (0.5 + Math.cos(angle + Math.PI) * 0.62),
    size * (0.5 + Math.sin(angle + Math.PI) * 0.62),
  );

  colors.forEach((color, colorIndex) => {
    gradient.addColorStop(colorIndex / (colors.length - 1), color);
  });

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6; i += 1) {
    const ribbon = ctx.createLinearGradient(size * 0.15, 0, size * 0.86, size);
    ribbon.addColorStop(0, "rgba(255,255,255,0)");
    ribbon.addColorStop(0.46, i % 2 ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.2)");
    ribbon.addColorStop(0.62, "rgba(255,255,255,0)");

    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(index * 0.22 + i * 0.38);
    ctx.fillStyle = ribbon;
    ctx.fillRect(-size, -size, size * 2, size * 2);
    ctx.restore();
  }

  const spec = ctx.createRadialGradient(
    size * 0.7,
    size * 0.22,
    0,
    size * 0.7,
    size * 0.22,
    size * 0.42,
  );
  spec.addColorStop(0, "rgba(255,255,255,0.84)");
  spec.addColorStop(0.18, "rgba(255,255,255,0.26)");
  spec.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = spec;
  ctx.fillRect(0, 0, size, size);

  const sweep = ctx.createLinearGradient(0, size * 0.12, size, size * 0.86);
  sweep.addColorStop(0, "rgba(255,255,255,0)");
  sweep.addColorStop(0.52, "rgba(255,255,255,0.18)");
  sweep.addColorStop(0.61, "rgba(255,255,255,0)");
  ctx.fillStyle = sweep;
  ctx.fillRect(0, 0, size, size);

  const vignette = ctx.createRadialGradient(
    size * 0.5,
    size * 0.52,
    size * 0.08,
    size * 0.5,
    size * 0.52,
    size * 0.75,
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(0.78, "rgba(0,0,0,0.05)");
  vignette.addColorStop(1, "rgba(0,0,0,0.52)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, size, size);

  const rim = ctx.createLinearGradient(0, 0, size, size);
  rim.addColorStop(0, "rgba(255,255,255,0.48)");
  rim.addColorStop(0.44, "rgba(255,255,255,0.08)");
  rim.addColorStop(1, "rgba(0,0,0,0.34)");
  ctx.strokeStyle = rim;
  ctx.lineWidth = 8;
  traceRoundRect(ctx, inset + 4, inset + 4, size - inset * 2 - 8, size - inset * 2 - 8, radius * 0.92);
  ctx.stroke();
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function makeAlphaTexture() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = "#ffffff";
  traceRoundRect(ctx, 10, 10, size - 20, size - 20, size * 0.14);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function makeHeroTexture({ glow = false } = {}) {
  const width = HERO_TEXTURE_WIDTH;
  const height = HERO_TEXTURE_HEIGHT;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "800 323px 'Space Grotesk', Inter, Arial, Helvetica, sans-serif";
  ctx.letterSpacing = "-24px";

  if (glow) {
    ctx.shadowColor = "rgba(255,255,255,0.52)";
    ctx.shadowBlur = 42;
    ctx.fillStyle = "rgba(255,255,255,0.28)";
  } else {
    ctx.fillStyle = "#ffffff";
  }

  ctx.fillText("WELCOME TO", width / 2, height * 0.39);
  ctx.fillText("QTUNG'S HOME", width / 2, height * 0.62);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function visibleViewportAtZ(camera, z = 0) {
  const distance = Math.abs(camera.position.z - z);
  const height = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * distance;
  return {
    height,
    width: height * camera.aspect,
  };
}

function IntroBackground() {
  return (
    <div className="absolute inset-0">
      <Canvas
        camera={{ position: [0, 0, 5.4], fov: 42 }}
        className="absolute inset-0"
        dpr={[1, 2]}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
      >
        <ShaderPlane color1="#04162f" color2="#d7edf4" position={[-1.55, 0.74, -1.25]} scale={2.15} />
        <ShaderPlane color1="#0015ff" color2="#83eaff" position={[1.8, -0.5, -1.6]} scale={1.65} />
        <ShaderPlane color1="#060606" color2="#f3d28b" position={[0.16, 0.05, -2.1]} scale={2.55} />
        <EnergyRing color="#7bc8ff" position={[0, 0, -0.7]} radius={2.05} />
      </Canvas>

      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.055),transparent_23%,rgba(0,0,0,0.7)_64%,#000_92%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,rgba(255,255,255,0.045)_48%,transparent_56%)] opacity-35" />
    </div>
  );
}

function SoundOnButton({ onClick }) {
  return (
    <button
      aria-label="Turn sound on and enter Qtung's Home"
      className="group relative mt-10 inline-flex h-[72px] min-w-[218px] items-center justify-between overflow-hidden rounded-full border border-white/20 bg-black/50 px-[10px] pr-7 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_24px_90px_rgba(255,255,255,0.12)] outline-none backdrop-blur-2xl transition duration-300 hover:-translate-y-0.5 hover:border-white/42 hover:bg-white/10 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_32px_130px_rgba(255,255,255,0.18)] active:translate-y-0 active:scale-[0.985]"
      onClick={onClick}
      type="button"
    >
      <span className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_18%_12%,rgba(255,255,255,0.36),transparent_30%),linear-gradient(115deg,transparent,rgba(255,255,255,0.18)_42%,transparent_56%)] opacity-70 transition duration-500 group-hover:translate-x-3 group-hover:opacity-100" />
      <span className="pointer-events-none absolute inset-[1px] rounded-full border border-white/10" />

      <span className="relative grid h-[52px] w-[52px] place-items-center overflow-hidden rounded-full bg-white text-black shadow-[0_0_34px_rgba(255,255,255,0.24)]">
        <span className="absolute inset-0 bg-[radial-gradient(circle_at_35%_20%,#ffffff,rgba(255,255,255,0)_45%),linear-gradient(135deg,#f8fafc,#a9d9ff_48%,#ffffff)]" />
        <span className="relative flex h-7 items-end justify-center gap-[3px]">
          <span className="h-[10px] w-[3px] rounded-full bg-black/75 transition-all duration-300 group-hover:h-[16px]" />
          <span className="h-[19px] w-[3px] rounded-full bg-black transition-all duration-300 group-hover:h-[11px]" />
          <span className="h-[14px] w-[3px] rounded-full bg-black/70 transition-all duration-300 group-hover:h-[21px]" />
          <span className="h-[8px] w-[3px] rounded-full bg-black/55 transition-all duration-300 group-hover:h-[13px]" />
        </span>
      </span>

      <span className="relative ml-5 flex flex-col items-start gap-1 text-left">
        <span className="text-[12px] font-black uppercase leading-none tracking-[0.28em]">Sound On</span>
        <span className="text-[9px] font-semibold uppercase leading-none tracking-[0.22em] text-white/42">
          Tap to enter
        </span>
      </span>
    </button>
  );
}

function IntroScreen({ onStart }) {
  return (
    <section className="relative z-20 flex min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-black text-white">
      <IntroBackground />

      <div className="pointer-events-none absolute left-[13.4vw] top-[4.1vh] z-10 whitespace-nowrap text-[10px] font-semibold uppercase leading-none tracking-[0.24em] text-zinc-500 sm:text-xs">
        INTRO <span className="px-2 text-zinc-700">/</span> SOUND ON
        <span className="px-2 text-zinc-700">/</span> QTUNG HOME
      </div>

      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <p className="mb-5 text-[10px] font-semibold uppercase tracking-[0.42em] text-white/36">
          Portfolio Entry
        </p>
        <h1 className="max-w-[820px] text-[clamp(58px,9vw,138px)] font-black uppercase leading-[0.78] tracking-[-0.085em] text-white drop-shadow-[0_0_34px_rgba(255,255,255,0.24)]">
          Qtung's Home
        </h1>
        <SoundOnButton onClick={onStart} />
      </div>

      <div className="pointer-events-none absolute bottom-[4.2vh] left-[13.7vw] z-10 text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-500 sm:text-xs">
        2026
      </div>
      <div className="pointer-events-none absolute bottom-[4.2vh] right-[13.6vw] z-10 text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-500 sm:text-xs">
        QTUNG.HOME
      </div>
    </section>
  );
}

function WebGLHero() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const scene = new THREE.Scene();
    const textures = [];
    const geometries = [];
    const materials = [];
    let animationFrame = 0;

    scene.background = new THREE.Color("#000000");

    const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 80);
    camera.position.set(0, 0.08, 9.55);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setClearColor("#000000", 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    scene.add(new THREE.AmbientLight("#ffffff", 0.38));

    const keyLight = new THREE.DirectionalLight("#ffffff", 2.4);
    keyLight.position.set(3.5, 4.2, 5.2);
    scene.add(keyLight);

    const blueLight = new THREE.PointLight("#126bff", 4.2, 10);
    blueLight.position.set(-3.6, 0.8, 3.8);
    scene.add(blueLight);

    const amberLight = new THREE.PointLight("#f5b04a", 2.1, 10);
    amberLight.position.set(3.7, -1.1, 3.2);
    scene.add(amberLight);

    const heroTexture = makeHeroTexture();
    const heroGlowTexture = makeHeroTexture({ glow: true });
    textures.push(heroTexture);
    textures.push(heroGlowTexture);

    const heroGeometry = new THREE.PlaneGeometry(1, 1);
    geometries.push(heroGeometry);

    const heroMaterial = new THREE.MeshBasicMaterial({
      alphaTest: 0.04,
      depthTest: true,
      depthWrite: true,
      map: heroTexture,
      toneMapped: false,
    });
    materials.push(heroMaterial);

    const heroGlowMaterial = new THREE.MeshBasicMaterial({
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      map: heroGlowTexture,
      opacity: 0.55,
      toneMapped: false,
      transparent: true,
    });
    materials.push(heroGlowMaterial);

    const heroGlow = new THREE.Mesh(heroGeometry, heroGlowMaterial);
    heroGlow.position.set(0, 0.03, -0.025);
    scene.add(heroGlow);

    const hero = new THREE.Mesh(heroGeometry, heroMaterial);
    hero.position.set(0, 0.03, 0);
    scene.add(hero);

    const alphaMap = makeAlphaTexture();
    textures.push(alphaMap);

    const orbitRoot = new THREE.Group();
    orbitRoot.rotation.set(RING_TILT_X, 0, RING_TILT_Z);
    orbitRoot.position.y = RING_LIFT;
    scene.add(orbitRoot);

    const ring = new THREE.Group();
    ring.rotation.y = RING_INITIAL_Y;
    orbitRoot.add(ring);

    const cardMaterials = [];

    for (let i = 0; i < CARD_COUNT; i += 1) {
      const centerAngle = i * CARD_STEP;
      const thetaStart = centerAngle - CARD_THETA / 2;
      const geometry = new THREE.CylinderGeometry(
        RADIUS,
        RADIUS,
        CARD_HEIGHT,
        72,
        8,
        true,
        thetaStart,
        CARD_THETA,
      );
      geometries.push(geometry);

      const texture = makeGradientTexture(GRADIENTS[i % GRADIENTS.length], i);
      textures.push(texture);

      const material = new THREE.MeshPhysicalMaterial({
        alphaMap,
        alphaTest: 0.055,
        clearcoat: 1,
        clearcoatRoughness: 0.045,
        color: "#ffffff",
        depthTest: true,
        depthWrite: true,
        emissive: "#ffffff",
        emissiveIntensity: 0.24,
        emissiveMap: texture,
        map: texture,
        metalness: 0.7,
        reflectivity: 1,
        roughness: 0.1,
        side: THREE.DoubleSide,
      });
      materials.push(material);
      cardMaterials.push(material);

      const card = new THREE.Mesh(geometry, material);
      card.userData.centerAngle = centerAngle;
      ring.add(card);
    }

    function resize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();

      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);

      const viewport = visibleViewportAtZ(camera, 0);
      const heroWidth = Math.min(viewport.width * 0.94, 9.2);
      const ringScale = Math.min(0.9, Math.max(0.66, viewport.width / 12.25));

      hero.scale.set(heroWidth, heroWidth / HERO_ASPECT, 1);
      heroGlow.scale.set(heroWidth * 1.012, (heroWidth / HERO_ASPECT) * 1.012, 1);
      orbitRoot.scale.setScalar(ringScale);
    }

    const clock = new THREE.Clock();
    const cardWorldPosition = new THREE.Vector3();

    function animate() {
      const delta = clock.getDelta();
      ring.rotation.y += delta * ORBIT_SPEED;

      for (let i = 0; i < ring.children.length; i += 1) {
        const card = ring.children[i];
        const material = cardMaterials[i];
        card.getWorldPosition(cardWorldPosition);
        const front = THREE.MathUtils.smoothstep(cardWorldPosition.z, -0.35, 1.45);
        const brightness = THREE.MathUtils.lerp(0.08, 1.34, front);

        material.color.setScalar(brightness);
        material.clearcoat = THREE.MathUtils.lerp(0.35, 1, front);
        material.emissiveIntensity = THREE.MathUtils.lerp(0, 0.46, front);
        material.roughness = THREE.MathUtils.lerp(0.38, 0.09, front);
      }

      renderer.render(scene, camera);
      animationFrame = requestAnimationFrame(animate);
    }

    window.addEventListener("resize", resize);
    resize();
    animate();

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      textures.forEach((texture) => texture.dispose());
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}

function OverlayUI() {
  return (
    <>
      <div className="pointer-events-none absolute inset-0 z-10 font-sans text-[10px] font-semibold uppercase leading-none tracking-[0.18em] text-zinc-500 sm:text-xs">
        <div className="absolute left-[13.4vw] top-[4.1vh] whitespace-nowrap">
          QTUNG <span className="px-2 text-zinc-700">/</span> LIFE ARCHIVE
          <span className="px-2 text-zinc-700">/</span> PORTFOLIO HOME
        </div>
        <div className="absolute bottom-[4.2vh] left-[13.7vw]">2026</div>
        <div className="absolute bottom-[4.2vh] right-[13.6vw]">QTUNG.HOME</div>
      </div>

      <div className="pointer-events-none absolute left-[19vw] top-[56%] z-10 max-w-[150px] text-[clamp(11px,0.78vw,14px)] font-bold leading-[0.96] tracking-[-0.035em] text-white/90">
        (14) Life Moments Added,
      </div>
      <div className="pointer-events-none absolute right-[18.5vw] top-[47.8%] z-10 max-w-[150px] text-[clamp(11px,0.78vw,14px)] font-bold leading-[0.96] tracking-[-0.035em] text-white/90">
        Personal Archive & Portfolio Frames
      </div>
    </>
  );
}

function App() {
  const audioRef = useRef(null);
  const [introComplete, setIntroComplete] = useState(false);

  const handleStart = () => {
    const audio = audioRef.current;

    if (audio) {
      audio.volume = 0.42;
      audio.loop = true;
      audio.play().catch(() => {});
    }

    setIntroComplete(true);
  };

  return (
    <main className="relative min-h-[100dvh] w-screen overflow-hidden bg-black text-white">
      <audio loop playsInline preload="auto" ref={audioRef} src={backgroundMusic} />

      {introComplete ? (
        <>
          <WebGLHero />
          <div className="pointer-events-none absolute inset-0 z-[5] bg-[radial-gradient(circle_at_50%_48%,transparent_0_31%,rgba(0,0,0,0.24)_52%,#000_88%)]" />
          <OverlayUI />
        </>
      ) : (
        <IntroScreen onStart={handleStart} />
      )}
    </main>
  );
}

export default App;
