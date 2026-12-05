import * as THREE from 'three';

export type VehicleKind = 'sedan' | 'pickup' | 'bus' | 'moto';

interface BakedLoopPath {
  xs: Float32Array;
  zs: Float32Array;
  txs: Float32Array;
  tzs: Float32Array;
  samples: number;
  totalLength: number;
}

interface MovingVehicle {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  path: BakedLoopPath;
  distance: number;
  speed: number;
  y: number;
  wheelRadius: number;
}

export interface TrafficSystem {
  group: THREE.Group;
  update: (dt: number, nightLightOn: number) => void;
  dispose: () => void;
}

function buildRoundedRectPath(
  corners: [number, number][],
  radius: number,
  sampleCount = 360
): BakedLoopPath {
  const curvePath = new THREE.CurvePath<THREE.Vector3>();
  const n = corners.length;

  for (let i = 0; i < n; i++) {
    const prev = corners[(i - 1 + n) % n];
    const curr = corners[i];
    const next = corners[(i + 1) % n];

    const vInX = curr[0] - prev[0];
    const vInZ = curr[1] - prev[1];
    const lenIn = Math.hypot(vInX, vInZ);
    const vOutX = next[0] - curr[0];
    const vOutZ = next[1] - curr[1];
    const lenOut = Math.hypot(vOutX, vOutZ);

    const r = Math.min(radius, lenIn * 0.4, lenOut * 0.4);
    const pStart = new THREE.Vector3(curr[0] - (vInX / lenIn) * r, 0, curr[1] - (vInZ / lenIn) * r);
    const pCtrl = new THREE.Vector3(curr[0], 0, curr[1]);
    const pEnd = new THREE.Vector3(curr[0] + (vOutX / lenOut) * r, 0, curr[1] + (vOutZ / lenOut) * r);

    curvePath.add(new THREE.QuadraticBezierCurve3(pStart, pCtrl, pEnd));

    const nextNext = corners[(i + 2) % n];
    const nOutX = nextNext[0] - next[0];
    const nOutZ = nextNext[1] - next[1];
    const lenNextOut = Math.hypot(nOutX, nOutZ);
    const rNext = Math.min(radius, lenOut * 0.4, lenNextOut * 0.4);
    const segEnd = new THREE.Vector3(
      next[0] - (vOutX / lenOut) * rNext,
      0,
      next[1] - (vOutZ / lenOut) * rNext
    );
    if (pEnd.distanceTo(segEnd) > 0.05) {
      curvePath.add(new THREE.LineCurve3(pEnd, segEnd));
    }
  }

  const totalLength = curvePath.getLength();
  const xs = new Float32Array(sampleCount);
  const zs = new Float32Array(sampleCount);
  const txs = new Float32Array(sampleCount);
  const tzs = new Float32Array(sampleCount);
  const tmpPos = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();

  for (let i = 0; i < sampleCount; i++) {
    const u = i / sampleCount;
    curvePath.getPointAt(u, tmpPos);
    curvePath.getTangentAt(u, tmpTan);
    xs[i] = tmpPos.x;
    zs[i] = tmpPos.z;
    txs[i] = tmpTan.x;
    tzs[i] = tmpTan.z;
  }

  return { xs, zs, txs, tzs, samples: sampleCount, totalLength };
}

export function createTrafficSystem(): TrafficSystem {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared vehicle materials
  const wheelMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.88 }));
  const hubMat = trackMat(new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.4, metalness: 0.5 }));
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.18, metalness: 0.5 })
  );
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.3, metalness: 0.6 }));
  const bedMat = trackMat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 }));
  const busRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 }));
  const busStripeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.45 }));
  const riderMat = trackMat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75 }));
  const helmetMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 }));

  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fef9c3',
      emissive: new THREE.Color('#fef08a'),
      emissiveIntensity: 0.2,
      roughness: 0.2,
    })
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: new THREE.Color('#ef4444'),
      emissiveIntensity: 0.25,
      roughness: 0.3,
    })
  );
  const headBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );

  // Shared geometries
  const carWheelGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 10));
  carWheelGeo.rotateZ(Math.PI / 2);
  const carHubGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 8));
  carHubGeo.rotateZ(Math.PI / 2);
  const busWheelGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 10));
  busWheelGeo.rotateZ(Math.PI / 2);
  const motoWheelGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 10));
  motoWheelGeo.rotateZ(Math.PI / 2);

  // Ground headlight cone (triangle pointing +Z with +Y upward normal)
  const beamShape = new THREE.Shape();
  beamShape.moveTo(0, 0);
  beamShape.lineTo(0.85, -3.4);
  beamShape.lineTo(-0.85, -3.4);
  beamShape.closePath();
  const beamGeo = trackGeo(new THREE.ShapeGeometry(beamShape));
  beamGeo.rotateX(-Math.PI / 2);

  const colorMatMap = new Map<string, THREE.MeshStandardMaterial>();
  const getBodyMat = (hex: string) => {
    let m = colorMatMap.get(hex);
    if (!m) {
      m = trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.38, metalness: 0.18 }));
      colorMatMap.set(hex, m);
    }
    return m;
  };

  const buildVehicleMesh = (
    kind: VehicleKind,
    color: string
  ): { mesh: THREE.Group; wheels: THREE.Mesh[]; wheelRadius: number } => {
    const v = new THREE.Group();
    const wheels: THREE.Mesh[] = [];
    const bodyMat = getBodyMat(color);

    if (kind === 'sedan') {
      const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.48, 2.75)), bodyMat);
      chassis.position.y = 0.44;
      chassis.castShadow = true;
      v.add(chassis);

      const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.42, 1.42)), bodyMat);
      cabin.position.set(0, 0.86, -0.14);
      cabin.castShadow = true;
      v.add(cabin);

      const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.34, 1.32)), glassMat);
      glass.position.set(0, 0.85, -0.14);
      v.add(glass);

      const grille = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.18, 0.06)), chromeMat);
      grille.position.set(0, 0.38, 1.38);
      v.add(grille);

      for (const sx of [-0.46, 0.46]) {
        const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.06)), headlightMat);
        hl.position.set(sx, 0.46, 1.38);
        v.add(hl);

        const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.14, 0.06)), taillightMat);
        tl.position.set(sx, 0.48, -1.38);
        v.add(tl);
      }

      const beam = new THREE.Mesh(beamGeo, headBeamMat);
      beam.position.set(0, 0.04, 1.35);
      v.add(beam);

      for (const sx of [-0.66, 0.66]) {
        for (const sz of [-0.82, 0.82]) {
          const w = new THREE.Mesh(carWheelGeo, wheelMat);
          w.position.set(sx, 0.24, sz);
          v.add(w);
          wheels.push(w);

          const hub = new THREE.Mesh(carHubGeo, hubMat);
          hub.position.set(sx, 0.24, sz);
          v.add(hub);
        }
      }
      return { mesh: v, wheels, wheelRadius: 0.24 };
    }

    if (kind === 'pickup') {
      const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.44, 0.52, 3.05)), bodyMat);
      chassis.position.y = 0.5;
      chassis.castShadow = true;
      v.add(chassis);

      const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 0.48, 1.15)), bodyMat);
      cab.position.set(0, 0.96, 0.28);
      cab.castShadow = true;
      v.add(cab);

      const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.34, 0.36, 1.02)), glassMat);
      glass.position.set(0, 0.94, 0.28);
      v.add(glass);

      const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.12, 1.15)), bedMat);
      bed.position.set(0, 0.74, -0.88);
      v.add(bed);

      for (const sx of [-0.5, 0.5]) {
        const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.16, 0.06)), headlightMat);
        hl.position.set(sx, 0.52, 1.53);
        v.add(hl);

        const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.2, 0.06)), taillightMat);
        tl.position.set(sx, 0.54, -1.53);
        v.add(tl);
      }

      const beam = new THREE.Mesh(beamGeo, headBeamMat);
      beam.position.set(0, 0.04, 1.5);
      v.add(beam);

      for (const sx of [-0.7, 0.7]) {
        for (const sz of [-0.92, 0.92]) {
          const w = new THREE.Mesh(carWheelGeo, wheelMat);
          w.position.set(sx, 0.26, sz);
          v.add(w);
          wheels.push(w);

          const hub = new THREE.Mesh(carHubGeo, hubMat);
          hub.position.set(sx, 0.26, sz);
          v.add(hub);
        }
      }
      return { mesh: v, wheels, wheelRadius: 0.26 };
    }

    if (kind === 'bus') {
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 1.65, 5.4)), bodyMat);
      body.position.y = 1.1;
      body.castShadow = true;
      v.add(body);

      const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.24, 5.42)), busStripeMat);
      stripe.position.y = 0.72;
      v.add(stripe);

      const windows = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.58, 4.95)), glassMat);
      windows.position.set(0, 1.38, 0.1);
      v.add(windows);

      const acUnit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.2, 1.6)), busRoofMat);
      acUnit.position.set(0, 2.02, -0.3);
      v.add(acUnit);

      for (const sx of [-0.6, 0.6]) {
        const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.16, 0.06)), headlightMat);
        hl.position.set(sx, 0.56, 2.71);
        v.add(hl);

        const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.16, 0.06)), taillightMat);
        tl.position.set(sx, 0.58, -2.71);
        v.add(tl);
      }

      const beam = new THREE.Mesh(beamGeo, headBeamMat);
      beam.scale.set(1.3, 1, 1.25);
      beam.position.set(0, 0.05, 2.68);
      v.add(beam);

      for (const sx of [-0.82, 0.82]) {
        for (const sz of [-1.65, 1.65]) {
          const w = new THREE.Mesh(busWheelGeo, wheelMat);
          w.position.set(sx, 0.32, sz);
          v.add(w);
          wheels.push(w);
        }
      }
      return { mesh: v, wheels, wheelRadius: 0.32 };
    }

    // Motorcycle / scooter
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.36, 1.15)), bodyMat);
    frame.position.y = 0.36;
    frame.castShadow = true;
    v.add(frame);

    const riderTorso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.48, 0.28)), riderMat);
    riderTorso.position.set(0, 0.78, -0.08);
    riderTorso.rotation.x = 0.16;
    v.add(riderTorso);

    const helmet = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 8, 8)), helmetMat);
    helmet.position.set(0, 1.12, -0.02);
    v.add(helmet);

    const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.12, 0.06)), headlightMat);
    hl.position.set(0, 0.62, 0.56);
    v.add(hl);

    const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.1, 0.06)), taillightMat);
    tl.position.set(0, 0.5, -0.58);
    v.add(tl);

    for (const sz of [-0.38, 0.38]) {
      const w = new THREE.Mesh(motoWheelGeo, wheelMat);
      w.position.set(0, 0.19, sz);
      v.add(w);
      wheels.push(w);
    }
    return { mesh: v, wheels, wheelRadius: 0.19 };
  };

  // Road Loop 1: Outer Perimeter City Streets (Clockwise - Thai left-hand outer lanes)
  // Top ถ.โพนพิสัย (-74.8) -> Right ถ.พรานพร้าว (+60.6) -> Bottom ถ.วัฒนานุวงศ์ (+74.8) -> Left ถ.เบญจางค์ (-68.8)
  const outerCityPath = buildRoundedRectPath(
    [
      [-68.8, -74.8],
      [60.6, -74.8],
      [60.6, 74.8],
      [-68.8, 74.8],
    ],
    3.2,
    400
  );

  // Road Loop 2: Inner Perimeter City Streets (Counter-Clockwise - Thai left-hand inner lanes)
  // Bottom ถ.วัฒนานุวงศ์ (+69.2) -> Right ถ.พรานพร้าว (+55.0) -> Top ถ.โพนพิสัย (-69.2) -> Left ถ.เบญจางค์ (-63.2)
  const innerCityPath = buildRoundedRectPath(
    [
      [-63.2, 69.2],
      [55.0, 69.2],
      [55.0, -69.2],
      [-63.2, -69.2],
    ],
    2.6,
    400
  );

  // Road Loop 3: Internal Campus Paved Loop (following West Spine, North Road, Middle-East Spine & SW Forecourt)
  const campusInnerPath = buildRoundedRectPath(
    [
      [-54.2, -59.2],
      [22.5, -59.2],
      [22.5, 36.8],
      [0.2, 37.6],
      [-7.5, 42.0],
      [-23.5, 48.2],
      [-32.5, 50.2],
      [-46.2, 50.2],
      [-48.8, 48.0],
      [-48.8, 33.5],
      [-54.2, 29.8],
    ],
    2.0,
    360
  );

  const vehicles: MovingVehicle[] = [];
  const spawnOnPath = (
    path: BakedLoopPath,
    frac: number,
    speed: number,
    y: number,
    kind: VehicleKind,
    color: string
  ) => {
    const built = buildVehicleMesh(kind, color);
    built.mesh.position.y = y;
    group.add(built.mesh);
    vehicles.push({
      group: built.mesh,
      wheels: built.wheels,
      path,
      distance: ((frac % 1) + 1) % 1 * path.totalLength,
      speed,
      y,
      wheelRadius: built.wheelRadius,
    });
  };

  // Outer City Loop Vehicles (8 vehicles, uniform lane speed 10.5 u/s to prevent overlapping)
  const outerSpecs: Array<[number, VehicleKind, string]> = [
    [0.03, 'bus', '#f8fafc'],
    [0.14, 'sedan', '#ef4444'],
    [0.27, 'pickup', '#334155'],
    [0.39, 'moto', '#0ea5e9'],
    [0.52, 'sedan', '#facc15'],
    [0.64, 'bus', '#fef08a'],
    [0.77, 'pickup', '#f8fafc'],
    [0.89, 'sedan', '#2563eb'],
  ];
  for (const [frac, kind, color] of outerSpecs) {
    spawnOnPath(outerCityPath, frac, 10.5, 0.015, kind, color);
  }

  // Inner City Loop Vehicles (8 vehicles, uniform lane speed 9.2 u/s)
  const innerSpecs: Array<[number, VehicleKind, string]> = [
    [0.06, 'sedan', '#0ea5e9'],
    [0.18, 'bus', '#ffffff'],
    [0.31, 'moto', '#dc2626'],
    [0.44, 'pickup', '#0284c7'],
    [0.56, 'sedan', '#10b981'],
    [0.69, 'sedan', '#f8fafc'],
    [0.81, 'pickup', '#475569'],
    [0.93, 'moto', '#f59e0b'],
  ];
  for (const [frac, kind, color] of innerSpecs) {
    spawnOnPath(innerCityPath, frac, 9.2, 0.015, kind, color);
  }

  // Internal Campus Loop Vehicles (4 slow-moving vehicles, uniform lane speed 4.8 u/s)
  const campusSpecs: Array<[number, VehicleKind, string]> = [
    [0.08, 'bus', '#f8fafc'],
    [0.33, 'sedan', '#2563eb'],
    [0.58, 'moto', '#ef4444'],
    [0.83, 'pickup', '#f8fafc'],
  ];
  for (const [frac, kind, color] of campusSpecs) {
    spawnOnPath(campusInnerPath, frac, 4.8, 0.065, kind, color);
  }

  const update = (dt: number, nightLightOn: number) => {
    headlightMat.emissiveIntensity = 0.1 + nightLightOn * 1.35;
    taillightMat.emissiveIntensity = 0.1 + nightLightOn * 0.9;
    headBeamMat.opacity = nightLightOn * 0.14;

    for (let i = 0; i < vehicles.length; i++) {
      const veh = vehicles[i];
      const step = veh.speed * dt;
      veh.distance = (veh.distance + step) % veh.path.totalLength;

      const u = veh.distance / veh.path.totalLength;
      const fIdx = u * veh.path.samples;
      const i0 = Math.floor(fIdx) % veh.path.samples;
      const i1 = (i0 + 1) % veh.path.samples;
      const alpha = fIdx - Math.floor(fIdx);

      const px = veh.path.xs[i0] + (veh.path.xs[i1] - veh.path.xs[i0]) * alpha;
      const pz = veh.path.zs[i0] + (veh.path.zs[i1] - veh.path.zs[i0]) * alpha;
      const tx = veh.path.txs[i0] + (veh.path.txs[i1] - veh.path.txs[i0]) * alpha;
      const tz = veh.path.tzs[i0] + (veh.path.tzs[i1] - veh.path.tzs[i0]) * alpha;

      veh.group.position.set(px, veh.y, pz);
      veh.group.rotation.y = Math.atan2(tx, tz);

      const spin = step / veh.wheelRadius;
      for (let w = 0; w < veh.wheels.length; w++) {
        veh.wheels[w].rotation.x += spin;
      }
    }
  };

  // Position vehicles immediately at t = 0
  update(0, 0);

  return {
    group,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
