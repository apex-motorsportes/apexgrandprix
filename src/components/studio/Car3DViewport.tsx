import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCw, Video } from 'lucide-react';
import { TeamLivery } from '../../types/game';

interface Car3DViewportProps {
  livery: TeamLivery;
  carNumber?: number;
  teamShort?: string;
  heightClass?: string;
  showDock?: boolean;
}

type CamPreset = 'hero' | 'front34' | 'side' | 'top' | 'rear' | 'cockpit';

const CAM_PRESETS: Record<CamPreset, { label: string; pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { label: '3/4', pos: [4.55, 1.72, 3.95], target: [0.05, 0.42, 0] },
  front34: { label: 'Bico', pos: [5.25, 1.08, 1.65], target: [1.3, 0.32, 0] },
  side: { label: 'Lateral', pos: [0.0, 1.02, 5.95], target: [0, 0.42, 0] },
  top: { label: 'Superior', pos: [0.05, 6.85, 0.3], target: [0, 0.25, 0] },
  rear: { label: 'Traseira', pos: [-4.65, 1.48, -2.55], target: [-0.4, 0.46, 0] },
  cockpit: { label: 'Cockpit', pos: [0.52, 1.26, 0.58], target: [2.4, 0.35, 0] },
};

function createCarbonTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#15181E';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      ctx.fillStyle = (x + y) % 16 === 0 ? '#20242D' : '#111318';
      ctx.fillRect(x, y, 4, 8);
      ctx.fillStyle = (x + y) % 16 === 0 ? '#181C24' : '#262B35';
      ctx.fillRect(x + 4, y, 4, 8);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

function paintLiveryCanvas(canvas: HTMLCanvasElement, livery: TeamLivery, carNumber: number, teamShort: string) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  // Base paint or smooth aerodynamic gradient
  if (livery.useGradient) {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, livery.primaryColor);
    grad.addColorStop(0.5, livery.gradientColor || livery.secondaryColor);
    grad.addColorStop(1, livery.secondaryColor);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = livery.primaryColor;
  }
  ctx.fillRect(0, 0, w, h);

  // Subtle exposed carbon floor trim band
  ctx.fillStyle = 'rgba(10,12,16,0.28)';
  ctx.fillRect(0, h * 0.84, w, h * 0.16);

  // Pattern layer
  ctx.save();
  switch (livery.pattern) {
    case 'stripes':
      ctx.fillStyle = livery.secondaryColor;
      ctx.fillRect(0, h * 0.34, w, h * 0.26);
      ctx.fillStyle = livery.accentColor;
      ctx.fillRect(0, h * 0.295, w, h * 0.04);
      ctx.fillRect(0, h * 0.61, w, h * 0.04);
      break;
    case 'chevron':
      ctx.fillStyle = livery.secondaryColor;
      ctx.beginPath();
      ctx.moveTo(w * 0.14, 0);
      ctx.lineTo(w * 0.62, h * 0.5);
      ctx.lineTo(w * 0.14, h);
      ctx.lineTo(w * 0.42, h);
      ctx.lineTo(w * 0.88, h * 0.5);
      ctx.lineTo(w * 0.42, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = livery.accentColor;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(w * 0.14, 0);
      ctx.lineTo(w * 0.62, h * 0.5);
      ctx.lineTo(w * 0.14, h);
      ctx.stroke();
      break;
    case 'split':
      ctx.fillStyle = livery.secondaryColor;
      ctx.fillRect(0, h * 0.5, w, h * 0.5);
      ctx.fillStyle = livery.accentColor;
      ctx.fillRect(0, h * 0.475, w, h * 0.05);
      break;
    case 'wedge':
      ctx.fillStyle = livery.secondaryColor;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(w * 0.68, h);
      ctx.lineTo(w * 0.34, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = livery.accentColor;
      ctx.beginPath();
      ctx.moveTo(w * 0.68, h);
      ctx.lineTo(w * 0.74, h);
      ctx.lineTo(w * 0.4, 0);
      ctx.lineTo(w * 0.34, 0);
      ctx.closePath();
      ctx.fill();
      break;
    case 'wings':
      ctx.fillStyle = livery.secondaryColor;
      ctx.fillRect(0, 0, w, h * 0.15);
      ctx.fillRect(0, h * 0.85, w, h * 0.15);
      ctx.fillStyle = livery.accentColor;
      ctx.beginPath();
      ctx.moveTo(w * 0.05, h * 0.5);
      ctx.lineTo(w * 0.95, h * 0.16);
      ctx.lineTo(w * 0.95, h * 0.27);
      ctx.lineTo(w * 0.24, h * 0.5);
      ctx.lineTo(w * 0.95, h * 0.73);
      ctx.lineTo(w * 0.95, h * 0.84);
      ctx.closePath();
      ctx.fill();
      break;
    case 'gradient_flow':
      ctx.strokeStyle = livery.accentColor;
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.76);
      ctx.bezierCurveTo(w * 0.32, h * 0.18, w * 0.66, h * 0.82, w, h * 0.2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.83);
      ctx.bezierCurveTo(w * 0.32, h * 0.25, w * 0.66, h * 0.89, w, h * 0.27);
      ctx.stroke();
      break;
    case 'minimal':
      ctx.fillStyle = livery.accentColor;
      ctx.fillRect(0, h * 0.48, w, h * 0.045);
      ctx.fillStyle = livery.secondaryColor;
      ctx.fillRect(w * 0.05, h * 0.54, w * 0.9, h * 0.015);
      break;
  }
  ctx.restore();

  // Sponsor wordmark
  const sponsor = (livery.sponsorPanelText || teamShort || 'APEX').toUpperCase().slice(0, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = '800 52px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sponsor, w * 0.5, h * 0.49);

  // Subtle racing stripe edge highlight
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, h * 0.02, w, 4);
  ctx.fillRect(0, h * 0.97, w, 4);

  if (livery.numberPlacement !== 'minimal_nose') {
    ctx.fillStyle = livery.accentColor;
    ctx.font = '900 84px monospace';
    ctx.fillText(String(carNumber), livery.numberPlacement === 'side_large' ? w * 0.78 : w * 0.2, h * 0.28);
  }
}

function getFinishProps(finish: TeamLivery['finish']) {
  switch (finish) {
    case 'matte':
      return { roughness: 0.8, metalness: 0.08, clearcoat: 0.05, clearcoatRoughness: 0.72 };
    case 'metallic':
      return { roughness: 0.19, metalness: 0.76, clearcoat: 0.95, clearcoatRoughness: 0.1 };
    case 'satin':
      return { roughness: 0.4, metalness: 0.36, clearcoat: 0.38, clearcoatRoughness: 0.35 };
    case 'gloss':
    default:
      return { roughness: 0.22, metalness: 0.2, clearcoat: 1.0, clearcoatRoughness: 0.06 };
  }
}

/**
 * Helper to create a curved strut between two 3D points (wishbone/pushrod suspension).
 */
function makeStrut(p1: THREE.Vector3, p2: THREE.Vector3, radius: number, mat: THREE.Material): THREE.Mesh {
  const curve = new THREE.LineCurve3(p1, p2);
  const geo = new THREE.TubeGeometry(curve, 1, radius, 6, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Reconstructed high-detail procedural 2026 Formula 1 monoposto.
 * Accurate proportions: wheelbase ~3.4m, overall length ~5.4m, width ~1.9m.
 */
function buildRealisticF1Car(
  paintMat: THREE.MeshPhysicalMaterial,
  secondaryMat: THREE.MeshPhysicalMaterial,
  accentMat: THREE.MeshPhysicalMaterial,
  carbonMat: THREE.MeshStandardMaterial,
  tireMat: THREE.MeshStandardMaterial,
  rimMat: THREE.MeshStandardMaterial,
  metalMat: THREE.MeshStandardMaterial,
  brakeMat: THREE.MeshStandardMaterial
) {
  const car = new THREE.Group();

  // 1. VENTURI FLOOR & EDGE STRAKES (Extruded aerodynamic floor silhouette)
  const floorShape = new THREE.Shape();
  floorShape.moveTo(-2.05, -0.52);
  floorShape.lineTo(-1.25, -0.78);
  floorShape.lineTo(0.88, -0.82);
  floorShape.lineTo(1.22, -0.64);
  floorShape.lineTo(1.28, -0.34);
  floorShape.lineTo(1.28, 0.34);
  floorShape.lineTo(1.22, 0.64);
  floorShape.lineTo(0.88, 0.82);
  floorShape.lineTo(-1.25, 0.78);
  floorShape.lineTo(-2.05, 0.52);
  floorShape.closePath();

  const floorGeo = new THREE.ExtrudeGeometry(floorShape, { depth: 0.045, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 });
  floorGeo.rotateX(-Math.PI / 2);
  const floorMesh = new THREE.Mesh(floorGeo, carbonMat);
  floorMesh.position.y = 0.08;
  floorMesh.castShadow = true;
  floorMesh.receiveShadow = true;
  car.add(floorMesh);

  // Floor edge accent winglet & Venturi fences
  for (const side of [-1, 1]) {
    const edgeLip = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.045, 0.035), accentMat);
    edgeLip.position.set(-0.18, 0.13, side * 0.82);
    car.add(edgeLip);
    for (let i = 0; i < 3; i++) {
      const fence = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.018), carbonMat);
      fence.position.set(1.06, 0.18, side * (0.34 + i * 0.14));
      fence.rotation.y = side * -0.18;
      car.add(fence);
    }
  }

  // Rear Diffuser multi-strake ramp
  const diffRamp = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.18, 0.96), carbonMat);
  diffRamp.position.set(-1.92, 0.2, 0);
  diffRamp.rotation.z = -0.26;
  car.add(diffRamp);
  for (let i = -2; i <= 2; i++) {
    const strake = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.022), carbonMat);
    strake.position.set(-1.98, 0.21, i * 0.19);
    strake.rotation.z = -0.18;
    car.add(strake);
  }

  // 2. SCULPTED MONOCOQUE CHASSIS & TAPERED NOSECONE (Side profile extruded & beveled)
  const monoShape = new THREE.Shape();
  monoShape.moveTo(-1.82, 0.16);
  monoShape.lineTo(1.12, 0.16);
  monoShape.lineTo(2.74, 0.15);
  monoShape.quadraticCurveTo(2.86, 0.17, 2.86, 0.22);
  monoShape.quadraticCurveTo(2.45, 0.34, 1.52, 0.49);
  monoShape.lineTo(0.84, 0.62); // front bulkhead top
  monoShape.lineTo(0.68, 0.61); // cockpit rim front
  monoShape.lineTo(-0.08, 0.62); // behind cockpit
  monoShape.lineTo(-0.18, 0.96); // roll hoop peak
  monoShape.quadraticCurveTo(-0.62, 0.92, -1.25, 0.72); // engine cover sweep
  monoShape.lineTo(-1.85, 0.48); // coke bottle tail
  monoShape.closePath();

  const monoGeo = new THREE.ExtrudeGeometry(monoShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.075,
    bevelSize: 0.045,
    bevelSegments: 4,
  });
  monoGeo.translate(0, 0, -0.22);
  const monocoque = new THREE.Mesh(monoGeo, paintMat);
  monocoque.castShadow = true;
  monocoque.receiveShadow = true;
  car.add(monocoque);

  // Shark fin on engine cover
  const finShape = new THREE.Shape();
  finShape.moveTo(-0.32, 0.88);
  finShape.lineTo(-1.46, 0.78);
  finShape.lineTo(-1.58, 0.56);
  finShape.lineTo(-0.42, 0.68);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
  finGeo.translate(0, 0, -0.011);
  const sharkFin = new THREE.Mesh(finGeo, secondaryMat);
  sharkFin.castShadow = true;
  car.add(sharkFin);

  // Airbox roll-hoop intake & T-Cam broadcast pod
  const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.2), carbonMat);
  airbox.position.set(-0.14, 0.91, 0);
  car.add(airbox);
  const tcamStem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.03), carbonMat);
  tcamStem.position.set(-0.12, 1.04, 0);
  const tcamBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.24), accentMat);
  tcamBar.position.set(-0.12, 1.1, 0);
  car.add(tcamStem, tcamBar);

  // 3. SCULPTED DOWNWASH SIDEPODS (Sleek teardrop contour with deep undercut)
  const podShape = new THREE.Shape();
  podShape.moveTo(-1.38, 0.18);
  podShape.lineTo(-0.5, 0.24);
  podShape.lineTo(0.84, 0.3);
  podShape.quadraticCurveTo(0.95, 0.42, 0.86, 0.54);
  podShape.quadraticCurveTo(0.28, 0.56, -0.35, 0.46);
  podShape.quadraticCurveTo(-0.98, 0.34, -1.38, 0.25);
  podShape.closePath();

  for (const side of [-1, 1]) {
    const podGeo = new THREE.ExtrudeGeometry(podShape, {
      depth: 0.38,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.035,
      bevelSegments: 4,
    });
    const pod = new THREE.Mesh(podGeo, paintMat);
    pod.position.set(0, 0, side > 0 ? 0.2 : -0.58);
    pod.castShadow = true;
    pod.receiveShadow = true;
    car.add(pod);

    // Dark sidepod cooling inlet
    const inlet = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.36), carbonMat);
    inlet.position.set(0.88, 0.45, side * 0.44);
    inlet.rotation.z = -0.18;
    car.add(inlet);

    // Accent speed stripe along sidepod shoulder
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.03, 0.045), accentMat);
    trim.position.set(-0.08, 0.54, side * 0.56);
    trim.rotation.z = -0.09;
    car.add(trim);

    // Cooling louver vents
    for (let i = 0; i < 4; i++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.16), carbonMat);
      vent.position.set(0.08 - i * 0.14, 0.56 - i * 0.015, side * 0.38);
      vent.rotation.y = side * 0.35;
      car.add(vent);
    }

    // Rearview mirror on sculpted stalk
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.028, 0.2), carbonMat);
    stalk.position.set(0.62, 0.62, side * 0.42);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.065, 0.14), secondaryMat);
    mirror.position.set(0.62, 0.66, side * 0.52);
    car.add(stalk, mirror);
  }

  // 4. COCKPIT, DRIVER HELMET & SMOOTH TITANIUM HALO
  const cockpitRecess = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.42), carbonMat);
  cockpitRecess.position.set(0.32, 0.58, 0);
  car.add(cockpitRecess);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 18), accentMat);
  helmet.scale.set(1.08, 0.96, 0.94);
  helmet.position.set(0.1, 0.72, 0);
  helmet.castShadow = true;
  car.add(helmet);

  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.142, 18, 12, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.3, Math.PI * 0.32),
    new THREE.MeshPhysicalMaterial({ color: '#090D16', roughness: 0.08, metalness: 0.92, clearcoat: 1 })
  );
  visor.position.set(0.11, 0.72, 0);
  visor.rotation.y = Math.PI / 2;
  car.add(visor);

  // Curved Halo built with CatmullRomCurve3 TubeGeometry
  const haloCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.76, -0.25),
    new THREE.Vector3(0.28, 0.81, -0.23),
    new THREE.Vector3(0.56, 0.8, -0.1),
    new THREE.Vector3(0.64, 0.79, 0),
    new THREE.Vector3(0.56, 0.8, 0.1),
    new THREE.Vector3(0.28, 0.81, 0.23),
    new THREE.Vector3(-0.08, 0.76, 0.25),
  ]);
  const haloTube = new THREE.Mesh(new THREE.TubeGeometry(haloCurve, 32, 0.028, 12, false), metalMat);
  haloTube.castShadow = true;
  car.add(haloTube);

  const haloCenterCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.64, 0.79, 0),
    new THREE.Vector3(0.76, 0.69, 0),
    new THREE.Vector3(0.88, 0.56, 0),
  ]);
  car.add(new THREE.Mesh(new THREE.TubeGeometry(haloCenterCurve, 12, 0.024, 10, false), metalMat));

  // 5. MULTI-ELEMENT FRONT WING (Swept back 2026 Active Aero silhouette)
  const frontWingGroup = new THREE.Group();
  frontWingGroup.name = 'frontWingGroup';

  const fwShape = new THREE.Shape();
  fwShape.moveTo(0.2, -0.94);
  fwShape.lineTo(0.32, 0);
  fwShape.lineTo(0.2, 0.94);
  fwShape.lineTo(-0.22, 0.94);
  fwShape.lineTo(-0.06, 0);
  fwShape.lineTo(-0.22, -0.94);
  fwShape.closePath();

  const fwMainGeo = new THREE.ExtrudeGeometry(fwShape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
  fwMainGeo.rotateX(-Math.PI / 2);
  const fwMain = new THREE.Mesh(fwMainGeo, paintMat);
  fwMain.position.set(2.58, 0.11, 0);
  fwMain.name = 'fwMain';
  fwMain.castShadow = true;
  frontWingGroup.add(fwMain);

  // Stacked upper active flaps
  for (let i = 0; i < 2; i++) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.024, 1.82), i === 0 ? secondaryMat : accentMat);
    flap.position.set(2.44 - i * 0.11, 0.165 + i * 0.055, 0);
    flap.rotation.z = 0.25 + i * 0.14;
    flap.castShadow = true;
    flap.name = i === 1 ? 'fwFlap' : 'fwFlapLow';
    frontWingGroup.add(flap);
  }

  // Sculpted curved endplates + diveplanes
  const epShape = new THREE.Shape();
  epShape.moveTo(-0.24, 0);
  epShape.lineTo(0.28, 0);
  epShape.quadraticCurveTo(0.3, 0.2, 0.14, 0.28);
  epShape.lineTo(-0.26, 0.28);
  epShape.closePath();
  for (const side of [-1, 1]) {
    const epGeo = new THREE.ExtrudeGeometry(epShape, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
    const ep = new THREE.Mesh(epGeo, accentMat);
    ep.position.set(2.52, 0.09, side * 0.94 - 0.012);
    ep.name = 'fwEndplate';
    frontWingGroup.add(ep);
  }
  car.add(frontWingGroup);

  // 6. SWAN-NECK REAR WING + BEAM WING (2026 Active Aero)
  const rearWingGroup = new THREE.Group();
  rearWingGroup.name = 'rearWingGroup';

  for (const side of [-1, 1]) {
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.84, 0.44, side * 0.08),
      new THREE.Vector3(-2.02, 0.72, side * 0.11),
      new THREE.Vector3(-2.08, 0.89, side * 0.12),
    ]);
    rearWingGroup.add(new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 12, 0.02, 8, false), carbonMat));
  }

  const beamWing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.86), carbonMat);
  beamWing.position.set(-2.02, 0.46, 0);
  beamWing.rotation.z = 0.22;
  rearWingGroup.add(beamWing);

  const rwMain = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 1.02), carbonMat);
  rwMain.position.set(-2.12, 0.78, 0);
  rwMain.rotation.z = 0.16;
  rwMain.name = 'rwMain';
  rwMain.castShadow = true;
  rearWingGroup.add(rwMain);

  const rwDrs = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 1.0), accentMat);
  rwDrs.position.set(-2.22, 0.92, 0);
  rwDrs.rotation.z = 0.26;
  rwDrs.name = 'rwDrs';
  rwDrs.castShadow = true;
  rearWingGroup.add(rwDrs);

  const drsPod = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.06), carbonMat);
  drsPod.position.set(-2.14, 0.89, 0);
  rearWingGroup.add(drsPod);

  for (const side of [-1, 1]) {
    const rwEnd = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.03), carbonMat);
    rwEnd.position.set(-2.14, 0.7, side * 0.52);
    rwEnd.castShadow = true;
    rwEnd.name = 'rwEnd';
    rearWingGroup.add(rwEnd);
  }
  car.add(rearWingGroup);

  // 7. REALISTIC 18-INCH WHEELS (Lathe profile + rounded shoulder + wheel cover + brake discs)
  const makeTireGeo = (radius: number, width: number) => {
    const hw = width / 2;
    const inner = radius * 0.6;
    const pts = [
      new THREE.Vector2(inner, -hw + 0.02),
      new THREE.Vector2(radius - 0.035, -hw),
      new THREE.Vector2(radius, -hw + 0.045),
      new THREE.Vector2(radius, hw - 0.045),
      new THREE.Vector2(radius - 0.035, hw),
      new THREE.Vector2(inner, hw - 0.02),
    ];
    const geo = new THREE.LatheGeometry(pts, 36);
    geo.rotateX(Math.PI / 2);
    return geo;
  };

  const wheelCoords: { x: number; r: number; z: number; w: number; anchorX: number }[] = [
    { x: 1.72, r: 0.34, z: 0.84, w: 0.31, anchorX: 1.54 },
    { x: 1.72, r: 0.34, z: -0.84, w: 0.31, anchorX: 1.54 },
    { x: -1.56, r: 0.36, z: 0.84, w: 0.42, anchorX: -1.42 },
    { x: -1.56, r: 0.36, z: -0.84, w: 0.42, anchorX: -1.42 },
  ];

  wheelCoords.forEach(({ x, r, z, w, anchorX }) => {
    const wg = new THREE.Group();
    wg.position.set(x, r, z);
    const side = Math.sign(z);

    const tire = new THREE.Mesh(makeTireGeo(r, w), tireMat);
    tire.castShadow = true;
    tire.receiveShadow = true;
    wg.add(tire);

    // Aero wheel cover
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.61, r * 0.61, w * 0.96, 24), rimMat);
    rim.rotation.x = Math.PI / 2;
    wg.add(rim);

    // Wheel nut
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, w + 0.03, 12), accentMat);
    nut.rotation.x = Math.PI / 2;
    wg.add(nut);

    // Compound sidewall stripe
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, 0.015, 8, 36), accentMat);
    ring.position.z = side * (w * 0.495);
    wg.add(ring);

    // Visible carbon brake disc & glowing caliper inside inner wheel face
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.48, 0.04, 18), brakeMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.z = -side * (w * 0.35);
    wg.add(disc);

    car.add(wg);

    // Double-wishbone + pushrod carbon suspension struts
    const hubTop = new THREE.Vector3(x, r + 0.14, z - side * (w * 0.42));
    const hubBot = new THREE.Vector3(x, r - 0.12, z - side * (w * 0.42));
    car.add(
      makeStrut(hubTop, new THREE.Vector3(anchorX + 0.18, r + 0.1, side * 0.22), 0.015, carbonMat),
      makeStrut(hubTop, new THREE.Vector3(anchorX - 0.24, r + 0.1, side * 0.22), 0.015, carbonMat),
      makeStrut(hubBot, new THREE.Vector3(anchorX + 0.2, r - 0.12, side * 0.22), 0.014, carbonMat),
      makeStrut(hubBot, new THREE.Vector3(anchorX - 0.26, r - 0.12, side * 0.22), 0.014, carbonMat),
      makeStrut(new THREE.Vector3(x, r, z - side * (w * 0.4)), new THREE.Vector3(anchorX + 0.02, r + 0.18, side * 0.24), 0.012, carbonMat)
    );
  });

  // Titanium exhaust + rear rain light LED
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.28, 14), metalMat);
  exhaust.rotation.z = Math.PI / 2;
  exhaust.position.set(-2.06, 0.31, 0);
  car.add(exhaust);

  const rainLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.14, 0.065),
    new THREE.MeshBasicMaterial({ color: '#E11D2E' })
  );
  rainLight.position.set(-2.22, 0.25, 0);
  car.add(rainLight);

  return car;
}

export function Car3DViewport({
  livery,
  carNumber = 1,
  teamShort = 'APEX',
  heightClass = 'h-[430px] sm:h-[520px]',
  showDock = true,
}: Car3DViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [preset, setPreset] = useState<CamPreset>('hero');
  const [autoRotate, setAutoRotate] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  const sceneRefs = useRef<{
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    paintCanvas?: HTMLCanvasElement;
    paintTexture?: THREE.CanvasTexture;
    paintMat?: THREE.MeshPhysicalMaterial;
    secondaryMat?: THREE.MeshPhysicalMaterial;
    accentMat?: THREE.MeshPhysicalMaterial;
    carbonMat?: THREE.MeshStandardMaterial;
    car?: THREE.Group;
    targetCamPos?: THREE.Vector3;
    targetLook?: THREE.Vector3;
    autoRotate: boolean;
    renderNow?: () => void;
  }>({ autoRotate: true });

  useEffect(() => {
    sceneRefs.current.autoRotate = autoRotate;
    if (sceneRefs.current.controls) {
      sceneRefs.current.controls.autoRotate = autoRotate;
    }
    sceneRefs.current.renderNow?.();
  }, [autoRotate]);

  useEffect(() => {
    const p = CAM_PRESETS[preset];
    sceneRefs.current.targetCamPos = new THREE.Vector3(...p.pos);
    sceneRefs.current.targetLook = new THREE.Vector3(...p.target);
    sceneRefs.current.renderNow?.();
  }, [preset]);

  useEffect(() => {
    const r = sceneRefs.current;
    if (!r.paintCanvas || !r.paintTexture || !r.paintMat || !r.secondaryMat || !r.accentMat || !r.carbonMat || !r.car) {
      return;
    }
    paintLiveryCanvas(r.paintCanvas, livery, carNumber, teamShort);
    r.paintTexture.needsUpdate = true;

    const finish = getFinishProps(livery.finish);
    Object.assign(r.paintMat, finish);
    r.paintMat.needsUpdate = true;
    r.secondaryMat.color.set(livery.secondaryColor);
    Object.assign(r.secondaryMat, finish);
    r.secondaryMat.needsUpdate = true;
    r.accentMat.color.set(livery.accentColor);
    r.accentMat.needsUpdate = true;

    const fwMain = r.car.getObjectByName('fwMain') as THREE.Mesh | undefined;
    const fwEnd = r.car.getObjectByName('fwEndplate') as THREE.Mesh | undefined;
    if (fwMain) fwMain.material = livery.frontWingStyle === 'contrast' ? r.secondaryMat : r.paintMat;
    if (fwEnd) fwEnd.material = livery.frontWingStyle === 'classic' ? r.carbonMat : r.accentMat;

    const rwMain = r.car.getObjectByName('rwMain') as THREE.Mesh | undefined;
    const rwDrs = r.car.getObjectByName('rwDrs') as THREE.Mesh | undefined;
    if (rwMain) rwMain.material = livery.rearWingStyle === 'primary_solid' ? r.paintMat : r.carbonMat;
    if (rwDrs) {
      rwDrs.material =
        livery.rearWingStyle === 'accent_band'
          ? r.accentMat
          : livery.rearWingStyle === 'primary_solid'
          ? r.secondaryMat
          : r.carbonMat;
    }

    r.renderNow?.();
  }, [livery, carNumber, teamShort]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError('WebGL indisponível neste dispositivo.');
      return;
    }

    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugExt ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(rendererStr);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 420);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0C0F15');
    scene.fog = new THREE.Fog('#0C0F15', 11, 25);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(36, (container.clientWidth || 640) / (container.clientHeight || 420), 0.1, 60);
    camera.position.set(...CAM_PRESETS.hero.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.488;
    controls.target.set(...CAM_PRESETS.hero.target);
    controls.autoRotate = sceneRefs.current.autoRotate;
    controls.autoRotateSpeed = 0.65;

    // 3-point high-contrast showroom lighting
    scene.add(new THREE.HemisphereLight('#E0F2FE', '#18181B', 0.72));

    const keyLight = new THREE.DirectionalLight('#FFF7ED', 2.8);
    keyLight.position.set(5.5, 8.8, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -5;
      keyLight.shadow.camera.right = 5;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -5;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#93C5FD', 1.45);
    rimLight.position.set(-6.5, 4.2, -4.5);
    scene.add(rimLight);

    const accentSpot = new THREE.DirectionalLight('#FEE2E2', 0.65);
    accentSpot.position.set(0, 2.6, -6.5);
    scene.add(accentSpot);

    // Showroom studio floor & illuminated turntable ring
    const floorGeo = new THREE.CircleGeometry(18, 64);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#10141C', roughness: 0.6, metalness: 0.35 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const ringGeo = new THREE.RingGeometry(3.2, 3.255, 84);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#E11D2E', transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.005;
    scene.add(ring);

    const innerRingGeo = new THREE.RingGeometry(2.75, 2.77, 84);
    const innerRingMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.14, side: THREE.DoubleSide });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.004;
    scene.add(innerRing);

    const grid = new THREE.GridHelper(18, 18, '#232A38', '#171C25');
    grid.position.y = 0.002;
    scene.add(grid);

    // Textures & Materials
    const carbonTex = createCarbonTexture();
    const paintCanvas = document.createElement('canvas');
    paintCanvas.width = 1024;
    paintCanvas.height = 512;
    paintLiveryCanvas(paintCanvas, livery, carNumber, teamShort);

    const paintTexture = new THREE.CanvasTexture(paintCanvas);
    paintTexture.colorSpace = THREE.SRGBColorSpace;
    paintTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const fin = getFinishProps(livery.finish);
    const paintMat = new THREE.MeshPhysicalMaterial({ map: paintTexture, ...fin });
    const secondaryMat = new THREE.MeshPhysicalMaterial({ color: livery.secondaryColor, ...fin });
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: livery.accentColor,
      roughness: 0.22,
      metalness: 0.35,
      clearcoat: 0.9,
    });
    const carbonMat = new THREE.MeshStandardMaterial({ map: carbonTex, roughness: 0.46, metalness: 0.4 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#14161A', roughness: 0.9, metalness: 0.04 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#3F444F', roughness: 0.28, metalness: 0.88 });
    const metalMat = new THREE.MeshStandardMaterial({ color: '#B4B9C4', roughness: 0.22, metalness: 0.92 });
    const brakeMat = new THREE.MeshStandardMaterial({ color: '#3F3F46', roughness: 0.5, metalness: 0.7, emissive: '#7C2D12', emissiveIntensity: 0.22 });

    const car = buildRealisticF1Car(paintMat, secondaryMat, accentMat, carbonMat, tireMat, rimMat, metalMat, brakeMat);
    scene.add(car);

    let rafId = 0;
    let disposed = false;

    const renderFrame = () => {
      if (disposed) return;
      rafId = 0;
      const r = sceneRefs.current;
      if (r.targetCamPos && r.targetLook) {
        camera.position.lerp(r.targetCamPos, 0.12);
        controls.target.lerp(r.targetLook, 0.12);
        if (camera.position.distanceTo(r.targetCamPos) < 0.04) {
          r.targetCamPos = undefined;
          r.targetLook = undefined;
        }
      }
      controls.update();
      renderer.render(scene, camera);
      if (controls.autoRotate || r.targetCamPos) {
        scheduleNext();
      }
    };

    const scheduleNext = () => {
      if (disposed || rafId) return;
      rafId = requestAnimationFrame(renderFrame);
    };

    const onDragStart = () => {
      sceneRefs.current.targetCamPos = undefined;
      sceneRefs.current.targetLook = undefined;
    };
    controls.addEventListener('start', onDragStart);
    controls.addEventListener('change', scheduleNext);

    sceneRefs.current = {
      ...sceneRefs.current,
      camera,
      controls,
      paintCanvas,
      paintTexture,
      paintMat,
      secondaryMat,
      accentMat,
      carbonMat,
      car,
      renderNow: scheduleNext,
    };

    const ro = new ResizeObserver(() => {
      if (!container || disposed) return;
      const nw = Math.max(1, container.clientWidth);
      const nh = Math.max(1, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      scheduleNext();
    });
    ro.observe(container);
    scheduleNext();

    return () => {
      disposed = true;
      ro.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      controls.removeEventListener('start', onDragStart);
      controls.removeEventListener('change', scheduleNext);
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      paintTexture.dispose();
      carbonTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      innerRingGeo.dispose();
      innerRingMat.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (webglError) {
    return (
      <div className={`w-full ${heightClass} bg-[#0C0F15] border border-white/10 rounded-lg flex items-center justify-center p-6 text-center`}>
        <p className="text-sm text-zinc-400">{webglError}</p>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${heightClass} bg-[#0C0F15] border border-white/10 rounded-lg overflow-hidden select-none`}>
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
        <div className="bg-[#0B0D10]/92 border border-white/12 px-2.5 py-1 rounded text-[11px] font-mono text-zinc-200 tracking-wide">
          {teamShort.toUpperCase()} #{carNumber} · 2026 AERO SPEC
        </div>
        <div className="hidden sm:block bg-[#0B0D10]/92 border border-white/12 px-2.5 py-1 rounded text-[10px] font-mono text-zinc-400">
          ARRASTE PARA GIRAR · SCROLL ZOOM
        </div>
      </div>

      {showDock && (
        <div className="absolute bottom-3 left-3 right-3 flex flex-col items-center">
          <div className="bg-[#0B0D10]/95 border border-white/12 rounded-md shadow-xl overflow-hidden max-w-full">
            {dockOpen ? (
              <div className="flex items-center gap-1 p-1.5 flex-wrap justify-center">
                <span className="hidden sm:flex items-center gap-1 text-[10px] font-mono uppercase text-zinc-500 px-1.5">
                  <Video className="w-3 h-3" /> Câmera
                </span>
                {(Object.keys(CAM_PRESETS) as CamPreset[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPreset(key)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                      preset === key ? 'bg-[#E11D2E] text-white' : 'text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {CAM_PRESETS[key].label}
                  </button>
                ))}
                <div className="w-px h-4 bg-white/10 mx-1 hidden sm:block" />
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                    autoRotate ? 'bg-white/15 text-white' : 'text-zinc-400 hover:bg-white/10'
                  }`}
                >
                  <RotateCw className="w-3 h-3" /> Girar
                </button>
                <button type="button" onClick={() => setDockOpen(false)} title="Recolher" className="p-1 text-zinc-400 hover:text-white rounded">
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setDockOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-mono text-zinc-300 hover:text-white"
              >
                <Video className="w-3 h-3 text-[#E11D2E]" /> Câmeras <ChevronUp className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
