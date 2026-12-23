import { useEffect, useMemo, useRef } from 'react';
import { getCircuitRealMeta, getElevatedCircuitPoints } from '../../data/circuitsReal';
import { Circuit, LiveCarState, RaceCameraMode, WeatherCondition } from '../../types/game';

interface TrackCanvasProps {
  circuit: Circuit;
  cars: LiveCarState[];
  weather: WeatherCondition;
  selectedDriverId: string | null;
  cameraMode?: RaceCameraMode;
  onSelectDriver?: (driverId: string) => void;
}

function getPointOnLoop(points: { x: number; y: number }[], progress: number): { x: number; y: number; tx: number; ty: number } {
  const n = points.length;
  const f = ((progress % 1) + 1) % 1;
  const exact = f * n;
  const i0 = Math.floor(exact) % n;
  const i1 = (i0 + 1) % n;
  const t = exact - Math.floor(exact);
  const p0 = points[i0];
  const p1 = points[i1];
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy) || 1;
  return {
    x: p0.x + dx * t,
    y: p0.y + dy * t,
    tx: dx / len,
    ty: dy / len,
  };
}

export function TrackCanvas({
  circuit,
  cars,
  weather,
  selectedDriverId,
  cameraMode = 'overview',
  onSelectDriver,
}: TrackCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const camRef = useRef({ cx: 500, cy: 300, zoom: 1 });
  const unifiedPoints = useMemo(() => getElevatedCircuitPoints(circuit), [circuit]);
  const realMeta = useMemo(() => getCircuitRealMeta(circuit.id), [circuit.id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Background atmosphere
    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.7);
    if (weather === 'rain') {
      bgGrad.addColorStop(0, '#121C27');
      bgGrad.addColorStop(1, '#090D14');
    } else if (weather === 'damp') {
      bgGrad.addColorStop(0, '#161C24');
      bgGrad.addColorStop(1, '#0B0E14');
    } else {
      bgGrad.addColorStop(0, '#151922');
      bgGrad.addColorStop(1, '#0B0D10');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Determine camera target based on cameraMode
    let targetCx = 500;
    let targetCy = 300;
    let targetZoom = 1.0;

    if (cameraMode === 'team' || cameraMode === 'onboard') {
      const focus =
        cars.find((c) => c.driverId === selectedDriverId) ||
        cars.find((c) => c.isPlayer) ||
        cars[0];
      if (focus) {
        const pt = getPointOnLoop(unifiedPoints, focus.lapProgress);
        targetCx = pt.x;
        targetCy = pt.y;
        targetZoom = cameraMode === 'onboard' ? 2.55 : 1.75;
      }
    } else if (cameraMode === 'leaders') {
      const leader = cars[0];
      if (leader) {
        const pt = getPointOnLoop(unifiedPoints, leader.lapProgress);
        targetCx = pt.x;
        targetCy = pt.y;
        targetZoom = 1.8;
      }
    }

    camRef.current.cx += (targetCx - camRef.current.cx) * 0.14;
    camRef.current.cy += (targetCy - camRef.current.cy) * 0.14;
    camRef.current.zoom += (targetZoom - camRef.current.zoom) * 0.12;

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(camRef.current.zoom, camRef.current.zoom);
    ctx.translate(-camRef.current.cx, -camRef.current.cy);

    // Subtle track grid
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1000; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 600); ctx.stroke();
    }
    for (let y = 0; y <= 600; y += 60) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1000, y); ctx.stroke();
    }

    const pts = unifiedPoints;
    const drawLoop = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
    };

    // Gravel/kerb outer shadow
    drawLoop();
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 40;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Red/white kerb edge
    drawLoop();
    ctx.strokeStyle = 'rgba(225,29,46,0.28)';
    ctx.lineWidth = 30;
    ctx.stroke();

    // Asphalt surface
    drawLoop();
    ctx.strokeStyle = weather === 'rain' ? '#1E2530' : '#252932';
    ctx.lineWidth = 24;
    ctx.stroke();

    // Racing line dashed
    drawLoop();
    ctx.setLineDash([10, 12]);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);

    // Sector boundary markers (S1 / S2)
    realMeta.sectors.forEach((secProg, sIdx) => {
      const sp = getPointOnLoop(pts, secProg);
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(Math.atan2(sp.ty, sp.tx));
      ctx.fillStyle = sIdx === 0 ? '#38BDF8' : '#F59E0B';
      ctx.fillRect(-1.5, -14, 3, 28);
      ctx.restore();
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = sIdx === 0 ? '#38BDF8' : '#F59E0B';
      ctx.fillText(`S${sIdx + 2}`, sp.x, sp.y - 18);
    });

    // Start/finish checkered marker
    const sf = getPointOnLoop(pts, 0);
    ctx.save();
    ctx.translate(sf.x, sf.y);
    ctx.rotate(Math.atan2(sf.ty, sf.tx));
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-3, -15, 6, 30);
    ctx.fillStyle = '#E11D2E';
    ctx.fillRect(-3, -15, 6, 7);
    ctx.fillRect(-3, 8, 6, 7);
    ctx.restore();

    // Draw cars (draw non-player first so player cars stand out)
    const sortedForDraw = [...cars].sort((a, b) => {
      const aSel = a.driverId === selectedDriverId ? 2 : a.isPlayer ? 1 : 0;
      const bSel = b.driverId === selectedDriverId ? 2 : b.isPlayer ? 1 : 0;
      return aSel - bSel;
    });

    sortedForDraw.forEach((car) => {
      if (car.status === 'DNF') return;
      const pt = getPointOnLoop(pts, car.lapProgress);
      const isSel = car.driverId === selectedDriverId;

      if (car.inPit) {
        ctx.globalAlpha = 0.55;
      }

      // Active Aero / Overtake glow
      if (car.overtakeMode || isSel) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isSel ? 15 : 11, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? 'rgba(225,29,46,0.28)' : 'rgba(56,189,248,0.25)';
        ctx.fill();
      }

      // Car dot
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, car.isPlayer ? 8 : 6.2, 0, Math.PI * 2);
      ctx.fillStyle = car.primaryColor;
      ctx.fill();
      ctx.lineWidth = isSel ? 2.5 : car.isPlayer ? 2 : 1.2;
      ctx.strokeStyle = isSel ? '#FFFFFF' : car.isPlayer ? '#FACC15' : 'rgba(255,255,255,0.6)';
      ctx.stroke();

      // Label tag
      const labelOffset = car.isPlayer ? -14 : -11;
      ctx.font = car.isPlayer ? 'bold 10px monospace' : '600 8.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(11,13,16,0.86)';
      const tw = car.driverCode.length * 6.5 + 8;
      ctx.fillRect(pt.x - tw / 2, pt.y + labelOffset - 9, tw, 12);
      ctx.fillStyle = isSel ? '#FFFFFF' : car.isPlayer ? '#FACC15' : '#E4E4E7';
      ctx.fillText(car.driverCode, pt.x, pt.y + labelOffset);

      ctx.globalAlpha = 1;
    });

    ctx.restore();

    // Subtle rain overlay streaks
    if (weather === 'rain' || weather === 'damp') {
      ctx.strokeStyle = weather === 'rain' ? 'rgba(147,197,253,0.18)' : 'rgba(147,197,253,0.08)';
      ctx.lineWidth = 1;
      const count = weather === 'rain' ? 50 : 20;
      for (let i = 0; i < count; i++) {
        const rx = ((i * 73 + Date.now() * 0.25) % w);
        const ry = ((i * 41 + Date.now() * 0.45) % h);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + 14);
        ctx.stroke();
      }
    }

    // Circuit label overlay
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(circuit.name.toUpperCase(), 16, 22);
    ctx.fillStyle = 'rgba(161,161,170,0.9)';
    ctx.font = '10px monospace';
    ctx.fillText(
      `${circuit.lengthKm.toFixed(3)} KM · ${circuit.corners} CURVAS · CÂM: ${
        cameraMode === 'overview' ? 'VISÃO GERAL' : cameraMode === 'team' ? 'EQUIPE' : cameraMode === 'leaders' ? 'LÍDERES' : 'ONBOARD'
      }`,
      16,
      36
    );
  }, [circuit, unifiedPoints, realMeta, cars, weather, selectedDriverId, cameraMode]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onSelectDriver || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * canvasRef.current.width;
    const my = ((e.clientY - rect.top) / rect.height) * canvasRef.current.height;
    const { cx, cy, zoom } = camRef.current;
    const wx = (mx - canvasRef.current.width / 2) / zoom + cx;
    const wy = (my - canvasRef.current.height / 2) / zoom + cy;

    let closest: { id: string; dist: number } | null = null;
    for (const car of cars) {
      if (car.status === 'DNF') continue;
      const pt = getPointOnLoop(unifiedPoints, car.lapProgress);
      const dist = Math.hypot(pt.x - wx, pt.y - wy);
      if (dist < 22 && (!closest || dist < closest.dist)) {
        closest = { id: car.driverId, dist };
      }
    }
    if (closest) onSelectDriver(closest.id);
  };

  return (
    <canvas
      ref={canvasRef}
      width={1000}
      height={540}
      onClick={handleClick}
      className="w-full h-auto rounded-lg border border-white/10 bg-[#0B0D10] cursor-crosshair block"
    />
  );
}
