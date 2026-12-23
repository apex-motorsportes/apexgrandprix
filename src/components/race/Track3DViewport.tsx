import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { getCircuitRealMeta, getElevatedCircuitPoints, CircuitBiome } from '../../data/circuitsReal';
import { Circuit, LiveCarState, WeatherCondition } from '../../types/game';

export type Track3DCamera = 'aerial' | 'follow' | 'side' | 'cockpit' | 'corner' | 'pit' | 'start';

interface Track3DViewportProps {
  circuit: Circuit;
  cars: LiveCarState[];
  weather: WeatherCondition;
  selectedDriverId: string | null;
  cameraMode: Track3DCamera;
  heightClass?: string;
  interactiveOrbit?: boolean;
}

const BIOME_PALETTE: Record<CircuitBiome, { ground: string; skyDry: string; fogDry: string; propColor: string }> = {
  classic: { ground: '#1E2D1C', skyDry: '#1C2638', fogDry: '#182130', propColor: '#2A4326' },
  forest: { ground: '#162617', skyDry: '#1B2838', fogDry: '#162230', propColor: '#1E3C20' },
  urban: { ground: '#1B1F27', skyDry: '#161B28', fogDry: '#131722', propColor: '#2A303E' },
  desert: { ground: '#3C3023', skyDry: '#241B19', fogDry: '#211917', propColor: '#544331' },
  coastal: { ground: '#17252B', skyDry: '#182A3D', fogDry: '#142334', propColor: '#223640' },
  alpine: { ground: '#1A281E', skyDry: '#192638', fogDry: '#162232', propColor: '#213B2A' },
};

function toWorld(pt: { x: number; y: number; z: number }, elevScale: number): THREE.Vector3 {
  // Center normalized 0..1000, 0..600 onto -48..+48, -28..+28 world units
  return new THREE.Vector3((pt.x - 500) * 0.092, pt.z * elevScale, (pt.y - 300) * 0.092);
}

/**
 * Generates an extruded smooth 3D track ribbon with kerbs & pit lane matching the exact elevated spline.
 */
function buildTrackRibbon(curve: THREE.CatmullRomCurve3, width: number, segments = 240, yOffset = 0) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t % 1);
    const tangent = curve.getTangentAt(t % 1).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    const hw = width / 2;
    const l = p.clone().addScaledVector(right, -hw);
    const r = p.clone().addScaledVector(right, hw);
    positions.push(l.x, l.y + yOffset, l.z, r.x, r.y + yOffset, r.z);
    uvs.push(0, t * 28, 1, t * 28);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createAsphaltTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#24272F';
  ctx.fillRect(0, 0, 128, 128);
  // Subtle rubbered racing line
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, '#383C47');
  grad.addColorStop(0.12, '#22252C');
  grad.addColorStop(0.5, '#1B1E24');
  grad.addColorStop(0.88, '#22252C');
  grad.addColorStop(1, '#383C47');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  // White track limits
  ctx.fillStyle = '#E4E4E7';
  ctx.fillRect(4, 0, 3, 128);
  ctx.fillRect(121, 0, 3, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createKerbTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#E11D2E';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#F4F4F5';
  ctx.fillRect(0, 64, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeMiniCar(color: string, isPlayer: boolean): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#111318', roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 1.38), bodyMat);
  body.position.y = 0.16;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.56), bodyMat);
  nose.position.set(0, 0.14, 0.85);
  const fw = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.2), bodyMat);
  fw.position.set(0, 0.1, 1.05);
  const rw = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.18), darkMat);
  rw.position.set(0, 0.34, -0.68);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: isPlayer ? '#FACC15' : '#FFFFFF' }));
  helmet.position.set(0, 0.3, 0.1);
  g.add(body, nose, fw, rw, helmet);

  if (isPlayer) {
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.92, 18),
      new THREE.MeshBasicMaterial({ color: '#FACC15', side: THREE.DoubleSide })
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.y = 0.05;
    g.add(marker);
  }
  return g;
}

export function Track3DViewport({
  circuit,
  cars,
  weather,
  selectedDriverId,
  cameraMode,
  heightClass = 'h-[380px] sm:h-[470px]',
  interactiveOrbit = true,
}: Track3DViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const carsRef = useRef<LiveCarState[]>(cars);
  const weatherRef = useRef<WeatherCondition>(weather);
  const camModeRef = useRef<Track3DCamera>(cameraMode);
  const selRef = useRef<string | null>(selectedDriverId);

  useEffect(() => { carsRef.current = cars; }, [cars]);
  useEffect(() => { weatherRef.current = weather; }, [weather]);
  useEffect(() => { camModeRef.current = cameraMode; }, [cameraMode]);
  useEffect(() => { selRef.current = selectedDriverId; }, [selectedDriverId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugExt ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(rendererStr);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 400);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const meta = getCircuitRealMeta(circuit.id);
    const biome = BIOME_PALETTE[meta.biome];
    const elevScale = Math.max(2.2, Math.min(8.5, meta.elevationRangeM * 0.085));
    const elevated = getElevatedCircuitPoints(circuit);
    const curvePts = elevated.map((p) => toWorld(p, elevScale));
    const curve = new THREE.CatmullRomCurve3(curvePts, true);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(biome.skyDry);
    scene.fog = new THREE.Fog(biome.fogDry, 55, 165);

    const camera = new THREE.PerspectiveCamera(44, (container.clientWidth || 640) / (container.clientHeight || 400), 0.2, 260);
    camera.position.set(0, 56, 56);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enabled = interactiveOrbit;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minDistance = 4;
    controls.maxDistance = 125;

    // Dynamic lighting
    const hemi = new THREE.HemisphereLight('#E0F2FE', biome.ground, 0.9);
    const sun = new THREE.DirectionalLight('#FFF7ED', 1.9);
    sun.position.set(42, 65, 38);
    scene.add(hemi, sun);

    // Terrain ground plane
    const groundGeo = new THREE.PlaneGeometry(240, 240);
    const groundMat = new THREE.MeshStandardMaterial({ color: biome.ground, roughness: 0.92, metalness: 0.06 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.35;
    scene.add(ground);

    // Track Kerb outer edge
    const kerbTex = createKerbTexture();
    const kerbGeo = buildTrackRibbon(curve, 4.15, 220, -0.02);
    const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.75 });
    scene.add(new THREE.Mesh(kerbGeo, kerbMat));

    // Main Elevated Asphalt Ribbon
    const asphaltTex = createAsphaltTexture();
    const asphaltGeo = buildTrackRibbon(curve, 3.35, 220, 0.03);
    const asphaltMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.68, metalness: 0.1 });
    scene.add(new THREE.Mesh(asphaltGeo, asphaltMat));

    // Start / Finish Gantry & Pit Building Architecture
    const startPt = curve.getPointAt(0);
    const startTan = curve.getTangentAt(0).normalize();
    const startRight = new THREE.Vector3().crossVectors(startTan, new THREE.Vector3(0, 1, 0)).normalize();
    const startYaw = Math.atan2(startTan.x, startTan.z);

    const gantry = new THREE.Group();
    gantry.position.copy(startPt);
    gantry.rotation.y = startYaw;
    const gMat = new THREE.MeshStandardMaterial({ color: '#1E232D', roughness: 0.4, metalness: 0.7 });
    const gRed = new THREE.MeshBasicMaterial({ color: '#E11D2E' });
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.2, 0.4), gMat); pL.position.set(-2.3, 1.6, 0);
    const pR = pL.clone(); pR.position.x = 2.3;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.65, 0.55), gMat); bar.position.set(0, 3.1, 0);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.12, 0.6), gRed); strip.position.set(0, 2.9, 0);
    gantry.add(pL, pR, bar, strip);
    scene.add(gantry);

    // Pit lane strip & Garages / Control Tower parallel to main straight
    const pitGroup = new THREE.Group();
    pitGroup.position.copy(startPt).addScaledVector(startRight, 4.6);
    pitGroup.rotation.y = startYaw;
    const pitLane = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 22), new THREE.MeshStandardMaterial({ color: '#1C2029', roughness: 0.75 }));
    pitLane.position.set(-1.3, 0.02, -2);
    const pitBuild = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 18), new THREE.MeshStandardMaterial({ color: '#181C24', roughness: 0.55, metalness: 0.4 }));
    pitBuild.position.set(1.5, 1.1, -2);
    const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.16, 18.1), gRed);
    roofStripe.position.set(1.5, 2.25, -2);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6.2, 1.8), gMat);
    tower.position.set(2.2, 3.1, 7.5);
    // Main Grandstand opposite pits
    const grandstand = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 19), new THREE.MeshStandardMaterial({ color: '#272C38', roughness: 0.65 }));
    grandstand.position.set(-9.2, 1.3, -1);
    pitGroup.add(pitLane, pitBuild, roofStripe, tower, grandstand);
    scene.add(pitGroup);

    // Biome-specific instanced scenery (trees for forest/alpine/classic, skyline towers for urban/coastal, dunes for desert)
    const count = isSoftwareGl ? 36 : 85;
    const propGeo =
      meta.biome === 'urban' || meta.biome === 'coastal'
        ? new THREE.BoxGeometry(2.2, 1, 2.2)
        : meta.biome === 'desert'
        ? new THREE.ConeGeometry(3.2, 1, 6)
        : new THREE.ConeGeometry(1.3, 1, 6);
    const propMat = new THREE.MeshStandardMaterial({ color: biome.propColor, roughness: 0.85 });
    const inst = new THREE.InstancedMesh(propGeo, propMat, count);
    const dummy = new THREE.Object3D();
    let placed = 0;
    for (let i = 0; i < count * 4 && placed < count; i++) {
      const a = (i * 2.399) % (Math.PI * 2);
      const rad = 20 + ((i * 7) % 48);
      const x = Math.cos(a) * rad * 1.15;
      const z = Math.sin(a) * rad * 0.82;
      // Keep scenery outside the asphalt corridor
      let tooClose = false;
      for (let s = 0; s < curvePts.length; s += 8) {
        if (Math.hypot(curvePts[s].x - x, curvePts[s].z - z) < 7.5) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      const h = meta.biome === 'urban' ? 4 + (i % 9) : meta.biome === 'desert' ? 1.8 + (i % 3) : 2.8 + (i % 4);
      dummy.position.set(x, h / 2 - 0.3, z);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(placed++, dummy.matrix);
    }
    inst.count = placed;
    scene.add(inst);

    // Rain particle system (hidden on dry)
    const rainCount = isSoftwareGl ? 220 : 650;
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 120;
      rainPos[i * 3 + 1] = Math.random() * 40;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({ color: '#BAE6FD', size: 0.25, transparent: true, opacity: 0.6 });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    rainPoints.visible = false;
    scene.add(rainPoints);

    // Car mesh pool keyed by driverId
    const carMeshes = new Map<string, THREE.Group>();
    const camTargetPos = new THREE.Vector3(0, 56, 56);
    const camTargetLook = new THREE.Vector3(0, 0, 0);

    let rafId = 0;
    let disposed = false;

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const curWeather = weatherRef.current;
      const isRain = curWeather === 'rain';
      const isWet = isRain || curWeather === 'damp';
      scene.background = new THREE.Color(isRain ? '#0F1724' : curWeather === 'cloudy' ? '#17202E' : biome.skyDry);
      asphaltMat.roughness = isWet ? 0.2 : 0.68;
      asphaltMat.metalness = isWet ? 0.52 : 0.1;
      rainPoints.visible = isWet;
      if (isWet) {
        const arr = rainGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < rainCount; i++) {
          arr[i * 3 + 1] -= isRain ? 0.85 : 0.4;
          if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 38;
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      // Sync cars along the EXACT elevated curve
      const liveCars = carsRef.current;
      liveCars.forEach((c) => {
        let mesh = carMeshes.get(c.driverId);
        if (!mesh) {
          mesh = makeMiniCar(c.primaryColor, c.isPlayer);
          carMeshes.set(c.driverId, mesh);
          scene.add(mesh);
        }
        if (c.status === 'DNF') {
          mesh.visible = false;
          return;
        }
        mesh.visible = true;
        const p = curve.getPointAt(((c.lapProgress % 1) + 1) % 1);
        const tan = curve.getTangentAt(((c.lapProgress % 1) + 1) % 1).normalize();
        const right = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
        if (c.inPit) {
          mesh.position.copy(p).addScaledVector(right, 3.3);
        } else {
          mesh.position.copy(p).addScaledVector(right, (c.position % 2 === 0 ? 0.55 : -0.55));
        }
        mesh.position.y += 0.05;
        mesh.lookAt(mesh.position.clone().add(tan));
      });

      // Camera modes
      const cm = camModeRef.current;
      const focusCar =
        liveCars.find((c) => c.driverId === selRef.current) ||
        liveCars.find((c) => c.isPlayer) ||
        liveCars[0];

      if (cm === 'aerial') {
        if (!interactiveOrbit || liveCars.length === 0) {
          camTargetPos.set(0, 58, 52);
          camTargetLook.set(0, 0, 0);
        }
      } else if (cm === 'pit') {
        const pitPos = startPt.clone().addScaledVector(startRight, 9.5).addScaledVector(startTan, -6);
        camTargetPos.set(pitPos.x, pitPos.y + 7.5, pitPos.z);
        camTargetLook.copy(startPt).addScaledVector(startRight, 3.2);
      } else if (cm === 'start') {
        const stCam = startPt.clone().addScaledVector(startTan, -12).addScaledVector(startRight, -5);
        camTargetPos.set(stCam.x, stCam.y + 4.8, stCam.z);
        camTargetLook.copy(startPt);
      } else if (cm === 'corner') {
        const cp = curve.getPointAt(0.18);
        camTargetPos.set(cp.x + 11, cp.y + 7.5, cp.z + 11);
        camTargetLook.copy(cp);
      } else if (focusCar) {
        const fm = carMeshes.get(focusCar.driverId);
        const ft = curve.getTangentAt(((focusCar.lapProgress % 1) + 1) % 1).normalize();
        const fr = new THREE.Vector3().crossVectors(ft, new THREE.Vector3(0, 1, 0)).normalize();
        if (fm) {
          if (cm === 'cockpit') {
            camTargetPos.copy(fm.position).add(new THREE.Vector3(0, 1.15, 0)).addScaledVector(ft, -0.35);
            camTargetLook.copy(fm.position).addScaledVector(ft, 8).add(new THREE.Vector3(0, 0.25, 0));
          } else if (cm === 'side') {
            camTargetPos.copy(fm.position).addScaledVector(fr, 7.5).add(new THREE.Vector3(0, 3.2, 0));
            camTargetLook.copy(fm.position);
          } else {
            // follow
            camTargetPos.copy(fm.position).addScaledVector(ft, -7.2).add(new THREE.Vector3(0, 4.2, 0));
            camTargetLook.copy(fm.position).addScaledVector(ft, 2.5);
          }
        }
      }

      if (cm !== 'aerial') {
        camera.position.lerp(camTargetPos, 0.11);
        controls.target.lerp(camTargetLook, 0.14);
      }
      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const ro = new ResizeObserver(() => {
      if (!container || disposed) return;
      const nw = Math.max(1, container.clientWidth);
      const nh = Math.max(1, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    return () => {
      disposed = true;
      ro.disconnect();
      cancelAnimationFrame(rafId);
      controls.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      kerbGeo.dispose();
      kerbMat.dispose();
      asphaltGeo.dispose();
      asphaltMat.dispose();
      asphaltTex.dispose();
      kerbTex.dispose();
      propGeo.dispose();
      propMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      renderer.dispose();
    };
  }, [circuit, interactiveOrbit]);

  return (
    <div className={`relative w-full ${heightClass} rounded-lg border border-white/10 overflow-hidden bg-[#0B0D10]`}>
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute top-3 left-3 bg-[#0B0D10]/90 border border-white/12 px-2.5 py-1 rounded text-[10px] font-mono text-zinc-200 uppercase">
        {circuit.name} · 3D LIVE ({weather.toUpperCase()})
      </div>
    </div>
  );
}
