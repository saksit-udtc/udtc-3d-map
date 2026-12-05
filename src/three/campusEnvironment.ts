import * as THREE from 'three';
import { ProceduralTextures } from './textures';
import { createTrafficSystem, TrafficSystem } from './trafficSystem';

export interface CampusEnvironmentResult {
  group: THREE.Group;
  lampBulbMaterial: THREE.MeshStandardMaterial;
  lampHaloMaterial: THREE.SpriteMaterial;
  lampPoolMaterial: THREE.MeshBasicMaterial;
  signGlowMaterials: THREE.MeshStandardMaterial[];
  nightLights: THREE.PointLight[];
  cloudMaterial: THREE.MeshStandardMaterial;
  starsPoints: THREE.Points;
  traffic: TrafficSystem;
  dispose: () => void;
}

export function buildCampusEnvironment(
  textures: ProceduralTextures,
  isSoftwareGl: boolean
): CampusEnvironmentResult {
  const group = new THREE.Group();

  // 1. Extended exterior world ground (avoids floating box in void)
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({
      color: '#a3c98a',
      roughness: 0.95,
      metalness: 0,
    })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.08;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // 2. Campus main lawn base (107.8 x 128, east edge pulled inward to 49.8)
  const campusBase = new THREE.Mesh(
    new THREE.BoxGeometry(107.8, 0.2, 128),
    new THREE.MeshStandardMaterial({
      map: textures.grassTex,
      roughness: 0.9,
      metalness: 0,
    })
  );
  campusBase.position.set(-4.1, -0.1, 0);
  campusBase.receiveShadow = true;
  group.add(campusBase);

  // Paved courtyard plazas (under main buildings & parking zones)
  const plazaMat = new THREE.MeshStandardMaterial({
    color: '#d8d5cc',
    roughness: 0.88,
  });
  const addPlaza = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), plazaMat);
    m.position.set(x, 0.01, z);
    m.receiveShadow = true;
    group.add(m);
  };
  addPlaza(-32, 39, 26, 15); // Front admin plaza
  addPlaza(-29, 20, 36, 20); // Around 2, 5, 25
  addPlaza(-33, -10, 40, 20); // Courtyard between 3 & 7
  addPlaza(36.75, 29, 23.5, 46); // Right column yard (14, 15)
  addPlaza(-10.2, 51.8, 12.6, 6.2); // Flagpole & Witsanu landscaped plaza
  addPlaza(4.0, -22.5, 4.0, 52); // Paved sidewalk apron along Building 9 & 12 West frontage
  addPlaza(11.4, -18.9, 17.8, 6.6); // Paved courtyard/alley apron between Building 9 & 12

  // 3. Surrounding City Streets (ถ.โพนพิสัย, ถ.วัฒนานุวงศ์, ถ.เบญจางค์, ถ.พรานพร้าว)
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltTex,
    roughness: 0.85,
    metalness: 0.05,
  });
  const dashMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85 });

  // Outer perimeter sidewalk ring
  const swOuter = new THREE.Mesh(new THREE.BoxGeometry(115.8, 0.14, 136), sidewalkMat);
  swOuter.position.set(-4.1, -0.09, 0);
  swOuter.receiveShadow = true;
  group.add(swOuter);

  const addRoadRect = (x: number, z: number, w: number, d: number, y = 0.03) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), roadMat);
    r.position.set(x, y, z);
    r.receiveShadow = true;
    group.add(r);
  };

  // City perimeter roads
  addRoadRect(-4.1, -72, 153.8, 12, -0.02); // Top: ถ.โพนพิสัย
  addRoadRect(-4.1, 72, 153.8, 12, -0.02); // Bottom: ถ.วัฒนานุวงศ์
  addRoadRect(-66, 0, 12, 156, -0.02); // Left: ถ.เบญจางค์
  addRoadRect(57.8, 0, 12, 156, -0.02); // Right: ถ.พรานพร้าว

  // Dashed yellow centerlines on surrounding streets
  for (let x = -72; x <= 64; x += 8) {
    const d1 = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.35), dashMat);
    d1.rotation.x = -Math.PI / 2;
    d1.position.set(x, 0.02, -72);
    group.add(d1);

    // Skip centerline dashes inside main gate yellow box junction and red crosswalk
    if ((x > -28 && x < -19) || (x > -14 && x < -7)) continue;
    const d2 = d1.clone();
    d2.position.set(x, 0.02, 72);
    group.add(d2);
  }
  for (let z = -66; z <= 66; z += 8) {
    const d3 = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 4), dashMat);
    d3.rotation.x = -Math.PI / 2;
    d3.position.set(-66, 0.02, z);
    group.add(d3);

    const d4 = d3.clone();
    d4.position.set(57.8, 0.02, z);
    group.add(d4);
  }

  // Red-background pedestrian crosswalk on ถ.วัฒนานุวงศ์ (solid crimson pad, outer white border stripes & dual-lane white zebra bars) + Yellow diagonal box-junction outside main gate
  const cwX = -10.5;
  const cwZ = 72;
  const cwRoadDepth = 11.9;
  const crosswalkRedMat = new THREE.MeshStandardMaterial({
    color: '#c82d2d',
    roughness: 0.86,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const crosswalkWhiteMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.72,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const crosswalkPadGeo = new THREE.PlaneGeometry(5.0, cwRoadDepth);
  const crosswalkEdgeGeo = new THREE.PlaneGeometry(0.38, cwRoadDepth);
  const crosswalkBarGeo = new THREE.PlaneGeometry(2.55, 0.56);

  const cwRedPad = new THREE.Mesh(crosswalkPadGeo, crosswalkRedMat);
  cwRedPad.rotation.x = -Math.PI / 2;
  cwRedPad.position.set(cwX, 0.016, cwZ);
  cwRedPad.receiveShadow = true;
  group.add(cwRedPad);

  // Outer white stop/border stripes along both sides of the red crosswalk pad
  for (const ex of [-2.69, 2.69]) {
    const edgeLine = new THREE.Mesh(crosswalkEdgeGeo, crosswalkWhiteMat);
    edgeLine.rotation.x = -Math.PI / 2;
    edgeLine.position.set(cwX + ex, 0.02, cwZ);
    edgeLine.receiveShadow = true;
    group.add(edgeLine);
  }

  // White zebra stripes inside the red pad (5 north lane + 5 south lane with clean center divider gap)
  for (const laneSign of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const bz = cwZ + laneSign * (0.95 + k * 1.02);
      const bar = new THREE.Mesh(crosswalkBarGeo, crosswalkWhiteMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(cwX, 0.021, bz);
      bar.receiveShadow = true;
      group.add(bar);
    }
  }

  const boxYellowMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
  const boxCenterX = -23.5;
  const boxCenterZ = 71.5;
  const boxW = 11.4;
  const boxD = 10.2;
  // Outer yellow box border
  for (const sz of [-boxD / 2, boxD / 2]) {
    const hLine = new THREE.Mesh(new THREE.PlaneGeometry(boxW, 0.22), boxYellowMat);
    hLine.rotation.x = -Math.PI / 2;
    hLine.position.set(boxCenterX, 0.022, boxCenterZ + sz);
    group.add(hLine);
  }
  for (const sx of [-boxW / 2, boxW / 2]) {
    const vLine = new THREE.Mesh(new THREE.PlaneGeometry(0.22, boxD), boxYellowMat);
    vLine.rotation.x = -Math.PI / 2;
    vLine.position.set(boxCenterX + sx, 0.022, boxCenterZ);
    group.add(vLine);
  }
  // Crosshatch diagonals inside yellow box junction
  const diagLen = Math.hypot(boxW, boxD);
  const diagAng = Math.atan2(boxW, boxD);
  for (const ang of [diagAng, -diagAng]) {
    for (const off of [-2.4, 0, 2.4]) {
      const dBar = new THREE.Mesh(new THREE.PlaneGeometry(0.18, diagLen * (off === 0 ? 0.96 : 0.68)), boxYellowMat);
      dBar.rotation.x = -Math.PI / 2;
      dBar.rotation.z = ang;
      dBar.position.set(boxCenterX + off * 0.55, 0.022, boxCenterZ);
      group.add(dBar);
    }
  }

  // 4. Internal Campus Roads (Smooth dark asphalt with clean concrete edge curbs matching aerial plan)
  const internalCurbMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.78 });
  const addInternalRoad = (x: number, z: number, w: number, d: number, yOffset = 0) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.04, d + 0.36), internalCurbMat);
    curb.position.set(x, 0.024, z);
    curb.receiveShadow = true;
    group.add(curb);

    const surface = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), roadMat);
    surface.position.set(x, 0.036 + yOffset, z);
    surface.receiveShadow = true;
    group.add(surface);
  };

  const addCurvedRoadRibbon = (points: [number, number][], width: number, segments = 56) => {
    const curve = new THREE.CatmullRomCurve3(
      points.map(([px, pz]) => new THREE.Vector3(px, 0, pz)),
      false,
      'catmullrom',
      0.35
    );
    const buildRibbonMesh = (w: number, y: number, mat: THREE.Material) => {
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      const half = w / 2;
      let accDist = 0;
      let prevPt = curve.getPointAt(0);

      for (let i = 0; i <= segments; i++) {
        const u = i / segments;
        const pt = curve.getPointAt(u);
        const tan = curve.getTangentAt(u).normalize();
        if (i > 0) accDist += pt.distanceTo(prevPt);
        prevPt = pt;

        // Right-hand perpendicular in XZ so (L, R, Rnext) produces +Y upward normal
        const nx = -tan.z;
        const nz = tan.x;
        positions.push(pt.x - nx * half, y, pt.z - nz * half);
        positions.push(pt.x + nx * half, y, pt.z + nz * half);
        uvs.push(0, accDist / 6, 1, accDist / 6);

        if (i < segments) {
          const b = i * 2;
          indices.push(b, b + 1, b + 3);
          indices.push(b, b + 3, b + 2);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      return mesh;
    };

    group.add(buildRibbonMesh(width + 0.36, 0.044, internalCurbMat));
    group.add(buildRibbonMesh(width, 0.068, roadMat));
  };

  // Wide divided Entrance & Exit driveway from ถ.วัฒนานุวงศ์ (ทางเข้าซ้าย - เกาะกลาง - ทางออกขวา)
  addInternalRoad(-23.5, 57.5, 11.2, 19);
  // Wide Continuous SW Asphalt Forecourt between Buildings 1, 26, 28, 20 & Main Entrance
  const swForecourtPts: [number, number][] = [
    [-44.0, 45.95],
    [-21.5, 45.95],
    [-20.5, 47.2],
    [-23.5, 49.0],
    [-29.1, 52.0],
    [-30.5, 52.0],
    [-33.2, 51.7],
    [-36.5, 53.2],
    [-38.6, 55.6],
    [-39.6, 57.85],
    [-52.45, 57.85],
    [-52.45, 50.45],
    [-50.5, 50.1],
    [-50.5, 47.6],
    [-47.1, 47.6],
    [-44.8, 46.2],
  ];
  const swForecourtShape = new THREE.Shape();
  swForecourtPts.forEach(([px, pz], idx) => {
    if (idx === 0) swForecourtShape.moveTo(px, -pz);
    else swForecourtShape.lineTo(px, -pz);
  });
  swForecourtShape.closePath();

  const swCurbGeo = new THREE.ExtrudeGeometry(swForecourtShape, {
    depth: 0.004,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.18,
    bevelSegments: 1,
  });
  swCurbGeo.rotateX(-Math.PI / 2);
  const swCurbMesh = new THREE.Mesh(swCurbGeo, internalCurbMat);
  swCurbMesh.position.y = 0.02;
  swCurbMesh.receiveShadow = true;
  group.add(swCurbMesh);

  const swAsphaltGeo = new THREE.ExtrudeGeometry(swForecourtShape, {
    depth: 0.06,
    bevelEnabled: false,
  });
  swAsphaltGeo.rotateX(-Math.PI / 2);
  const swPosAttr = swAsphaltGeo.getAttribute('position');
  const swUvAttr = swAsphaltGeo.getAttribute('uv');
  for (let i = 0; i < swPosAttr.count; i++) {
    swUvAttr.setXY(i, swPosAttr.getX(i) / 6, swPosAttr.getZ(i) / 6);
  }
  swUvAttr.needsUpdate = true;
  const swAsphaltMesh = new THREE.Mesh(swAsphaltGeo, roadMat);
  swAsphaltMesh.position.y = 0.007;
  swAsphaltMesh.receiveShadow = true;
  group.add(swAsphaltMesh);

  // West Connector Lane hugging East side of Buildings 28 & 27 up to West Perimeter Road
  addCurvedRoadRibbon(
    [
      [-48.8, 48.8],
      [-48.8, 40.5],
      [-48.8, 33.5],
      [-51.5, 31.2],
      [-54.2, 29.8],
    ],
    3.4,
    48
  );
  // Sweeping Diagonal Front-Center Road (Entrance -> between 25 & 17/18/16 -> 0.2, 37.6 -> 22.5, 36.8)
  addCurvedRoadRibbon(
    [
      [-23.5, 48.2],
      [-16.5, 46.5],
      [-7.5, 42.0],
      [0.2, 37.6],
      [11.5, 36.8],
      [22.5, 36.8],
    ],
    3.4,
    56
  );

  // West perimeter road (up past 2, 22, 7, 23, 6)
  addInternalRoad(-54.2, -14.5, 3.4, 91);
  // North perimeter road (along top of 6, 8, 9 up to the middle-east spine)
  addInternalRoad(-15.65, -59.2, 80.3, 3.4);
  // Center-left spine avenue (between 8/4/25 and 9/12/13, meeting front diagonal road at z=38)
  addInternalRoad(0.2, -10.5, 3.8, 97.5);
  // Rear entrance driveway connecting ถ.โพนพิสัย to North perimeter road (between 8 & 9)
  addInternalRoad(-0.2, -63.5, 5.4, 11);
  // Cross road from Building 11 to Building 4 passing under Building 12's north bay next to Building 9
  addInternalRoad(10.55, -18.6, 27.9, 3.2, 0.001);
  // Cross road between Building 12 and Building 13
  addInternalRoad(11.2, 6.0, 23.0, 3.2);
  // Middle-East spine avenue (from North road down past 9, 12, 13, 16 to SE parking lane)
  addInternalRoad(22.5, -0.5, 4.0, 119);
  // Cross lane between Building 11 and Building 14
  addInternalRoad(34.5, 5.8, 24.0, 3.0);
  // Bottom-right parking avenue (south of Building 15 & 16)
  addInternalRoad(34.0, 59.0, 25.0, 4.2);

  // Crisp White Parking Stall Lines (matching aerial map: flush along Building 1 front, NW behind Bldg 6, SE behind Bldg 15)
  const stallWhiteMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  for (const bx of [-43.0, -40.9, -38.8, -36.7, -34.8, -29.8, -27.7, -25.6, -23.5, -21.4]) {
    const s1 = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.2), stallWhiteMat);
    s1.rotation.x = -Math.PI / 2;
    s1.position.set(bx, 0.072, 47.1);
    group.add(s1);
  }
  for (let i = 0; i < 6; i++) {
    // Bottom-right parking bays south of Building 15
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.2), stallWhiteMat);
    s2.rotation.x = -Math.PI / 2;
    s2.position.set(30.5 + i * 2.4, 0.072, 60.4);
    group.add(s2);
  }
  for (let i = 0; i < 5; i++) {
    // Angled stalls NW behind Building 6
    const s3 = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.1), stallWhiteMat);
    s3.rotation.x = -Math.PI / 2;
    s3.rotation.z = 0.45;
    s3.position.set(-51.5 + i * 2.0, 0.072, -61.2);
    group.add(s3);
  }

  // 5. Red Covered Pedestrian Walkways (เส้นสีแดงในผัง Image 1)
  const walkwayRoofMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    roughness: 0.55,
    metalness: 0.1,
  });
  const walkwayFloorMat = new THREE.MeshStandardMaterial({ color: '#e7e5e4', roughness: 0.8 });
  const postMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });

  const addCoveredWalkway = (x1: number, z1: number, x2: number, z2: number) => {
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const dx = Math.abs(x2 - x1);
    const dz = Math.abs(z2 - z1);
    const w = Math.max(2.0, dx);
    const d = Math.max(2.0, dz);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), walkwayFloorMat);
    floor.position.set(cx, 0.08, cz);
    floor.receiveShadow = true;
    group.add(floor);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.18, d + 0.3), walkwayRoofMat);
    roof.position.set(cx, 2.75, cz);
    roof.castShadow = true;
    group.add(roof);

    const steps = Math.max(2, Math.floor(Math.max(w, d) / 4));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps - 0.5;
      const px = dx > dz ? cx + t * (w - 0.6) : cx;
      const pz = dz >= dx ? cz + t * (d - 0.6) : cz;
      const offX = dx > dz ? 0 : 0.75;
      const offZ = dz >= dx ? 0 : 0.75;
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.65, 6), postMat);
        post.position.set(px + s * offX, 1.4, pz + s * offZ);
        group.add(post);
      }
    }
  };

  addCoveredWalkway(-32, 33.8, -32, 25.8); // 1 <-> 2/5
  addCoveredWalkway(-35, 12.2, -35, 7.6); // 5 <-> 3
  addCoveredWalkway(-35, -1.6, -35, -17.3); // 3 <-> 7
  addCoveredWalkway(-24.5, -21, -14, -21); // 7 <-> 4

  // 6. Campus Perimeter Wall / Fence + Iconic Udon Thani Technical College Entrance Sign
  const fencePillarMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 });
  const fenceRailMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.5, metalness: 0.25 });
  const fenceCapMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.45 });

  const addFenceSegment = (x1: number, z1: number, x2: number, z2: number) => {
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);

    const segGroup = new THREE.Group();
    segGroup.position.set(cx, 0, cz);
    segGroup.rotation.y = angle;

    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.75, len), fencePillarMat);
    wall.position.y = 0.375;
    wall.castShadow = true;
    segGroup.add(wall);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, len), fenceRailMat);
    rail.position.y = 1.08;
    segGroup.add(rail);

    const count = Math.max(2, Math.floor(len / 8));
    for (let i = 0; i <= count; i++) {
      const pz = (i / count - 0.5) * len;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.55, 0.42), fencePillarMat);
      pillar.position.set(0, 0.775, pz);
      pillar.castShadow = true;
      segGroup.add(pillar);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.5), fenceCapMat);
      cap.position.set(0, 1.62, pz);
      segGroup.add(cap);
    }
    group.add(segGroup);
  };

  // South fence (leaves space for the 3-panel monument sign -40.7..-29.5 and divided main gate -29.1..-17.9)
  addFenceSegment(-57.5, 63.5, -40.8, 63.5);
  addFenceSegment(-17.8, 63.5, 49.3, 63.5);
  // North fence (leaves space for rear monument sign -39.5..-28.5 and rear gate -3.9..+3.5)
  addFenceSegment(-57.5, -63.5, -39.5, -63.5);
  addFenceSegment(-28.5, -63.5, -3.9, -63.5);
  addFenceSegment(3.5, -63.5, 49.3, -63.5);
  // West fence (with small gate at z = -3..+3)
  addFenceSegment(-57.5, -63.5, -57.5, -3);
  addFenceSegment(-57.5, 3, -57.5, 63.5);
  // East fence (tightened along Buildings 10, 11, 14, 15)
  addFenceSegment(49.3, -63.5, 49.3, 63.5);

  // Monumental College Sign Wall ("วิทยาลัยเทคนิคอุดรธานี") matching Street View photo
  const signGlowMaterials: THREE.MeshStandardMaterial[] = [];

  // Rear College Monument Sign along ถ.โพนพิสัย (in front of Building 6, facing -Z)
  const rearSignGroup = new THREE.Group();
  rearSignGroup.position.set(-34, 0, -63.5);
  rearSignGroup.rotation.y = Math.PI;

  const brickMat = new THREE.MeshStandardMaterial({ color: '#7c2d23', roughness: 0.78 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: '#14171c', roughness: 0.3, metalness: 0.35 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.25, metalness: 0.85 });

  // Stepped planter box along rear sign front
  const rPlanter = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.45, 1.35), brickMat);
  rPlanter.position.set(0, 0.225, 0.35);
  rPlanter.castShadow = true;
  rPlanter.receiveShadow = true;
  rearSignGroup.add(rPlanter);

  const rShrubMat = new THREE.MeshStandardMaterial({ color: '#3b8c3b', roughness: 0.85, flatShading: true });
  for (let sx = -4.0; sx <= 4.0; sx += 0.76) {
    const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), rShrubMat);
    sh.position.set(sx, 0.62, 0.62);
    sh.scale.set(1.1, 0.8, 0.9);
    sh.castShadow = true;
    rearSignGroup.add(sh);
  }

  const lampHaloMaterial = new THREE.SpriteMaterial({
    map: textures.lightGlowTex,
    color: '#ffe580',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // Reddish-brown brick pillars with white globe lamps on left & right
  const globeLampMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: new THREE.Color('#fde68a'),
    emissiveIntensity: 0.12,
    roughness: 0.25,
  });
  signGlowMaterials.push(globeLampMat);

  for (const px of [-4.9, 4.9]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.75, 0.72), brickMat);
    pillar.position.set(px, 1.375, 0);
    pillar.castShadow = true;
    rearSignGroup.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.86), new THREE.MeshStandardMaterial({ color: '#d6d3cb', roughness: 0.65 }));
    cap.position.set(px, 2.84, 0);
    rearSignGroup.add(cap);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), globeLampMat);
    globe.position.set(px, 3.14, 0);
    rearSignGroup.add(globe);

    const globeHalo = new THREE.Sprite(lampHaloMaterial);
    globeHalo.position.set(px, 3.14, 0);
    globeHalo.scale.set(2.4, 2.4, 1);
    rearSignGroup.add(globeHalo);
  }

  // Pitched 5-sided black granite gable monument wall with golden peak border
  const gableSignShape = new THREE.Shape();
  gableSignShape.moveTo(-4.45, 0.35);
  gableSignShape.lineTo(4.45, 0.35);
  gableSignShape.lineTo(4.45, 2.35);
  gableSignShape.lineTo(0, 3.45);
  gableSignShape.lineTo(-4.45, 2.35);
  gableSignShape.closePath();

  const gableSignGeo = new THREE.ExtrudeGeometry(gableSignShape, {
    depth: 0.45,
    bevelEnabled: false,
  });
  gableSignGeo.translate(0, 0, -0.225);
  const gableBody = new THREE.Mesh(gableSignGeo, graniteMat);
  gableBody.castShadow = true;
  rearSignGroup.add(gableBody);

  // Gold roof-ridge border bars along pitched peak
  const slopeLen = Math.hypot(4.55, 1.12);
  const slopeAngle = Math.atan2(1.12, 4.55);
  for (const side of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.14, 0.54), goldTrimMat);
    bar.position.set(side * 2.25, 2.92, 0);
    bar.rotation.z = -side * slopeAngle;
    rearSignGroup.add(bar);
  }

  // Crisp text plaque inset on front of rear sign (facing ถ.โพนพิสัย)
  const rearSignMat = new THREE.MeshStandardMaterial({
    map: textures.rearCollegeSignTex,
    emissiveMap: textures.rearCollegeSignTex,
    emissive: new THREE.Color('#ffcf70'),
    emissiveIntensity: 0.08,
    roughness: 0.28,
    metalness: 0.35,
  });
  signGlowMaterials.push(rearSignMat);

  const rearPlaque = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.25, 0.1), rearSignMat);
  rearPlaque.position.set(0, 1.55, 0.22);
  rearSignGroup.add(rearPlaque);

  const rearPlaqueBack = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.25, 0.08), rearSignMat);
  rearPlaqueBack.position.set(0, 1.55, -0.22);
  rearPlaqueBack.rotation.y = Math.PI;
  rearSignGroup.add(rearPlaqueBack);

  group.add(rearSignGroup);

  // Red-and-white striped sidewalk curb along Phon Phisai Rd in front of rear sign
  const rCurbRed = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.65 });
  const rCurbWhite = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 });
  for (let i = 0; i < 14; i++) {
    const cx = -41.5 + i * 1.1;
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 0.22, 0.35),
      i % 2 === 0 ? rCurbRed : rCurbWhite
    );
    seg.position.set(cx, 0.08, -65.3);
    seg.receiveShadow = true;
    group.add(seg);
  }

  // Rear College Gate ("ประตูหลังวิทยาลัย") along ถ.โพนพิสัย between Buildings 8 & 9 (matching Photo 1)
  const rearGateGroup = new THREE.Group();
  rearGateGroup.position.set(-0.2, 0, -63.5);

  const rGateIronMat = new THREE.MeshStandardMaterial({
    color: '#1f2937',
    roughness: 0.42,
    metalness: 0.72,
  });
  const rGateGoldMat = new THREE.MeshStandardMaterial({
    color: '#d4af37',
    roughness: 0.28,
    metalness: 0.85,
  });

  // 2 White Concrete Gate Pillars with Bright Blue Pyramid Caps (matching Photo 1)
  for (const gx of [-3.7, 3.7]) {
    const gPillar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.55, 0.68), fencePillarMat);
    gPillar.position.set(gx, 1.275, 0);
    gPillar.castShadow = true;
    gPillar.receiveShadow = true;
    rearGateGroup.add(gPillar);

    const gTrim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.14, 0.78), fenceCapMat);
    gTrim.position.set(gx, 2.6, 0);
    rearGateGroup.add(gTrim);

    const gPyramid = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.34, 4), fenceCapMat);
    gPyramid.rotation.y = Math.PI / 4;
    gPyramid.position.set(gx, 2.84, 0);
    rearGateGroup.add(gPyramid);
  }

  // Wrought-iron gate frame, horizontal rails, vertical pickets & golden medallions
  const gateW = 6.72;
  const gTopBar = new THREE.Mesh(new THREE.BoxGeometry(gateW, 0.1, 0.1), rGateIronMat);
  gTopBar.position.set(0, 1.98, 0);
  rearGateGroup.add(gTopBar);

  const gMidBar = new THREE.Mesh(new THREE.BoxGeometry(gateW, 0.08, 0.08), rGateIronMat);
  gMidBar.position.set(0, 1.12, 0);
  rearGateGroup.add(gMidBar);

  const gBotBar = new THREE.Mesh(new THREE.BoxGeometry(gateW, 0.12, 0.12), rGateIronMat);
  gBotBar.position.set(0, 0.24, 0);
  rearGateGroup.add(gBotBar);

  const picketCount = 24;
  for (let i = 0; i <= picketCount; i++) {
    const px = (i / picketCount - 0.5) * (gateW - 0.2);
    const picket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.92, 0.05), rGateIronMat);
    picket.position.set(px, 1.15, 0);
    rearGateGroup.add(picket);

    const spear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 4), rGateGoldMat);
    spear.position.set(px, 2.16, 0);
    rearGateGroup.add(spear);
  }

  for (const mx of [-2.2, -0.75, 0.75, 2.2]) {
    const med = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12), rGateGoldMat);
    med.rotation.x = Math.PI / 2;
    med.position.set(mx, 1.48, 0);
    rearGateGroup.add(med);
  }

  // Community Banner mounted on the front (-Z) face of the Rear Gate (matching Photo 1)
  const rgBannerMat = new THREE.MeshStandardMaterial({
    map: textures.rearGateBannerTex,
    roughness: 0.55,
  });
  const rgBanner = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.38, 0.06), rgBannerMat);
  rgBanner.position.set(-0.3, 1.12, -0.1);
  rgBanner.rotation.y = Math.PI;
  rearGateGroup.add(rgBanner);

  group.add(rearGateGroup);
  // Front College Monument Sign ("วิทยาลัยเทคนิคอุดรธานี"): 3-panel symmetrical design matching Street View photo
  const signGroup = new THREE.Group();
  signGroup.position.set(-35.1, 0, 63.5);

  const creamStoneMat = new THREE.MeshStandardMaterial({ color: '#ebe5d8', roughness: 0.72 });
  const sandstoneMat = new THREE.MeshStandardMaterial({ color: '#c4b69b', roughness: 0.76 });
  const trimStoneMat = new THREE.MeshStandardMaterial({ color: '#d8d0c0', roughness: 0.68 });
  const glossyBlackMat = new THREE.MeshStandardMaterial({ color: '#11151b', roughness: 0.22, metalness: 0.35 });
  const whitePostMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 });

  // Continuous front planter base spanning all 3 bays
  const planterBox = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.48, 1.45), trimStoneMat);
  planterBox.position.set(0, 0.24, 0.34);
  planterBox.castShadow = true;
  planterBox.receiveShadow = true;
  signGroup.add(planterBox);

  const soilBed = new THREE.Mesh(
    new THREE.BoxGeometry(11.0, 0.12, 0.78),
    new THREE.MeshStandardMaterial({ color: '#4a3525', roughness: 0.95 })
  );
  soilBed.position.set(0, 0.46, 0.58);
  signGroup.add(soilBed);

  // Lush ornamental shrubs across all 3 bays
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#3f8f3d', roughness: 0.85, flatShading: true });
  for (let sx = -5.1; sx <= 5.1; sx += 0.68) {
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), shrubMat);
    shrub.position.set(sx, 0.66, 0.68);
    shrub.scale.set(1.12, 0.82, 0.95);
    shrub.castShadow = true;
    signGroup.add(shrub);
  }

  // 4 Tan/Sandstone Pillars with Pyramid Caps (Outer left, Inner left, Inner right, Outer right)
  const pillarSpecs: [number, number][] = [
    [-5.55, 2.55],
    [-3.12, 3.15],
    [3.12, 3.15],
    [5.55, 2.55],
  ];
  for (const [px, ph] of pillarSpecs) {
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.54, ph, 0.62), sandstoneMat);
    pBody.position.set(px, ph / 2, 0);
    pBody.castShadow = true;
    pBody.receiveShadow = true;
    signGroup.add(pBody);

    const pNeck = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.72), trimStoneMat);
    pNeck.position.set(px, ph + 0.08, 0);
    signGroup.add(pNeck);

    const pPyr = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.28, 4), sandstoneMat);
    pPyr.rotation.y = Math.PI / 4;
    pPyr.position.set(px, ph + 0.3, 0);
    signGroup.add(pPyr);
  }

  // Center Main Horizontal Stone Frame + Cornice
  const centerWall = new THREE.Mesh(new THREE.BoxGeometry(5.85, 2.45, 0.52), creamStoneMat);
  centerWall.position.set(0, 1.62, 0);
  centerWall.castShadow = true;
  centerWall.receiveShadow = true;
  signGroup.add(centerWall);

  const centerCornice = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.24, 0.68), trimStoneMat);
  centerCornice.position.set(0, 2.94, 0);
  centerCornice.castShadow = true;
  signGroup.add(centerCornice);

  // 2 Small Solar Floodlight Panels sitting on top of center cornice
  const solarFloodMat = new THREE.MeshStandardMaterial({
    map: textures.solarTex,
    roughness: 0.25,
    metalness: 0.65,
  });
  for (const fx of [-2.15, 2.15]) {
    const flood = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.38), solarFloodMat);
    flood.position.set(fx, 3.16, 0.18);
    flood.rotation.x = 0.52;
    signGroup.add(flood);
  }

  // Center Glossy Black Granite Inset with Golden "วิทยาลัยเทคนิคอุดรธานี"
  const mainSignMat = new THREE.MeshStandardMaterial({
    map: textures.collegeMainSignTex,
    emissiveMap: textures.collegeMainSignTex,
    emissive: new THREE.Color('#ffcf70'),
    emissiveIntensity: 0.08,
    roughness: 0.22,
    metalness: 0.35,
  });
  signGlowMaterials.push(mainSignMat);

  const mainSignFront = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.98, 0.1), mainSignMat);
  mainSignFront.position.set(0, 1.62, 0.26);
  signGroup.add(mainSignFront);

  const mainSignBack = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.98, 0.08), mainSignMat);
  mainSignBack.position.set(0, 1.62, -0.26);
  mainSignBack.rotation.y = Math.PI;
  signGroup.add(mainSignBack);

  // Left & Right Sloped Wing Panels (Cream concrete border + Glossy black trapezoid inset)
  for (const side of [-1, 1]) {
    const wingOuterShape = new THREE.Shape();
    if (side === 1) {
      wingOuterShape.moveTo(3.3, 0.45);
      wingOuterShape.lineTo(5.35, 0.45);
      wingOuterShape.lineTo(5.35, 2.05);
      wingOuterShape.lineTo(3.3, 2.55);
    } else {
      wingOuterShape.moveTo(-5.35, 0.45);
      wingOuterShape.lineTo(-3.3, 0.45);
      wingOuterShape.lineTo(-3.3, 2.55);
      wingOuterShape.lineTo(-5.35, 2.05);
    }
    wingOuterShape.closePath();

    const wingOuterGeo = new THREE.ExtrudeGeometry(wingOuterShape, {
      depth: 0.46,
      bevelEnabled: false,
    });
    wingOuterGeo.translate(0, 0, -0.23);
    const wingFrame = new THREE.Mesh(wingOuterGeo, creamStoneMat);
    wingFrame.castShadow = true;
    signGroup.add(wingFrame);

    // Glossy black trapezoid inset inside the wing
    const wingBlackShape = new THREE.Shape();
    if (side === 1) {
      wingBlackShape.moveTo(3.48, 0.64);
      wingBlackShape.lineTo(5.16, 0.64);
      wingBlackShape.lineTo(5.16, 1.86);
      wingBlackShape.lineTo(3.48, 2.32);
    } else {
      wingBlackShape.moveTo(-5.16, 0.64);
      wingBlackShape.lineTo(-3.48, 0.64);
      wingBlackShape.lineTo(-3.48, 2.32);
      wingBlackShape.lineTo(-5.16, 1.86);
    }
    wingBlackShape.closePath();

    const wingBlackGeo = new THREE.ExtrudeGeometry(wingBlackShape, {
      depth: 0.52,
      bevelEnabled: false,
    });
    wingBlackGeo.translate(0, 0, -0.26);
    const wingBlack = new THREE.Mesh(wingBlackGeo, glossyBlackMat);
    signGroup.add(wingBlack);
  }

  // Silver College Crest Medallion mounted on the Left Black Wing (as seen in photo)
  const crestMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.22,
    metalness: 0.88,
  });
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), crestMat);
  crest.rotation.x = Math.PI / 2;
  crest.position.set(-4.35, 1.48, 0.28);
  signGroup.add(crest);

  // Upper Curved-Top White Institute Banner on 4 White Posts
  for (const px of [-2.25, -0.75, 0.75, 2.25]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), whitePostMat);
    post.position.set(px, 3.4, 0);
    signGroup.add(post);
  }

  const topSignMat = new THREE.MeshStandardMaterial({
    map: textures.collegeTopSignTex,
    emissiveMap: textures.collegeTopSignTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.04,
    roughness: 0.42,
  });
  signGlowMaterials.push(topSignMat);

  // Gently arched top backing frame behind the upper white banner
  const topArchShape = new THREE.Shape();
  topArchShape.moveTo(-2.95, 0);
  topArchShape.lineTo(2.95, 0);
  topArchShape.lineTo(2.95, 1.2);
  topArchShape.quadraticCurveTo(0, 1.48, -2.95, 1.2);
  topArchShape.closePath();

  const topArchGeo = new THREE.ExtrudeGeometry(topArchShape, {
    depth: 0.14,
    bevelEnabled: false,
    curveSegments: 16,
  });
  topArchGeo.translate(0, 0, -0.07);
  const topArchBacking = new THREE.Mesh(topArchGeo, whitePostMat);
  topArchBacking.position.set(0, 3.68, 0);
  topArchBacking.castShadow = true;
  signGroup.add(topArchBacking);

  const topSignPlane = new THREE.Mesh(new THREE.BoxGeometry(5.75, 1.12, 0.16), [
    whitePostMat,
    whitePostMat,
    whitePostMat,
    whitePostMat,
    topSignMat,
    topSignMat,
  ]);
  topSignPlane.position.set(0, 4.26, 0);
  signGroup.add(topSignPlane);

  // 3 Cute Orange Traffic Cones along front sidewalk curb (matching Street View)
  const coneMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.5 });
  const coneBaseMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });
  for (const cx of [-4.8, -0.4, 3.8]) {
    const cBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.32), coneBaseMat);
    cBase.position.set(cx, 0.03, 1.75);
    signGroup.add(cBase);
    const cBody = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 8), coneMat);
    cBody.position.set(cx, 0.28, 1.75);
    signGroup.add(cBody);
  }

  // 3 Angled Ceremonial Flags mounted on the inner campus (-Z) wall of the monument sign (seen far right in photo)
  for (const [fx, flagColor] of [
    [-2.1, '#7e22ce'],
    [-1.4, '#facc15'],
    [-0.7, '#dc2626'],
  ] as Array<[number, string]>) {
    const fHolder = new THREE.Group();
    fHolder.position.set(fx, 2.35, -0.32);
    fHolder.rotation.x = -0.36;

    const fPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 1.65, 6),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4 })
    );
    fPole.position.y = 0.82;
    fHolder.add(fPole);

    const fCloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.36, 0.03),
      new THREE.MeshStandardMaterial({ color: flagColor, roughness: 0.65 })
    );
    fCloth.position.set(0.28, 1.42, 0);
    fHolder.add(fCloth);
    signGroup.add(fHolder);
  }

  group.add(signGroup);

  // Main Divided Entrance Gate ("ทางเข้า" | Median Guardhouse | "ทางออก") at x = -23.5, z = 63.5
  const gateGroup = new THREE.Group();
  gateGroup.position.set(-23.5, 0, 63.5);

  const gateIronMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.4, metalness: 0.72 });
  const gateGoldMat = new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.3, metalness: 0.85 });

  // Outer Entry (-5.5) and Exit (+5.5) Stone Gate Pillars + Open Wrought-Iron Gate Leaves + Blue "ทางเข้า"/"ทางออก" Signs
  for (const [gx, isEnter] of [
    [-5.5, true],
    [5.5, false],
  ] as Array<[number, boolean]>) {
    const gPillar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.95, 0.82), creamStoneMat);
    gPillar.position.set(gx, 1.475, 0);
    gPillar.castShadow = true;
    gPillar.receiveShadow = true;
    gateGroup.add(gPillar);

    const gCap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.2, 0.98), sandstoneMat);
    gCap.position.set(gx, 3.04, 0);
    gateGroup.add(gCap);

    const gPyr = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.3, 4), sandstoneMat);
    gPyr.rotation.y = Math.PI / 4;
    gPyr.position.set(gx, 3.28, 0);
    gateGroup.add(gPyr);

    // Blue "ทางเข้า" / "ทางออก" directional sign mounted facing street (+Z)
    const dirSignMat = new THREE.MeshStandardMaterial({
      map: isEnter ? textures.gateEnterSignTex : textures.gateExitSignTex,
      roughness: 0.38,
    });
    const dirPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.08), [
      sandstoneMat,
      sandstoneMat,
      sandstoneMat,
      sandstoneMat,
      dirSignMat,
      dirSignMat,
    ]);
    dirPlaque.position.set(gx, 2.1, 0.45);
    gateGroup.add(dirPlaque);

    // Open wrought-iron gate leaf swung inward along the lane edge
    const leafPivot = new THREE.Group();
    leafPivot.position.set(gx, 0, 0);
    leafPivot.rotation.y = isEnter ? 1.38 : -1.38;

    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.08, 0.08), gateIronMat);
    frameTop.position.set(isEnter ? 1.55 : -1.55, 1.85, 0);
    leafPivot.add(frameTop);

    const frameBot = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.1, 0.1), gateIronMat);
    frameBot.position.set(isEnter ? 1.55 : -1.55, 0.25, 0);
    leafPivot.add(frameBot);

    for (let p = 0; p < 10; p++) {
      const px = (isEnter ? 1 : -1) * (0.2 + (p / 9) * 2.75);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.75, 0.045), gateIronMat);
      bar.position.set(px, 1.05, 0);
      leafPivot.add(bar);

      const spear = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 4), gateGoldMat);
      spear.position.set(px, 1.98, 0);
      leafPivot.add(spear);
    }
    gateGroup.add(leafPivot);
  }

  // Central Raised Median Island (x=0 -> world -23.5) with black/white curb, low hedge planter & inner wooden notice board
  const medianCurb = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.24, 9.0),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.72 })
  );
  medianCurb.position.set(0, 0.12, -3.7);
  medianCurb.receiveShadow = true;
  gateGroup.add(medianCurb);

  const blkCurbMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });
  for (let m = 0; m < 9; m++) {
    const mz = 0.3 - m * 0.96;
    for (const sx of [-0.74, 0.74]) {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.25, 0.88),
        m % 2 === 0 ? blkCurbMat : whitePostMat
      );
      seg.position.set(sx, 0.125, mz);
      gateGroup.add(seg);
    }
  }

  // Concrete planter bed & trimmed green boxwood hedge running along the median island
  const medPlanterWall = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.36, 7.6), trimStoneMat);
  medPlanterWall.position.set(0, 0.42, -3.75);
  medPlanterWall.castShadow = true;
  medPlanterWall.receiveShadow = true;
  gateGroup.add(medPlanterWall);

  const medHedgeMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.85, flatShading: true });
  const medHedgeStrip = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.42, 7.1), medHedgeMat);
  medHedgeStrip.position.set(0, 0.74, -3.75);
  medHedgeStrip.castShadow = true;
  gateGroup.add(medHedgeStrip);
  for (let hz = -7.0; hz <= -0.4; hz += 0.82) {
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), shrubMat);
    tuft.position.set(0, 0.92, hz);
    tuft.scale.set(1.25, 0.75, 1.1);
    gateGroup.add(tuft);
  }

  // Inner (-Z) Slatted Wood Notice Board at campus end of median planter (matching photo center)
  const woodFrameMat = new THREE.MeshStandardMaterial({ color: '#8c6d46', roughness: 0.8 });
  for (const bx of [-0.66, 0.66]) {
    const bPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.88, 0.08), woodFrameMat);
    bPost.position.set(bx, 0.94, -7.75);
    bPost.castShadow = true;
    gateGroup.add(bPost);
  }
  const noticeBoard = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.24, 0.07), woodFrameMat);
  noticeBoard.position.set(0, 1.22, -7.75);
  noticeBoard.castShadow = true;
  gateGroup.add(noticeBoard);
  const redPoster = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.42, 0.09),
    new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.6 })
  );
  redPoster.position.set(0.18, 1.28, -7.75);
  gateGroup.add(redPoster);
  const bluePoster = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.24, 0.09),
    new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.6 })
  );
  bluePoster.position.set(-0.42, 1.56, -7.75);
  gateGroup.add(bluePoster);

  // Median Nose Upright Keep-Left & No-Parking Notice Sign (facing street +Z)
  const medSignPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.7, 0.08), whitePostMat);
  medSignPost.position.set(0, 0.85, 0.65);
  gateGroup.add(medSignPost);

  const medSignBoard = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.15, 0.07), [
    whitePostMat,
    whitePostMat,
    whitePostMat,
    whitePostMat,
    new THREE.MeshStandardMaterial({ map: textures.gateMedianSignTex, roughness: 0.4 }),
    whitePostMat,
  ]);
  medSignBoard.position.set(0, 1.18, 0.72);
  medSignBoard.castShadow = true;
  gateGroup.add(medSignBoard);

  // Flush Yellow-and-Black Speed Bumps across Entry (-X) & Exit (+X) lanes aligned with median end
  const bumpYellowMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.62 });
  for (const [startX, endX] of [
    [-5.35, -1.05],
    [1.05, 5.45],
  ]) {
    const countSeg = 8;
    const segW = (endX - startX) / countSeg;
    for (let b = 0; b < countSeg; b++) {
      const bx = startX + (b + 0.5) * segW;
      const bump = new THREE.Mesh(
        new THREE.BoxGeometry(segW * 0.94, 0.045, 0.48),
        b % 2 === 0 ? bumpYellowMat : blkCurbMat
      );
      bump.position.set(bx, 0.06, -7.8);
      gateGroup.add(bump);
    }
  }

  // Steel drainage grate flush on the exit driveway apron beside PR & Guardhouse
  const drainGrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.02, 1.35),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6, metalness: 0.65 })
  );
  drainGrate.position.set(5.75, 0.062, -2.35);
  gateGroup.add(drainGrate);

  // Safety Banner on Right Blue-and-White Perimeter Fence ("จุดอาสาจราจรและความปลอดภัย")
  const safetyBanner = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.08, 0.06),
    new THREE.MeshStandardMaterial({ map: textures.gateSafetyBannerTex, roughness: 0.48 })
  );
  safetyBanner.position.set(10.8, 1.05, 0.16);
  gateGroup.add(safetyBanner);

  // Tall Twin-Arm Highway Lamp Post mounted neatly on the median island (not in the road)
  const tallPoleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.45, metalness: 0.65 });
  const tallPole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 6.8, 8), tallPoleMat);
  tallPole.position.set(0, 3.4, -6.8);
  tallPole.castShadow = true;
  gateGroup.add(tallPole);

  const gateLampMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: new THREE.Color('#ffcf5c'),
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  signGlowMaterials.push(gateLampMat);

  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.08), tallPoleMat);
    arm.position.set(sx * 0.78, 6.75, -6.8);
    arm.rotation.z = sx * 0.25;
    gateGroup.add(arm);

    const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.28), gateLampMat);
    lampHead.position.set(sx * 1.52, 6.95, -6.8);
    gateGroup.add(lampHead);

    const gateHalo = new THREE.Sprite(lampHaloMaterial);
    gateHalo.position.set(sx * 1.52, 6.95, -6.8);
    gateHalo.scale.set(3.4, 3.4, 1);
    gateGroup.add(gateHalo);
  }

  group.add(gateGroup);

  // Red-and-white striped sidewalk curb wrapping along ถ.วัฒนานุวงศ์ left & right of the wide entrance apron
  const redCurbMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.65 });
  const whiteCurbMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 });
  for (let i = 0; i < 42; i++) {
    const cx = -43 + i * 1.1;
    // Leave wide entrance/exit opening gap around x = -29.2..-17.8
    if (cx > -29.2 && cx < -17.8) continue;
    const curbSeg = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 0.22, 0.35),
      i % 2 === 0 ? redCurbMat : whiteCurbMat
    );
    curbSeg.position.set(cx, 0.08, 65.3);
    curbSeg.receiveShadow = true;
    group.add(curbSeg);
  }
  // Opposite (south) red-and-white curb segments framing the crosswalk on ถ.วัฒนานุวงศ์
  for (let i = 0; i < 12; i++) {
    const cx = -16.5 + i * 1.1;
    const southCurbSeg = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 0.2, 0.35),
      i % 2 === 0 ? redCurbMat : whiteCurbMat
    );
    southCurbSeg.position.set(cx, 0.06, 78.18);
    southCurbSeg.receiveShadow = true;
    group.add(southCurbSeg);
  }
  // Curved inward red-white curbs along the sides of the Exit (+X) and sweeping West Entry (-X) garden edge
  for (let s = 0; s < 7; s++) {
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.2, 0.92),
      s % 2 === 0 ? redCurbMat : whiteCurbMat
    );
    seg.position.set(-17.68, 0.09, 64.8 - s * 0.98);
    group.add(seg);
  }

  const entryCurbCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-29.15, 0, 64.8),
      new THREE.Vector3(-29.15, 0, 58.2),
      new THREE.Vector3(-29.25, 0, 53.8),
      new THREE.Vector3(-30.5, 0, 52.0),
      new THREE.Vector3(-33.2, 0, 51.7),
      new THREE.Vector3(-36.5, 0, 53.2),
      new THREE.Vector3(-38.6, 0, 55.6),
      new THREE.Vector3(-39.6, 0, 57.8),
    ],
    false,
    'catmullrom',
    0.4
  );
  const curbSegs = 26;
  for (let s = 0; s < curbSegs; s++) {
    const u0 = s / curbSegs;
    const u1 = (s + 1) / curbSegs;
    const pt = entryCurbCurve.getPointAt((u0 + u1) / 2);
    const tan = entryCurbCurve.getTangentAt((u0 + u1) / 2);
    const segLen = entryCurbCurve.getLength() / curbSegs;
    const cMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.2, segLen * 0.94),
      s % 2 === 0 ? redCurbMat : whiteCurbMat
    );
    cMesh.position.set(pt.x, 0.09, pt.z);
    cMesh.rotation.y = Math.atan2(tan.x, tan.z);
    cMesh.receiveShadow = true;
    group.add(cMesh);
  }

  // Entry corner garden details from photo: black hand-washing drum with faucet, potted plants, palm tree & shrubs
  const washDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.72, 10),
    new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.65 })
  );
  washDrum.position.set(-30.0, 0.36, 53.7);
  washDrum.castShadow = true;
  group.add(washDrum);
  const washBasin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.08, 10),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.3, metalness: 0.75 })
  );
  washBasin.position.set(-30.0, 0.74, 53.7);
  group.add(washBasin);
  const washFaucet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.25, metalness: 0.85 })
  );
  washFaucet.position.set(-30.0, 0.86, 53.55);
  group.add(washFaucet);

  // Two cute terracotta potted plants next to the hand-washing drum
  for (const [px, pz] of [
    [-30.45, 54.05],
    [-30.65, 53.7],
  ] as Array<[number, number]>) {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.1, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.82 })
    );
    pot.position.set(px, 0.11, pz);
    group.add(pot);
    const leaf = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({ color: '#65a30d', roughness: 0.8, flatShading: true })
    );
    leaf.position.set(px, 0.32, pz);
    group.add(leaf);
  }

  // Ornamental Palm Tree right inside the curved Entry garden corner (matching photo right)
  const palmX = -31.2;
  const palmZ = 53.1;
  const palmTrunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 2.35, 7),
    new THREE.MeshStandardMaterial({ color: '#78716c', roughness: 0.9 })
  );
  palmTrunk.position.set(palmX, 1.175, palmZ);
  palmTrunk.castShadow = true;
  group.add(palmTrunk);
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.78, flatShading: true });
  for (let f = 0; f < 7; f++) {
    const ang = (f / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 1.25), palmFrondMat);
    frond.position.set(palmX + Math.sin(ang) * 0.55, 2.35, palmZ + Math.cos(ang) * 0.55);
    frond.rotation.y = ang;
    frond.rotation.x = 0.38;
    frond.castShadow = true;
    group.add(frond);
  }

  // Trimmed low green shrubs inside the curved Entry corner
  for (const [sx, sz] of [
    [-30.5, 54.6],
    [-31.6, 53.7],
    [-32.9, 53.0],
    [-34.6, 53.5],
    [-36.5, 54.6],
  ] as Array<[number, number]>) {
    const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), shrubMat);
    sh.position.set(sx, 0.34, sz);
    sh.scale.set(1.2, 0.78, 1.2);
    sh.castShadow = true;
    group.add(sh);
  }

  // 7. Instanced Low-Poly Trees (Trunk + 2-tier Foliage)
  const treeCoords: [number, number][] = [
    // Front garden around 17, 18, 20, 30, 19 (kept cleanly clear of dual-lane entrance, PR office & guardhouse)
    [-10.2, 49.5], [-8.8, 55.2], [-9.8, 61.2], [-8.0, 58.5], [-1.5, 58.5], [1.2, 50],
    [-2.5, 47.5], [-37.6, 58.6], [-37, 61],
    // Around 1, 2, 5, 25 (flanking Building 1 cleanly off the West road & forecourt)
    [-45.6, 42.5], [-45.6, 37.0], [-42.2, 29.6], [-37.5, 29.2], [-48, 24], [-48, 17],
    [-20, 34], [-19.5, 29], [-19.8, 39.5], [-19.5, 43.2],
    // Around 3, 21, 22, 7, 23, 6
    [-49, 12], [-41, -12], [-37, -11], [-24, -13], [-51.8, -16.2], [-53, -30],
    [-43, -38], [-53, -44], [-53, -55], [-21, -36], [-18, -32], [-18, -57],
    // Middle & Right column trees
    [2.5, 44], [21.5, 45], [25, 28], [26, 18], [26, 10],
    [46.8, 17], [47.2, 26], [47.2, -56], [25.8, -24.8], [25, -55],
    // Outer avenue trees along surrounding streets
    [-61, -45], [-61, -20], [-61, 15], [-61, 45],
    [51.0, -45], [51.0, -10], [51.0, 25], [51.0, 50],
    [-42, -66.5], [-18, -66.5], [15, -66.5], [42, -66.5],
    [-45, 66.5], [0, 66.5], [28, 66.5], [46.5, 66.5],
  ];

  const count = treeCoords.length;
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 1.5, 6);
  trunkGeo.translate(0, 0.75, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#784b2a', roughness: 0.9 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;

  const crown1Geo = new THREE.DodecahedronGeometry(1.45, 0);
  crown1Geo.translate(0, 2.35, 0);
  const crownMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.8,
    flatShading: true,
  });
  const crown1Inst = new THREE.InstancedMesh(crown1Geo, crownMat, count);
  crown1Inst.castShadow = true;
  crown1Inst.receiveShadow = true;

  const crown2Geo = new THREE.DodecahedronGeometry(1.05, 0);
  crown2Geo.translate(0.3, 3.35, 0.2);
  const crown2Inst = new THREE.InstancedMesh(crown2Geo, crownMat, count);
  crown2Inst.castShadow = true;

  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();
  const greenPalette = ['#2f9e44', '#37b24d', '#40c057', '#2b8a3e', '#51cf66'];

  treeCoords.forEach(([tx, tz], i) => {
    const scale = 0.85 + ((i * 37) % 10) * 0.032;
    const rot = ((i * 73) % 360) * (Math.PI / 180);
    dummy.position.set(tx, 0, tz);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(scale, scale * (0.95 + (i % 3) * 0.08), scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    crown1Inst.setMatrixAt(i, dummy.matrix);
    crown2Inst.setMatrixAt(i, dummy.matrix);

    cColor.set(greenPalette[i % greenPalette.length]);
    crown1Inst.setColorAt(i, cColor);
    cColor.offsetHSL(0.01, 0, 0.05);
    crown2Inst.setColorAt(i, cColor);
  });

  trunkInst.computeBoundingSphere();
  crown1Inst.computeBoundingSphere();
  crown2Inst.computeBoundingSphere();
  group.add(trunkInst, crown1Inst, crown2Inst);

  // 8. Street & Walkway Lamps (Light up brightly at night!)
  const lampCoords: [number, number][] = [
    // Campus interior avenues & courtyards
    [-29.5, 52.0], [-14.5, 48.5], [-5.0, 45.2], [4, 41.5],
    [-44.8, 45.4], [-51.8, 50.2], [-53, 32], [-53, 12], [-53, -12], [-53, -36],
    [-1.5, 35.5], [-1.5, 10.5], [-1.5, -8], [-1.5, -30], [-1.5, -52],
    [20.5, 34], [20.5, 10], [20.5, -16], [20.5, -42],
    [35, 29], [47.6, 28], [47.8, 4.5], [47.8, -56.5],
    [-34, 60], [-8, 59], [22, 59],
    // Main entrance & rear gate flanking lamps (safely on sidewalk curbs outside driving lanes)
    [-29.4, 61.5], [-17.3, 55.0], [-3.5, -61.5], [3.1, -61.5],
    // Surrounding city avenues (ถ.โพนพิสัย, ถ.วัฒนานุวงศ์, ถ.เบญจางค์, ถ.พรานพร้าว)
    [-50, -65.5], [-24, -65.5], [22, -65.5], [46.0, -65.5],
    [-51, 65.5], [-42, 65.5], [-13, 65.5], [14, 65.5], [42, 65.5],
    [-59, -48], [-59, -18], [-59, 12], [-59, 42],
    [50.8, -48], [50.8, -18], [50.8, 12], [50.8, 42],
  ];

  const lampBulbMaterial = new THREE.MeshStandardMaterial({
    color: '#fffce8',
    emissive: new THREE.Color('#ffdf6d'),
    emissiveIntensity: 0.15,
    roughness: 0.18,
  });
  const lampPoolMaterial = new THREE.MeshBasicMaterial({
    map: textures.lightGlowTex,
    color: '#ffd86b',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const lampPoleMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.45,
    metalness: 0.7,
  });

  const poleGeo = new THREE.CylinderGeometry(0.09, 0.14, 3.6, 6);
  const bulbGeo = new THREE.SphereGeometry(0.36, 8, 8);
  const capGeo = new THREE.ConeGeometry(0.5, 0.28, 6);
  const poolGeo = new THREE.PlaneGeometry(7.8, 7.8);

  lampCoords.forEach(([lx, lz]) => {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);

    const p = new THREE.Mesh(poleGeo, lampPoleMat);
    p.position.y = 1.8;
    p.castShadow = !isSoftwareGl;
    lamp.add(p);

    const bulb = new THREE.Mesh(bulbGeo, lampBulbMaterial);
    bulb.position.y = 3.72;
    lamp.add(bulb);

    const halo = new THREE.Sprite(lampHaloMaterial);
    halo.position.y = 3.72;
    halo.scale.set(3.2, 3.2, 1);
    lamp.add(halo);

    const cap = new THREE.Mesh(capGeo, lampPoleMat);
    cap.position.y = 4.02;
    lamp.add(cap);

    const pool = new THREE.Mesh(poolGeo, lampPoolMaterial);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.09;
    lamp.add(pool);

    group.add(lamp);
  });

  // Extra ground glow pools under main twin-arm gate floodlight, front monument sign & rear gate
  for (const [gx, gz, sc] of [
    [-23.5, 56.7, 1.3],
    [-35.1, 64.8, 1.05],
    [-0.2, -63.5, 1.15],
  ] as Array<[number, number, number]>) {
    const gPool = new THREE.Mesh(poolGeo, lampPoolMaterial);
    gPool.rotation.x = -Math.PI / 2;
    gPool.position.set(gx, 0.095, gz);
    gPool.scale.set(sc, sc, 1);
    group.add(gPool);
  }

  // Selective localized PointLights for warm night accents around campus hubs without blowing out cool moonlight
  const nightLightCoords: [number, number, number][] = [
    [-23.5, 7.0, 58], // Main gate, PR, Guardhouse, Monument sign & Shrine 20
    [-5.5, 6.5, 51],  // Flagpole 18, Witsanu Shrine 17 & front garden
    [-32, 8.0, 38],   // Building 1 Admin & parking plaza
    [-33, 8.0, 18],   // Buildings 2, 5 & covered walkways
    [-32, 8.0, -4],   // Building 3 & central courtyard
    [-38, 8.0, -24],  // Canteen 7 & 21/22/23
    [-34, 10.0, -50], // Building 6 & rear monument sign
    [-8, 9.0, -36],   // Buildings 4 & 8 Electrical + Rear Gate
    [10, 8.5, -34],   // Building 9 Industrial
    [10, 8.5, -4],    // Buildings 12 & 13 Central
    [11, 8.0, 42],    // Buildings 25 & 16 EV
    [36, 9.0, -36],   // Building 10 Construction
    [36, 9.0, -6],    // Building 11 Production & 14 Library
    [36, 9.5, 42],    // Building 15 Automotive & SE parking
  ];
  const nightLights: THREE.PointLight[] = nightLightCoords.map(([x, y, z]) => {
    const pl = new THREE.PointLight('#ffd782', 0, 46, 1.25);
    pl.position.set(x, y, z);
    group.add(pl);
    return pl;
  });

  // 9. Cute Campus Vehicles on main street & parking areas (from diorama Image 2)
  const addVehicle = (x: number, z: number, rotY: number, color: string, isBus = false) => {
    const v = new THREE.Group();
    const w = isBus ? 5.2 : 2.5;
    const h = isBus ? 1.8 : 0.8;
    const d = isBus ? 1.8 : 1.3;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.35 })
    );
    body.position.y = h / 2 + 0.25;
    body.castShadow = true;
    v.add(body);
    if (!isBus) {
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.58, 1.15),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.25 })
      );
      cab.position.set(-0.15, h + 0.48, 0);
      v.add(cab);
    }
    v.position.set(x, 0, z);
    v.rotation.y = rotY;
    group.add(v);
  };

  // Parked vehicles in designated white parking bays (flush along front of Bldg 1, Bldg 26 apron, 14/15 yard, SE fence bays)
  addVehicle(-37.75, 47.25, Math.PI / 2, '#f8fafc');
  addVehicle(-28.75, 47.25, Math.PI / 2, '#f8fafc');
  addVehicle(-26.65, 47.25, Math.PI / 2, '#1e293b');
  addVehicle(-24.55, 47.25, Math.PI / 2, '#64748b');
  addVehicle(-22.45, 47.25, Math.PI / 2, '#2563eb');
  addVehicle(-43.0, 56.8, 0, '#334155');
  addVehicle(32.5, 27.5, 0, '#0ea5e9');
  addVehicle(38.0, 27.5, Math.PI, '#f8fafc');
  addVehicle(31.7, 60.4, Math.PI / 2, '#ef4444');
  addVehicle(36.5, 60.4, Math.PI / 2, '#0ea5e9');
  addVehicle(41.3, 60.4, Math.PI / 2, '#f8fafc');

  // Animated traffic moving along perimeter city roads & internal campus avenues
  const traffic = createTrafficSystem();
  group.add(traffic.group);

  // 10. Outer Sky Low-Poly Clouds & Night Sky Starfield Dome
  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.92,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0.85,
  });
  const cloudPuffGeo = new THREE.DodecahedronGeometry(3.2, 0);
  const cloudSpots: Array<[number, number, number, number]> = [
    [-125, 48, -145, 1.25],
    [-68, 52, -162, 1.0],
    [12, 46, -158, 1.15],
    [82, 50, -150, 1.3],
    [142, 45, -108, 1.05],
    [152, 48, 28, 1.1],
    [-148, 46, -42, 1.1],
    [-132, 50, 118, 0.95],
    [76, 49, 148, 1.1],
  ];
  cloudSpots.forEach(([cx, cy, cz, sc]) => {
    const cGroup = new THREE.Group();
    cGroup.position.set(cx, cy, cz);
    cGroup.scale.setScalar(sc);
    for (const [px, py, pz, psx, psy] of [
      [-3.1, -0.4, 0.2, 0.85, 0.65],
      [0, 0.35, 0, 1.25, 0.8],
      [3.2, -0.3, -0.3, 0.9, 0.68],
      [1.1, -0.5, 1.5, 0.75, 0.6],
    ]) {
      const puff = new THREE.Mesh(cloudPuffGeo, cloudMaterial);
      puff.position.set(px, py, pz);
      puff.scale.set(psx, psy, 0.85);
      cGroup.add(puff);
    }
    group.add(cGroup);
  });

  const starCount = 320;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 210;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi) + 10;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starsGeo = new THREE.BufferGeometry();
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starsMat = new THREE.PointsMaterial({
    color: '#e2e8f0',
    size: 1.35,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const starsPoints = new THREE.Points(starsGeo, starsMat);
  group.add(starsPoints);

  return {
    group,
    lampBulbMaterial,
    lampHaloMaterial,
    lampPoolMaterial,
    signGlowMaterials,
    nightLights,
    cloudMaterial,
    starsPoints,
    traffic,
    dispose: () => {
      traffic.dispose();
      crosswalkPadGeo.dispose();
      crosswalkEdgeGeo.dispose();
      crosswalkBarGeo.dispose();
      crosswalkRedMat.dispose();
      crosswalkWhiteMat.dispose();
      cloudPuffGeo.dispose();
      cloudMaterial.dispose();
      starsGeo.dispose();
      starsMat.dispose();
      lampBulbMaterial.dispose();
      lampHaloMaterial.dispose();
      lampPoolMaterial.dispose();
      signGlowMaterials.forEach((m) => m.dispose());
    },
  };
}
