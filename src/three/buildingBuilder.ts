import * as THREE from 'three';
import { CampusLocation } from '../data/campusData';
import { ProceduralTextures } from './textures';

export interface BuiltBuilding {
  location: CampusLocation;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  labelWorldPos: THREE.Vector3;
  height: number;
  highlightRing: THREE.Mesh;
}

export interface BuildingBuildContext {
  textures: ProceduralTextures;
  windowMaterials: THREE.MeshStandardMaterial[];
  shrineGlowMaterials: THREE.MeshStandardMaterial[];
  animatedFlags: THREE.Mesh[];
}

function createHippedRoof(
  w: number,
  d: number,
  height: number,
  color: string,
  tex: THREE.CanvasTexture
): THREE.Group {
  const roofGroup = new THREE.Group();
  const overhang = 0.7;
  const rw = w + overhang * 2;
  const rd = d + overhang * 2;

  // Base fascia / eave trim
  const eaveGeo = new THREE.BoxGeometry(rw, 0.28, rd);
  const eaveMat = new THREE.MeshStandardMaterial({
    color: '#e8e2d5',
    roughness: 0.75,
    metalness: 0.05,
  });
  const eave = new THREE.Mesh(eaveGeo, eaveMat);
  eave.position.y = 0.14;
  eave.castShadow = true;
  eave.receiveShadow = true;
  roofGroup.add(eave);

  // Hipped roof geometry using custom BufferGeometry (4 sloped trapezoids/triangles)
  const ridgeHalfLen = Math.max(0, (Math.max(rw, rd) - Math.min(rw, rd)) * 0.42);
  const isWideX = rw >= rd;
  const hw = rw / 2;
  const hd = rd / 2;

  const rx1 = isWideX ? -ridgeHalfLen : 0;
  const rz1 = isWideX ? 0 : -ridgeHalfLen;
  const rx2 = isWideX ? ridgeHalfLen : 0;
  const rz2 = isWideX ? 0 : ridgeHalfLen;

  const positions: number[] = [];
  const pushTri = (a: number[], b: number[], c: number[]) => {
    positions.push(...a, ...b, ...c);
  };

  const bl = [-hw, 0.28, hd];
  const br = [hw, 0.28, hd];
  const tr = [hw, 0.28, -hd];
  const tl = [-hw, 0.28, -hd];
  const r1 = [rx1, height + 0.28, rz1];
  const r2 = [rx2, height + 0.28, rz2];

  if (isWideX) {
    // Front slope (bl, br, r2, r1)
    pushTri(bl, br, r2);
    pushTri(bl, r2, r1);
    // Back slope (tr, tl, r1, r2)
    pushTri(tr, tl, r1);
    pushTri(tr, r1, r2);
    // Left hip
    pushTri(tl, bl, r1);
    // Right hip
    pushTri(br, tr, r2);
  } else {
    // Left slope (tl, bl, r2, r1)
    pushTri(tl, bl, r2);
    pushTri(tl, r2, r1);
    // Right slope (br, tr, r1, r2)
    pushTri(br, tr, r1);
    pushTri(br, r1, r2);
    // Back hip
    pushTri(tr, tl, r1);
    // Front hip
    pushTri(bl, br, r2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();

  // Simple planar UVs for tile texture
  const uvArr = new Float32Array((positions.length / 3) * 2);
  for (let i = 0; i < positions.length; i += 3) {
    const idx = (i / 3) * 2;
    uvArr[idx] = positions[i] * 0.12;
    uvArr[idx + 1] = positions[i + 2] * 0.12;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));

  const roofMat = new THREE.MeshStandardMaterial({
    color,
    map: tex,
    roughness: 0.58,
    metalness: 0.08,
    flatShading: true,
  });
  const roofMesh = new THREE.Mesh(geo, roofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  roofGroup.add(roofMesh);

  // Ridge cap bar
  const ridgeCapGeo = new THREE.BoxGeometry(
    isWideX ? Math.max(0.6, ridgeHalfLen * 2 + 0.25) : 0.35,
    0.22,
    isWideX ? 0.35 : Math.max(0.6, ridgeHalfLen * 2 + 0.25)
  );
  const ridgeCapMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color).multiplyScalar(0.82),
    roughness: 0.5,
  });
  const ridgeCap = new THREE.Mesh(ridgeCapGeo, ridgeCapMat);
  ridgeCap.position.y = height + 0.28;
  roofGroup.add(ridgeCap);

  return roofGroup;
}

function addSolarPanels(
  parent: THREE.Group,
  w: number,
  d: number,
  baseY: number,
  roofHeight: number,
  solarTex: THREE.CanvasTexture
) {
  const isWideX = w >= d;
  const panelMat = new THREE.MeshStandardMaterial({
    map: solarTex,
    roughness: 0.22,
    metalness: 0.65,
  });

  const rows = isWideX ? 2 : Math.max(2, Math.floor(d / 6.5));
  const cols = isWideX ? Math.max(2, Math.floor(w / 6.5)) : 2;
  const pw = isWideX ? (w * 0.74) / cols : w * 0.32;
  const pd = isWideX ? d * 0.32 : (d * 0.74) / rows;

  const slopeAngle = Math.atan2(roofHeight, (isWideX ? d : w) * 0.5) * 0.85;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const panelGeo = new THREE.BoxGeometry(pw * 0.88, 0.14, pd * 0.84);
      const panel = new THREE.Mesh(panelGeo, panelMat);

      if (isWideX) {
        const xOff = ((c + 0.5) / cols - 0.5) * w * 0.72;
        const side = r === 0 ? -1 : 1;
        panel.position.set(xOff, baseY + roofHeight * 0.56 + 0.18, side * d * 0.23);
        panel.rotation.x = side * slopeAngle;
      } else {
        const zOff = ((r + 0.5) / rows - 0.5) * d * 0.72;
        const side = c === 0 ? -1 : 1;
        panel.position.set(side * w * 0.23, baseY + roofHeight * 0.56 + 0.18, zOff);
        panel.rotation.z = -side * slopeAngle;
      }
      panel.castShadow = true;
      parent.add(panel);
    }
  }
}

function addWindowBands(
  group: THREE.Group,
  w: number,
  d: number,
  floors: number,
  floorH: number,
  plinthH: number,
  windowMat: THREE.MeshStandardMaterial
) {
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.55,
    metalness: 0.2,
  });

  for (let f = 0; f < floors; f++) {
    const wy = plinthH + f * floorH + floorH * 0.54;
    const winH = floorH * 0.44;

    // Front & Back windows
    const countX = Math.max(1, Math.floor((w - 1.5) / 2.6));
    const winW = Math.min(1.6, (w - 2.0) / Math.max(1, countX * 1.35));
    for (let i = 0; i < countX; i++) {
      const wx = ((i + 0.5) / countX - 0.5) * (w - 1.8);
      for (const side of [-1, 1]) {
        const pane = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.12), windowMat);
        pane.position.set(wx, wy, side * (d / 2 + 0.04));
        group.add(pane);

        const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.2, 0.12, 0.22), frameMat);
        sill.position.set(wx, wy - winH / 2 - 0.05, side * (d / 2 + 0.06));
        group.add(sill);
      }
    }

    // Left & Right windows
    const countZ = Math.max(1, Math.floor((d - 1.5) / 2.8));
    const winD = Math.min(1.6, (d - 2.0) / Math.max(1, countZ * 1.35));
    for (let i = 0; i < countZ; i++) {
      const wz = ((i + 0.5) / countZ - 0.5) * (d - 1.8);
      for (const side of [-1, 1]) {
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.12, winH, winD), windowMat);
        pane.position.set(side * (w / 2 + 0.04), wy, wz);
        group.add(pane);
      }
    }
  }
}

export function buildCampusBuilding(
  loc: CampusLocation,
  ctx: BuildingBuildContext
): BuiltBuilding {
  const group = new THREE.Group();
  group.position.set(loc.x, 0, loc.z);

  const winMat = new THREE.MeshStandardMaterial({
    color: '#4a7090',
    emissive: new THREE.Color('#ffca63'),
    emissiveIntensity: 0,
    roughness: 0.18,
    metalness: 0.45,
  });
  ctx.windowMaterials.push(winMat);

  const plinthMat = new THREE.MeshStandardMaterial({
    color: '#d6d3cb',
    roughness: 0.88,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: loc.wallColor,
    roughness: 0.82,
    metalness: 0.03,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: loc.accentColor,
    roughness: 0.6,
    metalness: 0.1,
  });

  let totalHeight = 4;

  if (loc.archetype === 'flagpole') {
    // 18. Flagpole with stepped octagonal plinth & fluttering Thai flag
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 0.45, 8), plinthMat);
    base1.position.y = 0.225;
    base1.receiveShadow = true;
    base1.castShadow = true;
    group.add(base1);

    const base2 = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.7, 0.55, 8),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 })
    );
    base2.position.y = 0.725;
    base2.castShadow = true;
    group.add(base2);

    const poleMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.25,
      metalness: 0.85,
    });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 12.5, 10), poleMat);
    pole.position.y = 7.25;
    pole.castShadow = true;
    group.add(pole);

    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 12),
      new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.2, metalness: 0.9 })
    );
    finial.position.y = 13.65;
    group.add(finial);

    const flagGeo = new THREE.PlaneGeometry(3.4, 2.2, 12, 4);
    flagGeo.translate(1.7, 0, 0);
    const flagMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.thaiFlagTex,
      side: THREE.DoubleSide,
      roughness: 0.65,
    });
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(0.12, 12.1, 0);
    flag.castShadow = true;
    group.add(flag);
    ctx.animatedFlags.push(flag);

    totalHeight = 14.2;
  } else if (loc.archetype === 'shrine_witsanu') {
    // 17. องค์พระวิษณุ: White marble stepped pedestal, arched gold-trimmed navy niche, standing golden statue with blue robe, marigold garland & vertical silver plumb staff
    const marbleMat = new THREE.MeshStandardMaterial({ color: '#e9edf2', roughness: 0.52, metalness: 0.05 });
    const marbleTrimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.58 });
    const navyNicheMat = new THREE.MeshStandardMaterial({
      color: '#0c1c3e',
      emissive: new THREE.Color('#172554'),
      emissiveIntensity: 0.12,
      roughness: 0.85,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#eab308',
      emissive: new THREE.Color('#fbbf24'),
      emissiveIntensity: 0.14,
      roughness: 0.25,
      metalness: 0.85,
    });
    ctx.shrineGlowMaterials.push(goldMat);

    // 1. Stepped marble plinth + front altar ledge
    const base1 = new THREE.Mesh(new THREE.BoxGeometry(loc.w, 0.55, loc.d * 0.82), marbleTrimMat);
    base1.position.set(0, 0.275, -0.2);
    base1.castShadow = true;
    base1.receiveShadow = true;
    group.add(base1);

    const base2 = new THREE.Mesh(new THREE.BoxGeometry(loc.w * 0.86, 0.75, loc.d * 0.62), marbleMat);
    base2.position.set(0, 0.925, -0.35);
    base2.castShadow = true;
    group.add(base2);

    // Front altar shelf + black-gold prayer plaque
    const altar = new THREE.Mesh(new THREE.BoxGeometry(loc.w * 0.58, 0.95, 1.45), marbleTrimMat);
    altar.position.set(0, 0.475, 1.35);
    altar.castShadow = true;
    group.add(altar);

    const plaqueMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.witsanuPlaqueTex,
      emissiveMap: ctx.textures.witsanuPlaqueTex,
      emissive: new THREE.Color('#fde68a'),
      emissiveIntensity: 0.08,
      roughness: 0.35,
    });
    ctx.shrineGlowMaterials.push(plaqueMat);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(loc.w * 0.48, 0.72, 0.08), plaqueMat);
    plaque.position.set(0, 0.48, 2.08);
    group.add(plaque);

    // Cute miniature guardian elephants & flower vases on front altar
    const elephantMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5 });
    for (const ex of [-0.85, 0.85]) {
      const elBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.46), elephantMat);
      elBody.position.set(ex, 1.12, 1.38);
      group.add(elBody);
      const elHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), elephantMat);
      elHead.position.set(ex, 1.24, 1.62);
      group.add(elHead);
      const vase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.11, 0.36, 8),
        new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.7 })
      );
      vase.position.set(ex * 0.52, 1.14, 1.45);
      group.add(vase);
    }

    // Curved side wing buttresses
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.55, 0.95), marbleMat);
      wing.position.set(sx * (loc.w * 0.42), 1.35, -0.2);
      wing.castShadow = true;
      group.add(wing);
    }

    // 2. Tall White Stepped-Gable Arch Monument Stele
    const steleW = 3.8;
    const steleH = 4.65;
    const steleShape = new THREE.Shape();
    steleShape.moveTo(-steleW / 2, 0);
    steleShape.lineTo(steleW / 2, 0);
    steleShape.lineTo(steleW / 2, steleH - 0.55);
    steleShape.lineTo(steleW * 0.34, steleH - 0.28);
    steleShape.lineTo(0, steleH);
    steleShape.lineTo(-steleW * 0.34, steleH - 0.28);
    steleShape.lineTo(-steleW / 2, steleH - 0.55);
    steleShape.closePath();

    const steleGeo = new THREE.ExtrudeGeometry(steleShape, {
      depth: 0.65,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    steleGeo.translate(0, 0, -0.325);
    const stele = new THREE.Mesh(steleGeo, marbleMat);
    stele.position.set(0, 1.3, -0.9);
    stele.castShadow = true;
    stele.receiveShadow = true;
    group.add(stele);

    // Golden Arch Border Trim & Navy Blue Recessed Arch Niche
    const archOuterW = 1.48;
    const archRectH = 2.65;
    const goldArchShape = new THREE.Shape();
    goldArchShape.moveTo(-archOuterW, 0);
    goldArchShape.lineTo(archOuterW, 0);
    goldArchShape.lineTo(archOuterW, archRectH);
    goldArchShape.absarc(0, archRectH, archOuterW, 0, Math.PI, false);
    goldArchShape.closePath();

    const goldArchGeo = new THREE.ExtrudeGeometry(goldArchShape, {
      depth: 0.18,
      bevelEnabled: false,
      curveSegments: 20,
    });
    const goldArch = new THREE.Mesh(goldArchGeo, goldMat);
    goldArch.position.set(0, 1.32, -0.62);
    group.add(goldArch);

    const archInnerW = 1.3;
    const navyShape = new THREE.Shape();
    navyShape.moveTo(-archInnerW, 0);
    navyShape.lineTo(archInnerW, 0);
    navyShape.lineTo(archInnerW, archRectH);
    navyShape.absarc(0, archRectH, archInnerW, 0, Math.PI, false);
    navyShape.closePath();

    const navyGeo = new THREE.ExtrudeGeometry(navyShape, {
      depth: 0.2,
      bevelEnabled: false,
      curveSegments: 20,
    });
    const navyNiche = new THREE.Mesh(navyGeo, navyNicheMat);
    navyNiche.position.set(0, 1.32, -0.58);
    group.add(navyNiche);

    // 3. Standing Golden Statue of Phra Witsanukam on Octagonal Marble Pedestal
    const statuePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.55, 8), marbleMat);
    statuePedestal.position.set(0, 1.58, -0.05);
    statuePedestal.castShadow = true;
    group.add(statuePedestal);

    const statueGroup = new THREE.Group();
    statueGroup.position.set(0, 1.86, -0.02);

    // Legs / golden lower base
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.72, 8), goldMat);
    legs.position.y = 0.36;
    statueGroup.add(legs);

    // Bright Royal-Blue Draped Robe (ผ้าห่มสีน้ำเงินสด)
    const blueRobeMat = new THREE.MeshStandardMaterial({
      color: '#1d4ed8',
      roughness: 0.45,
      metalness: 0.08,
    });
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 1.38, 10), blueRobeMat);
    robe.position.y = 1.18;
    robe.castShadow = true;
    statueGroup.add(robe);

    // Right arm & shoulder (golden skin)
    const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.75, 8), goldMat);
    rArm.position.set(-0.36, 1.52, 0.08);
    rArm.rotation.z = -0.35;
    rArm.rotation.x = -0.4;
    statueGroup.add(rArm);

    // Head & Traditional Thai Golden Chada Crown
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), goldMat);
    head.position.y = 2.08;
    statueGroup.add(head);

    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.52, 8), goldMat);
    crown.position.y = 2.48;
    statueGroup.add(crown);

    // Yellow Marigold Garland (พวงมาลัยดอกดาวเรือง)
    const marigoldMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.15,
      roughness: 0.6,
    });
    for (const gx of [-0.14, 0.14]) {
      const garland = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.35, 6), marigoldMat);
      garland.position.set(gx, 1.28, 0.32);
      statueGroup.add(garland);
    }
    const baseGarland = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 6, 14), marigoldMat);
    baseGarland.rotation.x = Math.PI / 2;
    baseGarland.position.set(0, 0.08, 0.18);
    statueGroup.add(baseGarland);

    // Tall Silver-White Vertical Staff / Plumb-Bob Line (ไม้เท้าและลูกดิ่งช่าง)
    const silverMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.2,
      metalness: 0.85,
    });
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.95, 8), silverMat);
    staff.position.set(0.02, 1.48, 0.42);
    staff.castShadow = true;
    statueGroup.add(staff);

    const plumbBob = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8), silverMat);
    plumbBob.rotation.x = Math.PI;
    plumbBob.position.set(0.36, 0.62, 0.34);
    statueGroup.add(plumbBob);

    group.add(statueGroup);

    totalHeight = 6.5;
  } else if (loc.archetype === 'shrine_buddha') {
    // 20. แท่นพระพุทธรูป: White-and-gold 4-pillar Thai Mondop pavilion with pointed Bai-Raka gables,
    // tall tiered spire, golden Maravijaya Buddha on lotus throne, dark bronze plaque,
    // altar incense bowl & vases, angled white wing backdrop wall with brown piers & trimmed hedges
    const pureWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.72 });
    const trimCreamMat = new THREE.MeshStandardMaterial({ color: '#ede8dc', roughness: 0.76 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#eab308',
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.14,
      roughness: 0.26,
      metalness: 0.84,
    });
    ctx.shrineGlowMaterials.push(goldMat);
    const maroonMat = new THREE.MeshStandardMaterial({ color: '#581c24', roughness: 0.75 });
    const pierBrownMat = new THREE.MeshStandardMaterial({ color: '#6b5344', roughness: 0.85 });

    // Stepped white concrete base & tiered pedestal (ฐานปัทม์)
    const plinthBase = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 4.6), pureWhiteMat);
    plinthBase.position.y = 0.14;
    plinthBase.castShadow = true;
    plinthBase.receiveShadow = true;
    group.add(plinthBase);

    const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.34, 3.85), pureWhiteMat);
    step1.position.y = 0.45;
    step1.castShadow = true;
    step1.receiveShadow = true;
    group.add(step1);

    const step2 = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.36, 3.25), pureWhiteMat);
    step2.position.y = 0.8;
    step2.castShadow = true;
    step2.receiveShadow = true;
    group.add(step2);

    const podium = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.62, 2.75), pureWhiteMat);
    podium.position.y = 1.29;
    podium.castShadow = true;
    podium.receiveShadow = true;
    group.add(podium);

    // Dark bronze nameplate plaque ("พระพุทธพิทักษ์มงคลโลกนาถ") centered on front podium face
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.buddhaPlaqueTex,
      emissiveMap: ctx.textures.buddhaPlaqueTex,
      emissive: new THREE.Color('#facc15'),
      emissiveIntensity: 0.12,
      roughness: 0.35,
    });
    ctx.shrineGlowMaterials.push(plaqueMat);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.32, 0.08), [
      goldMat,
      goldMat,
      goldMat,
      goldMat,
      plaqueMat,
      goldMat,
    ]);
    plaque.position.set(0, 1.32, 2.75 / 2 + 0.03);
    group.add(plaque);

    // Front altar offerings on lower step (golden incense bowl, sticks, filigree arcs & flanking vases)
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.24, 12), goldMat);
    bowl.position.set(0, 0.4, 2.02);
    bowl.castShadow = true;
    group.add(bowl);

    const incenseMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.8 });
    for (const ix of [-0.06, 0, 0.06]) {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 5), incenseMat);
      stick.position.set(ix, 0.58, 2.02);
      stick.rotation.z = ix * 1.4;
      group.add(stick);
    }

    for (const sx of [-1, 1]) {
      const wingArc = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 6, 12, Math.PI * 0.7), goldMat);
      wingArc.position.set(sx * 0.3, 0.55, 2.02);
      wingArc.rotation.z = sx === -1 ? Math.PI * 0.15 : Math.PI * 0.15 + Math.PI / 2;
      group.add(wingArc);

      const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.3, 8), goldMat);
      vase.position.set(sx * 0.62, 0.43, 2.02);
      vase.castShadow = true;
      group.add(vase);
    }

    // 4 White Mondop Corner Pillars + Golden Corner Kanok Flame Finials
    const colDist = 1.02;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.42), pureWhiteMat);
        colBase.position.set(sx * colDist, 1.71, sz * colDist);
        group.add(colBase);

        const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.25, 0.32), pureWhiteMat);
        col.position.set(sx * colDist, 2.82, sz * colDist);
        col.castShadow = true;
        group.add(col);

        const colCap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.44), pureWhiteMat);
        colCap.position.set(sx * colDist, 3.96, sz * colDist);
        group.add(colCap);

        // Golden sculpted corner Kanok flame ornament at pillar base
        const kanok = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 6), goldMat);
        kanok.position.set(sx * (colDist + 0.18), 1.98, sz * (colDist + 0.18));
        kanok.rotation.z = -sx * 0.16;
        kanok.rotation.x = sz * 0.16;
        group.add(kanok);
      }
    }

    // Tiered White-and-Gold Lotus Pedestal + Golden Seated Maravijaya Buddha Statue
    const lotusBase1 = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 1.38), pureWhiteMat);
    lotusBase1.position.y = 1.72;
    group.add(lotusBase1);

    const lotusBase2 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 1.14), pureWhiteMat);
    lotusBase2.position.y = 1.95;
    group.add(lotusBase2);

    const lotusCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.22, 14), goldMat);
    lotusCollar.position.y = 2.17;
    lotusCollar.castShadow = true;
    group.add(lotusCollar);

    const buddhaGroup = new THREE.Group();
    buddhaGroup.position.y = 2.28;

    const lap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.26, 0.56), goldMat);
    lap.position.set(0, 0.13, 0.04);
    lap.castShadow = true;
    buddhaGroup.add(lap);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.29, 0.62, 10), goldMat);
    torso.position.set(0, 0.52, -0.02);
    torso.castShadow = true;
    buddhaGroup.add(torso);

    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.46, 8), goldMat);
      arm.position.set(sx * 0.28, 0.52, 0.04);
      arm.rotation.z = sx * 0.28;
      arm.rotation.x = -0.25;
      buddhaGroup.add(arm);
    }

    const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), goldMat);
    bHead.position.set(0, 0.98, 0);
    bHead.castShadow = true;
    buddhaGroup.add(bHead);

    const ushnisha = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), goldMat);
    ushnisha.position.set(0, 1.16, 0);
    buddhaGroup.add(ushnisha);

    const ketumala = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 8), goldMat);
    ketumala.position.set(0, 1.33, 0);
    buddhaGroup.add(ketumala);

    group.add(buddhaGroup);

    // 4-Sided Steep Pointed Thai Gable Arches (ซุ้มหน้าบันจั่วแหลม 4 ทิศ) with Golden Bai-Raka & Chofa
    const gableEaveY = 4.02;
    const gablePeakOffset = 1.55;
    const gableHalfSpan = 1.05;
    const slopeLen = Math.hypot(gableHalfSpan, gablePeakOffset) + 0.14;
    const slopeAng = Math.atan2(gablePeakOffset, gableHalfSpan);

    for (let dir = 0; dir < 4; dir++) {
      const gable = new THREE.Group();
      gable.position.y = gableEaveY;
      gable.rotation.y = (dir * Math.PI) / 2;

      for (const sx of [-1, 1]) {
        // White structural arch beam
        const wBeam = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.18, 0.22), pureWhiteMat);
        wBeam.position.set((sx * gableHalfSpan) / 2, gablePeakOffset / 2, 1.04);
        wBeam.rotation.z = -sx * slopeAng;
        wBeam.castShadow = true;
        gable.add(wBeam);

        // Maroon recessed inner soffit trim
        const mTrim = new THREE.Mesh(new THREE.BoxGeometry(slopeLen - 0.16, 0.08, 0.2), maroonMat);
        mTrim.position.set((sx * gableHalfSpan) / 2, gablePeakOffset / 2 - 0.08, 0.98);
        mTrim.rotation.z = -sx * slopeAng;
        gable.add(mTrim);

        // Golden Bai-Raka bargeboard strip + 3 ascending flame teeth
        const gStrip = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.08, 0.1, 0.25), goldMat);
        gStrip.position.set((sx * gableHalfSpan) / 2, gablePeakOffset / 2 + 0.09, 1.06);
        gStrip.rotation.z = -sx * slopeAng;
        gable.add(gStrip);

        for (let k = 0; k < 3; k++) {
          const frac = 0.28 + k * 0.26;
          const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 5), goldMat);
          tooth.position.set(sx * gableHalfSpan * (1 - frac), gablePeakOffset * frac + 0.22, 1.06);
          tooth.rotation.z = sx * 0.18;
          gable.add(tooth);
        }
      }

      // Golden Chofa peak finial
      const chofa = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 6), goldMat);
      chofa.position.set(0, gablePeakOffset + 0.26, 1.08);
      gable.add(chofa);

      group.add(gable);
    }

    // Central Tiered White & Gold Mondop Roof + Tall Slender Prasat Spire (ยอดมณฑป)
    const roofTier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.72, 1.45, 4), pureWhiteMat);
    roofTier1.rotation.y = Math.PI / 4;
    roofTier1.position.y = 4.78;
    roofTier1.castShadow = true;
    group.add(roofTier1);

    // 4 Golden corner hip-ribs & corner Hang-Hong finials on Mondop roof
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cornerSpire = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 6), goldMat);
        cornerSpire.position.set(sx * 0.96, 4.72, sz * 0.96);
        group.add(cornerSpire);
      }
    }

    const roofTier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.66, 0.65, 8), pureWhiteMat);
    roofTier2.position.y = 5.75;
    roofTier2.castShadow = true;
    group.add(roofTier2);

    const goldRing = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.16, 8), goldMat);
    goldRing.position.y = 5.48;
    group.add(goldRing);

    const upperCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.55, 8), pureWhiteMat);
    upperCone.position.y = 6.82;
    upperCone.castShadow = true;
    group.add(upperCone);

    const topGoldSpire = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.9, 8), goldMat);
    topGoldSpire.position.y = 7.95;
    group.add(topGoldSpire);

    // Angled White Concrete Backdrop Wing Wall (กำแพงฉากหลังสีขาวปีกเอียง) + Brown Piers
    const backWallCenter = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.55, 0.26), pureWhiteMat);
    backWallCenter.position.set(0, 1.275, -1.95);
    backWallCenter.castShadow = true;
    backWallCenter.receiveShadow = true;
    group.add(backWallCenter);

    const backWallCap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.36), trimCreamMat);
    backWallCap.position.set(0, 2.6, -1.95);
    group.add(backWallCap);

    for (const sx of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(sx * 1.55, 0, -1.95);
      wing.rotation.y = -sx * 0.36;

      const wingWall = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.55, 0.24), pureWhiteMat);
      wingWall.position.set(sx * 0.92, 1.275, 0);
      wingWall.castShadow = true;
      wingWall.receiveShadow = true;
      wing.add(wingWall);

      const wingCap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.34), trimCreamMat);
      wingCap.position.set(sx * 0.92, 2.6, 0);
      wing.add(wingCap);

      // Decorative breeze-block grille panel near outer end of wing wall
      const breezeBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.28), trimCreamMat);
      breezeBox.position.set(sx * 1.28, 2.12, 0);
      wing.add(breezeBox);

      // Brown concrete end pier + stepped cap
      const endPier = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.85, 0.4), pierBrownMat);
      endPier.position.set(sx * 1.92, 1.425, 0);
      endPier.castShadow = true;
      wing.add(endPier);

      const pierCap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.5), pierBrownMat);
      pierCap.position.set(sx * 1.92, 2.92, 0);
      wing.add(pierCap);

      group.add(wing);
    }

    // Trimmed rectangular boxwood hedges flanking the front & small rounded shrubs by the base
    const hedgeMat = new THREE.MeshStandardMaterial({ color: '#3f8a36', roughness: 0.88, flatShading: true });
    for (const sx of [-1, 1]) {
      const frontHedge = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.62, 0.85), hedgeMat);
      frontHedge.position.set(sx * 2.55, 0.31, 1.65);
      frontHedge.castShadow = true;
      frontHedge.receiveShadow = true;
      group.add(frontHedge);

      const sideBush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), hedgeMat);
      sideBush.position.set(sx * 1.65, 0.72, -0.75);
      sideBush.castShadow = true;
      group.add(sideBush);
    }

    totalHeight = 8.6;
  } else if (loc.archetype === 'sala') {
    // 24. Thai Relaxation Pavilion
    const slab = new THREE.Mesh(new THREE.BoxGeometry(loc.w, 0.4, loc.d), plinthMat);
    slab.position.y = 0.2;
    slab.receiveShadow = true;
    group.add(slab);

    const colMat = new THREE.MeshStandardMaterial({ color: '#8b5a2b', roughness: 0.7 });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.5, 8), colMat);
        col.position.set(sx * (loc.w * 0.38), 1.65, sz * (loc.d * 0.38));
        col.castShadow = true;
        group.add(col);
      }
    }

    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w * 0.62, 0.45, loc.d * 0.36),
      new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.75 })
    );
    bench.position.y = 0.62;
    group.add(bench);

    const roof = createHippedRoof(loc.w * 0.96, loc.d * 0.96, 1.4, loc.roofColor, ctx.textures.roofTileTex);
    roof.position.y = 2.85;
    group.add(roof);
    totalHeight = 4.6;
  } else if (loc.archetype === 'guardhouse') {
    // 19. ป้อมยาม: White security booth with wrap-around white-framed sliding glass windows,
    // blue horizontal siding skirt, white fascia, red eave accent & royal-blue hipped roof (right of PR)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.16, 0.24, loc.d + 0.16), plinthMat);
    plinth.position.y = 0.12;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const bodyW = loc.w * 0.88;
    const bodyD = loc.d * 0.88;
    const body = new THREE.Mesh(new THREE.BoxGeometry(bodyW, 2.2, bodyD), wallMat);
    body.position.y = 1.34;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Lower blue siding skirt matching street-view & photo
    const blueSkirt = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW + 0.04, 0.72, bodyD + 0.04),
      new THREE.MeshStandardMaterial({ map: ctx.textures.blueSidingTex, roughness: 0.65 })
    );
    blueSkirt.position.y = 0.6;
    group.add(blueSkirt);

    // Wrap-around dark glass window band + crisp white aluminum frame mullions
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.06, 1.02, bodyD + 0.06), winMat);
    winBand.position.y = 1.66;
    group.add(winBand);

    const mullionWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
    for (const yBar of [1.14, 2.18]) {
      const hFrame = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.1, 0.07, bodyD + 0.1), mullionWhiteMat);
      hFrame.position.y = yBar;
      group.add(hFrame);
    }
    for (const sx of [-1, 1]) {
      for (const mz of [-bodyD * 0.28, 0, bodyD * 0.28]) {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.06, 0.06), mullionWhiteMat);
        vBar.position.set(sx * (bodyW / 2 + 0.03), 1.66, mz);
        group.add(vBar);
      }
    }
    for (const sz of [-1, 1]) {
      for (const mx of [-bodyW * 0.26, 0, bodyW * 0.26]) {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.06, 0.06), mullionWhiteMat);
        vBar.position.set(mx, 1.66, sz * (bodyD / 2 + 0.03));
        group.add(vBar);
      }
    }

    // Small red window visor awning facing West (-X) exit lane
    const awningMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.5 });
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, bodyD * 0.78), awningMat);
    visor.position.set(-bodyW / 2 - 0.16, 2.24, 0);
    visor.rotation.z = 0.22;
    group.add(visor);

    // Thin red accent band + crisp white fascia + royal-blue corrugated hipped roof
    const redTrim = new THREE.Mesh(new THREE.BoxGeometry(loc.w * 1.02, 0.1, loc.d * 1.02), awningMat);
    redTrim.position.y = 2.48;
    group.add(redTrim);

    const whiteFascia = new THREE.Mesh(new THREE.BoxGeometry(loc.w * 1.08, 0.12, loc.d * 1.08), mullionWhiteMat);
    whiteFascia.position.y = 2.58;
    group.add(whiteFascia);

    const roof = createHippedRoof(loc.w * 1.02, loc.d * 1.02, 0.88, '#2563eb', ctx.textures.roofTileTex);
    roof.position.y = 2.62;
    group.add(roof);

    totalHeight = 3.7;
  } else if (loc.id === 30) {
    // 30. อาคารประชาสัมพันธ์: Single-story exit-side Public Relations office matching reference photo
    // Elevated tiled porch slab, wide maroon-brown hipped roof, steel veranda columns,
    // set-back cream-white aluminum & glass cabin, "งานประชาสัมพันธ์" sign, bench, red table & extinguisher
    const porchH = 0.24;
    const roofBaseY = porchH + 2.45;

    // Concrete curb border + pale rose-beige tiled porch deck
    const curbBorder = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w + 0.36, porchH - 0.02, loc.d + 0.36),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.82 })
    );
    curbBorder.position.y = (porchH - 0.02) / 2;
    curbBorder.receiveShadow = true;
    group.add(curbBorder);

    const tileDeck = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w + 0.22, 0.04, loc.d + 0.22),
      new THREE.MeshStandardMaterial({ color: '#e5d4cf', roughness: 0.58 })
    );
    tileDeck.position.y = porchH - 0.01;
    tileDeck.receiveShadow = true;
    group.add(tileDeck);

    // Set-back enclosed glass-and-aluminum office cabin shifted East (+X) to create a wide West (-X) front veranda
    const cabW = 2.55;
    const cabD = loc.d - 0.7;
    const cabX = 0.52;
    const cabH = 2.42;

    const cabDadoMat = new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.72 });
    const cabDado = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.88, cabD), cabDadoMat);
    cabDado.position.set(cabX, porchH + 0.44, 0);
    cabDado.castShadow = true;
    cabDado.receiveShadow = true;
    group.add(cabDado);

    // Clear-tinted glass enclosure + upper cream awning band
    const glassWall = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.04, 1.1, cabD - 0.04), winMat);
    glassWall.position.set(cabX, porchH + 1.43, 0);
    group.add(glassWall);

    const upperPanelMat = new THREE.MeshStandardMaterial({ color: '#dfd6c5', roughness: 0.68 });
    const upperBand = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.44, cabD), upperPanelMat);
    upperBand.position.set(cabX, porchH + 2.2, 0);
    group.add(upperBand);

    // White aluminum frame mullions on front (-X) & side walls of office cabin
    const alumMat = new THREE.MeshStandardMaterial({ color: '#edeae2', roughness: 0.42 });
    for (const yBar of [porchH + 0.88, porchH + 1.98]) {
      const hFrame = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.06, 0.07, cabD + 0.06), alumMat);
      hFrame.position.set(cabX, yBar, 0);
      group.add(hFrame);
    }
    for (let i = 0; i <= 5; i++) {
      const mz = ((i / 5) - 0.5) * cabD;
      const vFront = new THREE.Mesh(new THREE.BoxGeometry(0.07, cabH, 0.07), alumMat);
      vFront.position.set(cabX - cabW / 2, porchH + cabH / 2, mz);
      group.add(vFront);
    }
    for (const sz of [-1, 1]) {
      for (const mx of [cabX - cabW / 2, cabX, cabX + cabW / 2]) {
        const vSide = new THREE.Mesh(new THREE.BoxGeometry(0.07, cabH, 0.07), alumMat);
        vSide.position.set(mx, porchH + cabH / 2, sz * (cabD / 2));
        group.add(vSide);
      }
    }

    // Dark-grey square steel veranda columns along the front (-X) porch edge & rear corners
    const steelPostMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.45,
      metalness: 0.55,
    });
    for (const pz of [-loc.d / 2 + 0.18, 0.15, loc.d / 2 - 0.18]) {
      const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.45, 0.14), steelPostMat);
      frontPost.position.set(-loc.w / 2 + 0.12, porchH + 1.225, pz);
      frontPost.castShadow = true;
      group.add(frontPost);
    }
    for (const pz of [-loc.d / 2 + 0.18, loc.d / 2 - 0.18]) {
      const backPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.45, 0.14), steelPostMat);
      backPost.position.set(loc.w / 2 - 0.12, porchH + 1.225, pz);
      backPost.castShadow = true;
      group.add(backPost);
    }

    // Dark maroon fascia beam & wide overhanging dark brown-maroon hipped tile roof
    const fasciaMat = new THREE.MeshStandardMaterial({ color: '#4a1f24', roughness: 0.65 });
    const fasciaBeam = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.35, 0.24, loc.d + 0.35), fasciaMat);
    fasciaBeam.position.y = roofBaseY + 0.08;
    fasciaBeam.castShadow = true;
    group.add(fasciaBeam);

    const roof = createHippedRoof(loc.w + 0.25, loc.d + 0.25, 1.48, loc.roofColor, ctx.textures.roofTileTex);
    roof.position.y = roofBaseY + 0.05;
    group.add(roof);

    // "งานประชาสัมพันธ์" dark bronze nameplate mounted under front-left fascia facing West (-X)
    const signBacking = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.42, 1.65),
      new THREE.MeshStandardMaterial({ color: '#292320', roughness: 0.45 })
    );
    signBacking.position.set(-loc.w / 2 + 0.22, roofBaseY - 0.24, -0.95);
    group.add(signBacking);

    const prSignMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.prSignTex,
      emissiveMap: ctx.textures.prSignTex,
      emissive: new THREE.Color('#fde68a'),
      emissiveIntensity: 0.1,
      roughness: 0.35,
    });
    ctx.shrineGlowMaterials.push(prSignMat);
    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.62, 0.4),
      prSignMat
    );
    signFace.rotation.y = -Math.PI / 2;
    signFace.position.set(-loc.w / 2 + 0.18, roofBaseY - 0.24, -0.95);
    group.add(signFace);

    // Veranda details from photo: left bench, right red reception table, and red fire extinguisher on right post
    const benchWoodMat = new THREE.MeshStandardMaterial({ color: '#d6d3cb', roughness: 0.7 });
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 1.65), benchWoodMat);
    bench.position.set(cabX - cabW / 2 - 0.34, porchH + 0.44, -1.15);
    group.add(bench);

    const redClothMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.72 });
    const redTable = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.7, 1.1), redClothMat);
    redTable.position.set(cabX - cabW / 2 - 0.42, porchH + 0.35, 1.15);
    redTable.castShadow = true;
    group.add(redTable);

    const extMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.44, 8),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.3 })
    );
    extMesh.position.set(-loc.w / 2 + 0.12, porchH + 1.18, loc.d / 2 - 0.32);
    group.add(extMesh);

    // Veranda ceiling light panel (glows softly at night)
    const porchLight = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.65), winMat);
    porchLight.position.set(-loc.w / 2 + 0.65, roofBaseY - 0.02, 0.6);
    group.add(porchLight);

    totalHeight = roofBaseY + 1.75;
  } else if (loc.archetype === 'parking') {
    // 26. L-Shaped Covered Parking Shed with cute vehicles
    const metalMat = new THREE.MeshStandardMaterial({
      color: loc.roofColor,
      roughness: 0.38,
      metalness: 0.55,
    });
    const postMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.5, metalness: 0.6 });

    // Bottom horizontal wing
    const roof1 = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.25, 5.2), metalMat);
    roof1.position.set(0, 2.7, 2.2);
    roof1.rotation.x = 0.08;
    roof1.castShadow = true;
    roof1.receiveShadow = true;
    group.add(roof1);

    // Left vertical wing
    const roof2 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.25, 12.5), metalMat);
    roof2.position.set(-6.4, 2.7, -1.6);
    roof2.rotation.z = -0.08;
    roof2.castShadow = true;
    roof2.receiveShadow = true;
    group.add(roof2);

    // Support columns
    for (let x = -7.5; x <= 7.5; x += 5) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.7, 6), postMat);
      p.position.set(x, 1.35, 3.8);
      p.castShadow = true;
      group.add(p);
    }
    for (let z = -6.5; z <= 2; z += 4.2) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.7, 6), postMat);
      p.position.set(-8.0, 1.35, z);
      p.castShadow = true;
      group.add(p);
    }

    // Parked low-poly cars
    const carColors = ['#3b82f6', '#ef4444', '#f59e0b', '#10b981'];
    for (let i = 0; i < 4; i++) {
      const car = new THREE.Group();
      const cBody = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.75, 1.25),
        new THREE.MeshStandardMaterial({ color: carColors[i], roughness: 0.35 })
      );
      cBody.position.y = 0.5;
      car.add(cBody);
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.55, 1.1),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.25 })
      );
      cabin.position.set(-0.1, 1.05, 0);
      car.add(cabin);
      car.position.set(-4.5 + i * 3.2, 0, 2.2);
      car.rotation.y = Math.PI / 2;
      group.add(car);
    }

    totalHeight = 3.6;
  } else if (loc.id === 1) {
    // 1. อาคารอำนวยการ: 2-story white concrete colonnade with exposed roof cantilever beams,
    // open double-rail 2nd-floor balustrade, orange slatted board, centered clock & gold-on-white sign,
    // blue admissions banner, grand 4-step front stairs & sculpted topiary lawn beds
    const floorH = 3.15;
    const plinthH = 0.45;
    const bodyH = 2 * floorH;
    const coreD = loc.d - 2.6;
    const coreZ = -1.25;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, plinthH, loc.d + 0.8), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Recessed main building core shifted toward -Z so front (+Z) has an open corridor veranda
    const core = new THREE.Mesh(new THREE.BoxGeometry(loc.w - 0.2, bodyH, coreD), wallMat);
    core.position.set(0, plinthH + bodyH / 2, coreZ);
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);

    // Dark recessed center foyer alcove & crimson entrance curtain accent on ground floor
    const foyerDark = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 2.55, 0.16),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9 })
    );
    foyerDark.position.set(0, plinthH + 1.28, coreZ + coreD / 2 + 0.02);
    group.add(foyerDark);

    const redCurtain = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 2.25, 0.12),
      new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.78 })
    );
    redCurtain.position.set(-1.1, plinthH + 1.13, coreZ + coreD / 2 + 0.08);
    group.add(redCurtain);

    // Glowing windows on front recessed corridor wall & back wall
    for (let f = 0; f < 2; f++) {
      const wy = plinthH + f * floorH + floorH * 0.56;
      for (let i = 0; i < 7; i++) {
        const wx = ((i + 0.5) / 7 - 0.5) * (loc.w - 2.4);
        if (!(f === 0 && Math.abs(wx) < 2.3)) {
          const frontPane = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 0.1), winMat);
          frontPane.position.set(wx, wy, coreZ + coreD / 2 + 0.04);
          group.add(frontPane);
        }

        const backPane = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 0.1), winMat);
        backPane.position.set(wx, wy, coreZ - coreD / 2 - 0.04);
        group.add(backPane);
      }
    }

    // 2nd-floor projecting veranda deck + crisp continuous white fascia band
    const deck = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.4, 0.42, 2.75), wallMat);
    deck.position.set(0, plinthH + floorH, loc.d / 2 - 1.25);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    // Open double-rail 2nd-floor concrete balcony balustrade (matching photo)
    const lowRail = new THREE.Mesh(new THREE.BoxGeometry(loc.w, 0.14, 0.14), wallMat);
    lowRail.position.set(0, plinthH + floorH + 0.48, loc.d / 2 - 0.04);
    lowRail.castShadow = true;
    group.add(lowRail);

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(loc.w, 0.15, 0.16), wallMat);
    topRail.position.set(0, plinthH + floorH + 0.88, loc.d / 2 - 0.04);
    topRail.castShadow = true;
    group.add(topRail);

    // Slender vertical concrete balustrade posts along open bays
    for (let i = 0; i < 6; i++) {
      const bayLeft = ((i + 0.5) / 7 - 0.5) * (loc.w - 1.4);
      const bayRight = ((i + 1.5) / 7 - 0.5) * (loc.w - 1.4);
      for (const frac of [0.33, 0.67]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.72, 0.11), wallMat);
        post.position.set(bayLeft + (bayRight - bayLeft) * frac, plinthH + floorH + 0.56, loc.d / 2 - 0.04);
        group.add(post);
      }
    }

    // Deep overhanging roof fascia slab + 7 exposed white concrete cantilever beams underneath
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.6, 0.24, 3.15), wallMat);
    roofSlab.position.set(0, plinthH + bodyH - 0.12, loc.d / 2 - 1.05);
    roofSlab.castShadow = true;
    group.add(roofSlab);

    for (let i = 0; i < 7; i++) {
      const cx = ((i + 0.5) / 7 - 0.5) * (loc.w - 1.4);
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, bodyH, 0.4), wallMat);
      col.position.set(cx, plinthH + bodyH / 2, loc.d / 2 - 0.04);
      col.castShadow = true;
      group.add(col);

      const cantileverBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 3.1), wallMat);
      cantileverBeam.position.set(cx, plinthH + bodyH - 0.36, loc.d / 2 - 1.05);
      cantileverBeam.castShadow = true;
      group.add(cantileverBeam);
    }

    // Vibrant Orange Slatted Board on left 2nd-floor bays (spanning first 2 bays)
    const orangeMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.adminOrangeSignTex,
      roughness: 0.42,
    });
    const orangeBoard = new THREE.Mesh(new THREE.BoxGeometry(5.65, 2.05, 0.12), [
      wallMat,
      wallMat,
      wallMat,
      wallMat,
      orangeMat,
      wallMat,
    ]);
    orangeBoard.position.set(-5.88, plinthH + floorH + 1.24, loc.d / 2 + 0.12);
    orangeBoard.castShadow = true;
    group.add(orangeBoard);

    // Subtle dark directory plaque beside the orange board (matching photo)
    const darkPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.82, 0.08),
      new THREE.MeshStandardMaterial({ color: '#3b1d1a', roughness: 0.6 })
    );
    darkPlaque.position.set(-1.95, plinthH + floorH + 1.65, coreZ + coreD / 2 + 0.18);
    group.add(darkPlaque);

    // Centered Square White Wall Clock on 2nd-floor balustrade
    const clockFaceMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.clockFaceTex,
      emissiveMap: ctx.textures.clockFaceTex,
      emissive: new THREE.Color('#fffbeb'),
      emissiveIntensity: 0.15,
      roughness: 0.35,
    });
    ctx.shrineGlowMaterials.push(clockFaceMat);
    const clockBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 1.62, 0.24),
      [
        wallMat,
        wallMat,
        wallMat,
        wallMat,
        clockFaceMat,
        wallMat,
      ]
    );
    clockBox.position.set(0, plinthH + floorH + 1.32, loc.d / 2 + 0.16);
    clockBox.castShadow = true;
    group.add(clockBox);

    // Centered Gold-on-White "อาคารอำนวยการ" Signboard on 1st-floor fascia beam
    const adminSignMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.adminSignTex,
      emissiveMap: ctx.textures.adminSignTex,
      emissive: new THREE.Color('#fde68a'),
      emissiveIntensity: 0.08,
      roughness: 0.35,
    });
    ctx.shrineGlowMaterials.push(adminSignMat);
    const adminSign = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.52, 0.08), [
      wallMat,
      wallMat,
      wallMat,
      wallMat,
      adminSignMat,
      wallMat,
    ]);
    adminSign.position.set(0, plinthH + floorH, loc.d / 2 + 0.15);
    group.add(adminSign);

    // Blue Admissions Sign ("สมัครเรียนได้ที่นี่") right of center on fascia beam
    const applyMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.adminApplySignTex,
      emissiveMap: ctx.textures.adminApplySignTex,
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.08,
      roughness: 0.35,
    });
    ctx.shrineGlowMaterials.push(applyMat);
    const applySign = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.5, 0.08), [
      wallMat,
      wallMat,
      wallMat,
      wallMat,
      applyMat,
      wallMat,
    ]);
    applySign.position.set(3.75, plinthH + floorH, loc.d / 2 + 0.15);
    group.add(applySign);

    // Two blue vertical info boards inside the 1st-floor portico flanking the entrance stairs
    const infoBoardMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.45 });
    const infoHeaderMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
    for (const bx of [-2.35, 2.35]) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.3, 0.07), infoBoardMat);
      board.position.set(bx, plinthH + 0.9, loc.d / 2 - 0.38);
      board.castShadow = true;
      group.add(board);

      const header = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.08), infoHeaderMat);
      header.position.set(bx, plinthH + 1.4, loc.d / 2 - 0.38);
      group.add(header);
    }

    // Center 4-step white concrete entrance staircase + flanking wing walls
    const stepCount = 4;
    for (let s = 0; s < stepCount; s++) {
      const sh = plinthH * ((stepCount - s) / stepCount);
      const step = new THREE.Mesh(new THREE.BoxGeometry(5.3, sh, 0.42), wallMat);
      step.position.set(0, sh / 2, loc.d / 2 + 0.22 + s * 0.38);
      step.castShadow = true;
      step.receiveShadow = true;
      group.add(step);
    }
    for (const wx of [-2.82, 2.82]) {
      const wingWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.78, 1.78), wallMat);
      wingWall.position.set(wx, 0.39, loc.d / 2 + 0.85);
      wingWall.castShadow = true;
      wingWall.receiveShadow = true;
      group.add(wingWall);
    }

    // Raised green lawn planters + alternating black-and-white curbs + low hedges + sculpted topiary trees
    const grassMat = new THREE.MeshStandardMaterial({ color: '#4d9a36', roughness: 0.88, flatShading: true });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: '#2f7a32', roughness: 0.88, flatShading: true });
    const topiaryMat = new THREE.MeshStandardMaterial({ color: '#55a630', roughness: 0.82, flatShading: true });
    const trunkPaleMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.75 });
    const blkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });
    const whtMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 });

    for (const side of [-1, 1]) {
      const bedCenterX = side * 7.05;
      const bedW = 7.7;
      const lawnBed = new THREE.Mesh(new THREE.BoxGeometry(bedW, 0.22, 1.5), grassMat);
      lawnBed.position.set(bedCenterX, 0.11, loc.d / 2 + 0.75);
      lawnBed.receiveShadow = true;
      group.add(lawnBed);

      const hedge = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.5, 0.45, 0.48), hedgeMat);
      hedge.position.set(bedCenterX, 0.44, loc.d / 2 + 0.28);
      hedge.castShadow = true;
      group.add(hedge);

      const curbSegs = 8;
      for (let c = 0; c < curbSegs; c++) {
        const cx = bedCenterX - bedW / 2 + ((c + 0.5) / curbSegs) * bedW;
        const curb = new THREE.Mesh(
          new THREE.BoxGeometry(bedW / curbSegs, 0.22, 0.22),
          c % 2 === 0 ? blkMat : whtMat
        );
        curb.position.set(cx, 0.11, loc.d / 2 + 1.56);
        group.add(curb);
      }
    }

    const topiarySpecs: Array<{ x: number; tiers: number; scale: number }> = [
      { x: -9.8, tiers: 2, scale: 0.88 },
      { x: -7.9, tiers: 2, scale: 1.0 },
      { x: -6.0, tiers: 2, scale: 0.92 },
      { x: -4.2, tiers: 3, scale: 1.05 },
      { x: 4.9, tiers: 2, scale: 1.08 },
      { x: 8.6, tiers: 3, scale: 1.02 },
    ];
    for (const spec of topiarySpecs) {
      const trunkH = 1.15 * spec.scale;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, trunkH, 7), trunkPaleMat);
      trunk.position.set(spec.x, 0.22 + trunkH / 2, loc.d / 2 + 0.72);
      trunk.castShadow = true;
      group.add(trunk);

      const lowBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46 * spec.scale, 1), topiaryMat);
      lowBall.position.set(spec.x, 0.22 + 0.92 * spec.scale, loc.d / 2 + 0.72);
      lowBall.castShadow = true;
      group.add(lowBall);

      const topBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56 * spec.scale, 1), topiaryMat);
      topBall.position.set(spec.x, 0.22 + 1.48 * spec.scale, loc.d / 2 + 0.72);
      topBall.castShadow = true;
      group.add(topBall);

      if (spec.tiers === 3) {
        const sideBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38 * spec.scale, 1), topiaryMat);
        sideBall.position.set(spec.x + 0.42 * spec.scale, 0.22 + 0.98 * spec.scale, loc.d / 2 + 0.85);
        sideBall.castShadow = true;
        group.add(sideBall);
      }
    }

    // Dusty-rose / pinkish-terracotta hipped roof sitting flush on the upper slab
    const roofH = 2.6;
    const roof = createHippedRoof(loc.w + 0.6, loc.d + 0.6, roofH, loc.roofColor, ctx.textures.roofTileTex);
    roof.position.y = plinthH + bodyH;
    group.add(roof);

    totalHeight = plinthH + bodyH + roofH + 0.5;
  } else if (loc.id === 25) {
    // 25. อาคารสันตุสสโก: Grand curved barrel-arch roof hall with exposed steel trusses & "อาคารสันตุสสโก" fascia sign
    const plinthH = 0.45;
    const colH = 5.4;
    const archRise = 3.2;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, plinthH, loc.d + 0.6), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Side low masonry walls + columns (open-air hall look)
    const sideWallMat = new THREE.MeshStandardMaterial({ color: loc.wallColor, roughness: 0.82 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4, metalness: 0.65 });

    for (const sx of [-1, 1]) {
      const lowWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.1, loc.d - 0.6), sideWallMat);
      lowWall.position.set(sx * (loc.w / 2 - 0.25), plinthH + 1.05, 0);
      lowWall.castShadow = true;
      lowWall.receiveShadow = true;
      group.add(lowWall);

      for (let i = 0; i < 6; i++) {
        const cz = ((i / 5) - 0.5) * (loc.d - 1.2);
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, colH, 0.55), sideWallMat);
        col.position.set(sx * (loc.w / 2 - 0.28), plinthH + colH / 2, cz);
        col.castShadow = true;
        group.add(col);
      }
    }

    // Curved Barrel-Arch Roof Shell via ExtrudeGeometry along Z
    const halfW = loc.w / 2 + 0.7;
    const archShape = new THREE.Shape();
    archShape.moveTo(-halfW, 0);
    archShape.quadraticCurveTo(0, archRise * 2, halfW, 0);
    archShape.lineTo(halfW, -0.35);
    archShape.quadraticCurveTo(0, archRise * 2 - 0.35, -halfW, -0.35);
    archShape.closePath();

    const roofLen = loc.d + 1.2;
    const archRoofGeo = new THREE.ExtrudeGeometry(archShape, {
      depth: roofLen,
      bevelEnabled: false,
      curveSegments: 20,
    });
    archRoofGeo.translate(0, 0, -roofLen / 2);

    const archRoofMat = new THREE.MeshStandardMaterial({
      color: loc.roofColor,
      map: ctx.textures.roofTileTex,
      roughness: 0.55,
      metalness: 0.12,
    });
    const archRoof = new THREE.Mesh(archRoofGeo, archRoofMat);
    archRoof.position.y = plinthH + colH;
    archRoof.castShadow = true;
    archRoof.receiveShadow = true;
    group.add(archRoof);

    // Front & Back Curved Gable Tympanum Panels + "อาคารสันตุสสโก" Sign
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-loc.w / 2, 0.55);
    gableShape.lineTo(loc.w / 2, 0.55);
    gableShape.quadraticCurveTo(0, archRise * 1.9, -loc.w / 2, 0.55);
    gableShape.closePath();

    const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
      depth: 0.25,
      bevelEnabled: false,
      curveSegments: 18,
    });

    const santSignMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.santussakoSignTex,
      emissiveMap: ctx.textures.santussakoSignTex,
      emissive: new THREE.Color('#ffe4e6'),
      emissiveIntensity: 0.06,
      roughness: 0.45,
    });
    ctx.shrineGlowMaterials.push(santSignMat);

    // Front arch fascia + sign facing +Z (main gate)
    const frontGable = new THREE.Mesh(gableGeo, archRoofMat);
    frontGable.position.set(0, plinthH + colH - 0.1, loc.d / 2 - 0.15);
    frontGable.castShadow = true;
    group.add(frontGable);

    const signPlaque = new THREE.Mesh(new THREE.BoxGeometry(loc.w * 0.74, 1.55, 0.16), santSignMat);
    signPlaque.position.set(0, plinthH + colH + 1.45, loc.d / 2 + 0.18);
    group.add(signPlaque);

    // Exposed steel arch truss chords across the entrance opening
    for (const tz of [loc.d / 2 - 0.35, 0, -loc.d / 2 + 0.35]) {
      const tieBeam = new THREE.Mesh(new THREE.BoxGeometry(loc.w - 0.6, 0.22, 0.22), steelMat);
      tieBeam.position.set(0, plinthH + colH + 0.1, tz);
      group.add(tieBeam);
    }

    // Back wall closure + glowing hall lighting strips under roof
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(loc.w - 0.4, colH * 0.72, 0.35), sideWallMat);
    backWall.position.set(0, plinthH + colH * 0.36, -loc.d / 2 + 0.25);
    group.add(backWall);

    for (const lx of [-loc.w * 0.24, loc.w * 0.24]) {
      const ceilingLight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, loc.d * 0.72), winMat);
      ceilingLight.position.set(lx, plinthH + colH + 1.2, 0);
      group.add(ceilingLight);
    }

    // Connecting Roof Wing linking Building 25 (+X) across the central road to Building 13 (-X)
    const connDepth = 21.3; // World Z = 12.2 .. 33.5 (matches Building 13 body span while keeping 25's front facade proud)
    const connCenterZ = -1.15;
    const x1 = 6.3;
    const y1Top = 6.18;
    const y1Bot = 5.92;
    const x2 = 12.66; // Meets directly above Building 13 west awning eave (world X ≈ +1.16)
    const y2Top = 5.28;
    const y2Bot = 5.02;

    const connShape = new THREE.Shape();
    connShape.moveTo(x1, y1Bot);
    connShape.lineTo(x2, y2Bot);
    connShape.lineTo(x2, y2Top);
    connShape.lineTo(x1, y1Top);
    connShape.closePath();

    const connRoofGeo = new THREE.ExtrudeGeometry(connShape, {
      depth: connDepth,
      bevelEnabled: false,
    });
    connRoofGeo.translate(0, 0, connCenterZ - connDepth / 2);

    const connRoof = new THREE.Mesh(connRoofGeo, archRoofMat);
    connRoof.castShadow = true;
    connRoof.receiveShadow = true;
    group.add(connRoof);

    // Clean cream fascia trim along the North, South, and East edges of the connecting roof
    const connSlopeAngle = Math.atan2(y2Top - y1Top, x2 - x1);
    const connSpanLen = Math.hypot(x2 - x1, y2Top - y1Top);
    const connMidX = (x1 + x2) / 2;
    const connMidY = (y1Top + y2Top + y1Bot + y2Bot) / 4;

    for (const edgeZ of [connCenterZ - connDepth / 2 - 0.05, connCenterZ + connDepth / 2 + 0.05]) {
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(connSpanLen + 0.12, 0.28, 0.14), sideWallMat);
      fascia.position.set(connMidX, connMidY, edgeZ);
      fascia.rotation.z = connSlopeAngle;
      fascia.castShadow = true;
      group.add(fascia);
    }
    const eastFascia = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, connDepth + 0.22), sideWallMat);
    eastFascia.position.set(x2 + 0.04, (y2Top + y2Bot) / 2, connCenterZ);
    group.add(eastFascia);

    // Steel structural columns along the west road curb (world X = -2.1, clear of driving lane) & overhead cross-beams
    const colLineX = 9.4;
    const tCol = (colLineX - x1) / (x2 - x1);
    const colTopY = y1Bot + tCol * (y2Bot - y1Bot) - 0.12;
    const connColCount = 5;

    for (let i = 0; i < connColCount; i++) {
      const cz = connCenterZ - (connDepth - 2.0) / 2 + (i / (connColCount - 1)) * (connDepth - 2.0);

      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.42), plinthMat);
      pad.position.set(colLineX, 0.12, cz);
      pad.receiveShadow = true;
      group.add(pad);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, colTopY - 0.2, 8), steelMat);
      post.position.set(colLineX, 0.2 + (colTopY - 0.2) / 2, cz);
      post.castShadow = true;
      group.add(post);

      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(connSpanLen - 0.15, 0.18, 0.16), steelMat);
      crossBeam.position.set(connMidX, (y1Bot + y2Bot) / 2 - 0.1, cz);
      crossBeam.rotation.z = connSlopeAngle;
      crossBeam.castShadow = true;
      group.add(crossBeam);
    }

    for (const px of [colLineX, x2 - 0.15]) {
      const tp = (px - x1) / (x2 - x1);
      const py = y1Bot + tp * (y2Bot - y1Bot) - 0.12;
      const purlin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, connDepth - 0.8), steelMat);
      purlin.position.set(px, py, connCenterZ);
      group.add(purlin);
    }

    // Warm under-canopy ceiling lights for night illumination over the covered corridor & road
    for (const lx of [7.8, 10.95]) {
      const tl = (lx - x1) / (x2 - x1);
      const ly = y1Bot + tl * (y2Bot - y1Bot) - 0.08;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, connDepth * 0.82), winMat);
      strip.position.set(lx, ly, connCenterZ);
      strip.rotation.z = connSlopeAngle;
      group.add(strip);
    }

    totalHeight = plinthH + colH + archRise + 0.8;
  } else if (loc.id === 6) {
    // 6. อาคาร 6: 5-story modern cream-white building with deep horizontal floor slab ledges, dark glass ribbons, vertical blue stairwell curtain wall & flat parapet roof
    const floorH = 2.6;
    const plinthH = 0.45;
    const bodyH = 5 * floorH;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, plinthH, loc.d + 0.8), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Main cream building body
    const body = new THREE.Mesh(new THREE.BoxGeometry(loc.w, bodyH, loc.d), wallMat);
    body.position.y = plinthH + bodyH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Strong projecting horizontal floor slab ledges & continuous window ribbons on all 5 floors
    const bayCols = 9;
    const slabMat = new THREE.MeshStandardMaterial({ color: '#e6e2d8', roughness: 0.78 });
    const mullionMat = new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.72 });

    for (let f = 0; f < 5; f++) {
      const floorBaseY = plinthH + f * floorH;
      const winY = floorBaseY + floorH * 0.52;

      // Continuous dark-tinted glass ribbon on North (-Z) & South (+Z) facades
      for (const side of [-1, 1]) {
        const glassStrip = new THREE.Mesh(
          new THREE.BoxGeometry(loc.w - 3.6, floorH * 0.56, 0.14),
          winMat
        );
        glassStrip.position.set(0, winY, side * (loc.d / 2 + 0.04));
        group.add(glassStrip);

        // Projecting concrete corridor/sunshade ledge per floor
        const ledge = new THREE.Mesh(
          new THREE.BoxGeometry(loc.w - 2.6, 0.34, 0.65),
          slabMat
        );
        ledge.position.set(0, floorBaseY + 0.17, side * (loc.d / 2 + 0.28));
        ledge.castShadow = true;
        group.add(ledge);
      }
    }

    // Rhythmic vertical structural columns dividing the window ribbons
    for (let c = 0; c <= bayCols; c++) {
      const cx = ((c / bayCols) - 0.5) * (loc.w - 3.6);
      for (const side of [-1, 1]) {
        const pilaster = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, bodyH + 0.2, 0.55),
          mullionMat
        );
        pilaster.position.set(cx, plinthH + bodyH / 2, side * (loc.d / 2 + 0.22));
        pilaster.castShadow = true;
        group.add(pilaster);
      }
    }

    // Vertical Blue-Tinted Glass Stairwell Curtain Wall Strips on outer end walls (seen on right edge in photo)
    const blueGlassMat = new THREE.MeshStandardMaterial({
      color: '#2563eb',
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.12,
      roughness: 0.18,
      metalness: 0.55,
    });
    ctx.windowMaterials.push(blueGlassMat);

    for (const sx of [-1, 1]) {
      const stairGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, bodyH - 0.8, 1.8),
        blueGlassMat
      );
      stairGlass.position.set(sx * (loc.w / 2 + 0.05), plinthH + bodyH / 2, -loc.d * 0.25);
      group.add(stairGlass);

      // Front/back stairwell accent strip near the corner
      const cornerStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, bodyH - 0.6, 0.16),
        blueGlassMat
      );
      cornerStrip.position.set(sx * (loc.w / 2 - 0.85), plinthH + bodyH / 2, -loc.d / 2 - 0.05);
      group.add(cornerStrip);
    }

    // Top Flat Roof Parapet Wall & Cornice
    const parapetH = 1.05;
    const parapetTop = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w + 0.7, parapetH, loc.d + 0.7),
      slabMat
    );
    parapetTop.position.y = plinthH + bodyH + parapetH / 2;
    parapetTop.castShadow = true;
    parapetTop.receiveShadow = true;
    group.add(parapetTop);

    const roofDeck = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w - 0.6, 0.25, loc.d - 0.6),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 })
    );
    roofDeck.position.y = plinthH + bodyH + parapetH - 0.12;
    roofDeck.receiveShadow = true;
    group.add(roofDeck);

    // Top parapet department sign facing North (ถ.โพนพิสัย)
    const d6Sign = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.9, 0.14),
      new THREE.MeshStandardMaterial({
        map: ctx.textures.dept6SignTex,
        roughness: 0.55,
      })
    );
    d6Sign.position.set(3.5, plinthH + bodyH + 0.55, -loc.d / 2 - 0.36);
    d6Sign.rotation.y = Math.PI;
    group.add(d6Sign);

    totalHeight = plinthH + bodyH + parapetH + 0.5;
  } else if (loc.id === 10) {
    // 10. แผนกวิชาช่างก่อสร้าง: 2-story workshop/academic building with slanted mono-pitch shed roof (high East +X, sloping down West -X), white soffit, red fascia trim, coral-orange center projecting glass bay, sandstone-brick columns, and diamond-grille ground windows
    const floorH = 3.2;
    const plinthH = 0.45;
    const bodyH = 2 * floorH;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, plinthH, loc.d + 0.8), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(loc.w, bodyH, loc.d), wallMat);
    body.position.y = plinthH + bodyH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Grey concrete horizontal slab & ring beam bands
    const beamMat = new THREE.MeshStandardMaterial({ color: '#8f96a0', roughness: 0.72 });
    const midBeam = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.52, 0.46, loc.d + 0.52), beamMat);
    midBeam.position.y = plinthH + floorH;
    midBeam.castShadow = true;
    group.add(midBeam);

    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.46, 0.42, loc.d + 0.46), beamMat);
    topBeam.position.y = plinthH + bodyH;
    topBeam.castShadow = true;
    group.add(topBeam);

    // 4 Sandstone / Stacked-Brick Clad Feature Columns on North (-Z) & South (+Z) facades
    const brickPillarMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.stonePillarTex,
      roughness: 0.85,
      metalness: 0.04,
    });
    const pillarXs = [-loc.w / 2 + 0.35, -2.45, 2.45, loc.w / 2 - 0.35];
    for (const side of [-1, 1]) {
      for (const px of pillarXs) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.76, bodyH + 0.1, 0.72), brickPillarMat);
        col.position.set(px, plinthH + bodyH / 2, side * (loc.d / 2 + 0.06));
        col.castShadow = true;
        col.receiveShadow = true;
        group.add(col);
      }
    }

    // Ground-floor diamond security grille windows (North & South wings + side walls)
    const grilleMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.grilleWindowTex,
      emissiveMap: ctx.textures.grilleWindowTex,
      emissive: new THREE.Color('#ffd275'),
      emissiveIntensity: 0.06,
      roughness: 0.32,
      metalness: 0.35,
    });
    ctx.windowMaterials.push(grilleMat);

    const wingWinXs = [-7.55, -4.55, 4.55, 7.55];
    for (const side of [-1, 1]) {
      for (const wx of wingWinXs) {
        const gWin = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.9, 0.14), grilleMat);
        gWin.position.set(wx, plinthH + 1.65, side * (loc.d / 2 + 0.04));
        group.add(gWin);
      }
    }

    // Center ground-floor recessed roll-up shutter door on North (-Z) & South (+Z)
    const shutterMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.rollShutterTex,
      roughness: 0.55,
      metalness: 0.38,
    });
    for (const side of [-1, 1]) {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.65, 0.16), shutterMat);
      shutter.position.set(0, plinthH + 1.325, side * (loc.d / 2 + 0.02));
      group.add(shutter);
    }

    // 2nd-floor teal-green tinted glass windows + white mullions on North & South wings
    const tealWinMat = new THREE.MeshStandardMaterial({
      color: '#387670',
      emissive: new THREE.Color('#ffd275'),
      emissiveIntensity: 0,
      roughness: 0.16,
      metalness: 0.45,
    });
    ctx.windowMaterials.push(tealWinMat);
    const frameWhiteMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 });

    for (const side of [-1, 1]) {
      for (const wx of wingWinXs) {
        const tWin = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.95, 0.14), tealWinMat);
        tWin.position.set(wx, plinthH + floorH + 1.68, side * (loc.d / 2 + 0.04));
        group.add(tWin);

        // Crisp white window mullions & transom bar
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.08, 0.18), frameWhiteMat);
        hBar.position.set(wx, plinthH + floorH + 1.92, side * (loc.d / 2 + 0.05));
        group.add(hBar);
        for (const mx of [-0.66, 0, 0.66]) {
          const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.96, 0.18), frameWhiteMat);
          vBar.position.set(wx + mx, plinthH + floorH + 1.68, side * (loc.d / 2 + 0.05));
          group.add(vBar);
        }
      }
    }

    // Side wall windows (East +X & West -X) for 360-degree visual detail
    for (const sideX of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const wz = ((i + 0.5) / 6 - 0.5) * (loc.d - 4.0);
        const sWin1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.75, 2.5), grilleMat);
        sWin1.position.set(sideX * (loc.w / 2 + 0.04), plinthH + 1.65, wz);
        group.add(sWin1);

        const sWin2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 2.5), tealWinMat);
        sWin2.position.set(sideX * (loc.w / 2 + 0.04), plinthH + floorH + 1.68, wz);
        group.add(sWin2);
      }
    }

    // Iconic Center Projecting Bay on North (-Z) Facade (Coral-orange framing + 3-sided teal glass bay)
    const coralMat = new THREE.MeshStandardMaterial({ color: '#e26d4d', roughness: 0.58 });
    const bayZ = -loc.d / 2 - 0.62;

    const coralTopBox = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.95, 1.45), coralMat);
    coralTopBox.position.set(0, plinthH + bodyH - 0.25, bayZ);
    coralTopBox.castShadow = true;
    group.add(coralTopBox);

    const coralBottomBox = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.36, 1.45), coralMat);
    coralBottomBox.position.set(0, plinthH + floorH + 0.18, bayZ);
    coralBottomBox.castShadow = true;
    group.add(coralBottomBox);

    const bayGlass = new THREE.Mesh(new THREE.BoxGeometry(4.15, 2.02, 1.24), tealWinMat);
    bayGlass.position.set(0, plinthH + floorH + 1.38, bayZ + 0.04);
    group.add(bayGlass);

    // White mullions wrapping the projecting 3-sided bay window
    const bayHBar = new THREE.Mesh(new THREE.BoxGeometry(4.24, 0.09, 1.32), frameWhiteMat);
    bayHBar.position.set(0, plinthH + floorH + 1.65, bayZ + 0.04);
    group.add(bayHBar);
    for (const bx of [-2.06, -0.7, 0.7, 2.06]) {
      const bayVBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.04, 1.32), frameWhiteMat);
      bayVBar.position.set(bx, plinthH + floorH + 1.38, bayZ + 0.04);
      group.add(bayVBar);
    }

    // Tapering Dark-Brown Clerestory Wall beneath the Slanted Roof (high East +X, low West -X)
    const lowWallH = 0.65;
    const highWallH = 3.45;
    const clereShape = new THREE.Shape();
    clereShape.moveTo(-loc.w / 2, 0);
    clereShape.lineTo(loc.w / 2, 0);
    clereShape.lineTo(loc.w / 2, highWallH);
    clereShape.lineTo(-loc.w / 2, lowWallH);
    clereShape.closePath();

    const clereGeo = new THREE.ExtrudeGeometry(clereShape, {
      depth: loc.d - 0.2,
      bevelEnabled: false,
    });
    clereGeo.translate(0, 0, -(loc.d - 0.2) / 2);
    const clereMat = new THREE.MeshStandardMaterial({ color: '#3f261e', roughness: 0.86 });
    const clereMesh = new THREE.Mesh(clereGeo, clereMat);
    clereMesh.position.y = plinthH + bodyH;
    clereMesh.castShadow = true;
    clereMesh.receiveShadow = true;
    group.add(clereMesh);

    // Iconic Slanted Mono-Pitch Shed Roof (White soffit + Red fascia edge + Metal-sheet deck)
    const rx1 = -loc.w / 2 - 1.45;
    const rx2 = loc.w / 2 + 1.45;
    const ry1 = 0.42;
    const ry2 = 3.72;

    const makeRoofLayer = (
      yOffBottom: number,
      yOffTop: number,
      extDepth: number,
      xInset: number,
      mat: THREE.Material
    ) => {
      const s = new THREE.Shape();
      s.moveTo(rx1 + xInset, ry1 + yOffBottom);
      s.lineTo(rx2 - xInset, ry2 + yOffBottom);
      s.lineTo(rx2 - xInset, ry2 + yOffTop);
      s.lineTo(rx1 + xInset, ry1 + yOffTop);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: extDepth, bevelEnabled: false });
      geo.translate(0, 0, -extDepth / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = plinthH + bodyH;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };

    const soffitMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.72 });
    const redFasciaMat = new THREE.MeshStandardMaterial({
      color: '#b93c36',
      roughness: 0.45,
      metalness: 0.22,
    });
    const metalDeckMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      map: ctx.textures.roofTileTex,
      roughness: 0.42,
      metalness: 0.48,
    });

    group.add(makeRoofLayer(0, 0.26, loc.d + 2.5, 0.08, soffitMat));
    group.add(makeRoofLayer(0.26, 0.54, loc.d + 2.72, 0, redFasciaMat));
    group.add(makeRoofLayer(0.54, 0.64, loc.d + 2.46, 0.12, metalDeckMat));

    // Side Covered Workshop Awning on East (+X) flank (compact width to fit close to East perimeter wall)
    const awningMat = new THREE.MeshStandardMaterial({
      color: '#8b342e',
      map: ctx.textures.roofTileTex,
      roughness: 0.55,
      metalness: 0.2,
    });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.16, 12.5), awningMat);
    awning.position.set(loc.w / 2 + 0.9, 3.25, -3.5);
    awning.rotation.z = -0.18;
    awning.castShadow = true;
    group.add(awning);

    const postMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.45, metalness: 0.6 });
    for (const az of [-8.8, -3.5, 1.8]) {
      const aPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.95, 6), postMat);
      aPost.position.set(loc.w / 2 + 1.75, 1.48, az);
      aPost.castShadow = true;
      group.add(aPost);
    }

    totalHeight = plinthH + bodyH + ry2 + 0.8;
  } else if (loc.id === 15) {
    // 15. อาคาร 4 ชั้น แผนกวิชาช่างยนต์: 4-story building with wrap-around horizontal louver sunshades, South-West recruitment banner, tall brick-red corrugated metal gable roof with vertical fascia skirt, and curved steel arch truss
    const floorH = 2.85;
    const plinthH = 0.45;
    const bodyH = 4 * floorH;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, plinthH, loc.d + 0.8), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(loc.w, bodyH, loc.d), wallMat);
    body.position.y = plinthH + bodyH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Structural concrete pilasters along East (+X) and West (-X) facades
    const pilasterMat = new THREE.MeshStandardMaterial({ color: '#e6e1d6', roughness: 0.78 });
    for (let i = 0; i <= 4; i++) {
      const pz = ((i / 4) - 0.5) * (loc.d - 1.2);
      for (const sx of [-1, 1]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.45, bodyH, 0.55), pilasterMat);
        pil.position.set(sx * (loc.w / 2 + 0.06), plinthH + bodyH / 2, pz);
        pil.castShadow = true;
        group.add(pil);
      }
    }

    // Multi-pane aluminum window ribbons across all 4 floors
    const mpWinMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.multiPaneWinTex,
      emissiveMap: ctx.textures.multiPaneWinTex,
      emissive: new THREE.Color('#ffca63'),
      emissiveIntensity: 0,
      roughness: 0.22,
      metalness: 0.4,
    });
    ctx.windowMaterials.push(mpWinMat);

    for (let f = 0; f < 4; f++) {
      const wy = plinthH + f * floorH + floorH * 0.56;
      // Long East (+X) & West (-X) window ribbons
      for (const sx of [-1, 1]) {
        const longWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.58, loc.d - 2.2), mpWinMat);
        longWin.position.set(sx * (loc.w / 2 + 0.04), wy, 0);
        group.add(longWin);
      }
      // East half of South (+Z) & North (-Z) end facades
      for (const sz of [-1, 1]) {
        const endWin = new THREE.Mesh(new THREE.BoxGeometry(loc.w * 0.44, 1.58, 0.14), mpWinMat);
        endWin.position.set(loc.w * 0.23, wy, sz * (loc.d / 2 + 0.04));
        group.add(endWin);
      }
    }

    // Projecting white concrete floor slabs & wrap-around metallic louver sunshade fins (Floors 1-3)
    const slabMat = new THREE.MeshStandardMaterial({ color: '#ebe6dc', roughness: 0.72 });
    const louverMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.louverSunshadeTex,
      roughness: 0.36,
      metalness: 0.58,
    });

    for (let f = 1; f <= 3; f++) {
      const sy = plinthH + f * floorH;
      // Concrete slab ledges wrapping East, West, and East half of South/North
      for (const sx of [-1, 1]) {
        const sideSlab = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, loc.d + 1.1), slabMat);
        sideSlab.position.set(sx * (loc.w / 2 + 0.22), sy - 0.12, 0);
        sideSlab.castShadow = true;
        group.add(sideSlab);

        const sideLouver = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, loc.d + 1.2), louverMat);
        sideLouver.position.set(sx * (loc.w / 2 + 0.62), sy + 0.12, 0);
        sideLouver.castShadow = true;
        group.add(sideLouver);
      }

      // Wrap-around louver return on East half of South (+Z) & North (-Z) corners
      for (const sz of [-1, 1]) {
        const endSlab = new THREE.Mesh(new THREE.BoxGeometry(loc.w * 0.52, 0.28, 0.75), slabMat);
        endSlab.position.set(loc.w * 0.24 + 0.3, sy - 0.12, sz * (loc.d / 2 + 0.22));
        group.add(endSlab);

        const endLouver = new THREE.Mesh(new THREE.BoxGeometry(loc.w * 0.52 + 0.12, 0.68, 0.16), louverMat);
        endLouver.position.set(loc.w * 0.24 + 0.32, sy + 0.12, sz * (loc.d / 2 + 0.62));
        endLouver.castShadow = true;
        group.add(endLouver);
      }
    }

    // Giant Vertical College Recruitment Banner on Solid South-West (+Z, -X) Wall
    const bannerMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.autoBannerTex,
      emissiveMap: ctx.textures.autoBannerTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.05,
      roughness: 0.48,
    });
    ctx.shrineGlowMaterials.push(bannerMat);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(loc.w * 0.38, bodyH * 0.76, 0.14), bannerMat);
    banner.position.set(-loc.w * 0.26, plinthH + bodyH * 0.52, loc.d / 2 + 0.08);
    group.add(banner);

    // Black Steel Rooftop Guardrail above the South-West Stairwell Ledge (matching photo)
    const steelDarkMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.42,
      metalness: 0.68,
    });
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(loc.w * 0.44, 0.08, 0.08), steelDarkMat);
    railTop.position.set(-loc.w * 0.25, plinthH + bodyH + 0.85, loc.d / 2 - 0.05);
    group.add(railTop);
    for (let r = 0; r < 6; r++) {
      const rx = -loc.w * 0.45 + (r / 5) * (loc.w * 0.4);
      const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.85, 0.07), steelDarkMat);
      rPost.position.set(rx, plinthH + bodyH + 0.425, loc.d / 2 - 0.05);
      group.add(rPost);
    }

    // White Roof Soffit Slab under the High Red Gable Roof (stops slightly behind SW guardrail)
    const mainRoofLen = loc.d + 0.7;
    const mainRoofZOffset = -0.55;
    const soffitMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.72 });
    const soffitOverhang = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w + 2.1, 0.26, mainRoofLen),
      soffitMat
    );
    soffitOverhang.position.set(0, plinthH + bodyH + 0.13, mainRoofZOffset);
    soffitOverhang.castShadow = true;
    group.add(soffitOverhang);

    // Tall Brick-Red Corrugated Metal Gable Roof with Vertical Fascia Skirt (ExtrudeGeometry along Z)
    const roofW = loc.w + 2.2;
    const hw = roofW / 2;
    const skirtH = 1.65;
    const ridgeH = 4.15;

    const gableRoofShape = new THREE.Shape();
    gableRoofShape.moveTo(-hw, 0);
    gableRoofShape.lineTo(hw, 0);
    gableRoofShape.lineTo(hw, skirtH);
    gableRoofShape.lineTo(0, ridgeH);
    gableRoofShape.lineTo(-hw, skirtH);
    gableRoofShape.closePath();

    const gableRoofGeo = new THREE.ExtrudeGeometry(gableRoofShape, {
      depth: mainRoofLen,
      bevelEnabled: false,
    });
    gableRoofGeo.translate(0, 0, -mainRoofLen / 2 + mainRoofZOffset);

    const redMetalRoofMat = new THREE.MeshStandardMaterial({
      color: '#a43d3b',
      map: ctx.textures.roofTileTex,
      roughness: 0.48,
      metalness: 0.28,
    });
    const gableRoofMesh = new THREE.Mesh(gableRoofGeo, redMetalRoofMat);
    gableRoofMesh.position.y = plinthH + bodyH + 0.26;
    gableRoofMesh.castShadow = true;
    gableRoofMesh.receiveShadow = true;
    group.add(gableRoofMesh);

    // Projecting South-East Gable Overhang Wing over the Louvered Corner (matching photo)
    const seOverhangShape = new THREE.Shape();
    seOverhangShape.moveTo(-0.8, 0);
    seOverhangShape.lineTo(hw, 0);
    seOverhangShape.lineTo(hw, skirtH);
    seOverhangShape.lineTo(0, ridgeH);
    seOverhangShape.lineTo(-0.8, ridgeH - 0.22);
    seOverhangShape.closePath();

    const seOverhangGeo = new THREE.ExtrudeGeometry(seOverhangShape, {
      depth: 1.45,
      bevelEnabled: false,
    });
    const seOverhangMesh = new THREE.Mesh(seOverhangGeo, redMetalRoofMat);
    seOverhangMesh.position.set(0, plinthH + bodyH + 0.26, loc.d / 2 - 0.2);
    seOverhangMesh.castShadow = true;
    group.add(seOverhangMesh);

    const seSoffit = new THREE.Mesh(
      new THREE.BoxGeometry(hw + 0.8, 0.26, 1.45),
      soffitMat
    );
    seSoffit.position.set((hw - 0.8) / 2, plinthH + bodyH + 0.13, loc.d / 2 + 0.52);
    group.add(seSoffit);

    // Curved Black Steel Arch Truss under the South-East Gable Overhang (visible in photo)
    const archTruss = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.09, 8, 18, Math.PI),
      steelDarkMat
    );
    archTruss.position.set(loc.w * 0.2, plinthH + bodyH - 0.12, loc.d / 2 + 0.95);
    group.add(archTruss);

    // Exterior Steel Utility Stair & Transformer Platform on East (+X) Wall (matching Street View)
    const transBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.25, 1.3),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.5, metalness: 0.55 })
    );
    transBox.position.set(loc.w / 2 + 0.85, plinthH + floorH * 0.78, loc.d * 0.15);
    transBox.castShadow = true;
    group.add(transBox);

    totalHeight = plinthH + bodyH + ridgeH + 0.6;
  } else if ([9, 11, 13].includes(loc.id)) {
    // 9, 11, 13. แผนกวิชาเทคนิคอุตสาหกรรม / เทคนิคการผลิต / ช่างกลโรงงาน: Wide industrial workshop hall with shallow gable roof, red fascia, North/South cream ventilation louvers, cantilevered West steel-truss awning & yellow-black hazard columns
    const plinthH = 0.4;
    const wallH = 4.95;
    const ridgeH = loc.id === 11 ? 2.45 : 2.05;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, plinthH, loc.d + 0.8), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Main workshop body (masonry lower wall + upper industrial clerestory)
    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(loc.w, 1.5, loc.d), wallMat);
    lowerWall.position.y = plinthH + 0.75;
    lowerWall.castShadow = true;
    lowerWall.receiveShadow = true;
    group.add(lowerWall);

    const upperWall = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w - 0.2, wallH - 1.5, loc.d - 0.2),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.72 })
    );
    upperWall.position.y = plinthH + 1.5 + (wallH - 1.5) / 2;
    upperWall.castShadow = true;
    group.add(upperWall);

    // Long West (-X) & East (+X) industrial mesh/clerestory window bays
    const indWinMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.grilleWindowTex,
      emissiveMap: ctx.textures.grilleWindowTex,
      emissive: new THREE.Color('#ffd275'),
      emissiveIntensity: 0.05,
      roughness: 0.38,
      metalness: 0.35,
    });
    ctx.windowMaterials.push(indWinMat);

    const winBayCount = loc.d > 28 ? 7 : 5;
    for (const sx of [-1, 1]) {
      for (let i = 0; i < winBayCount; i++) {
        const wz = ((i + 0.5) / winBayCount - 0.5) * (loc.d - 3.0);
        const wBay = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.75, 3.4), indWinMat);
        wBay.position.set(sx * (loc.w / 2 - 0.04), plinthH + 3.15, wz);
        group.add(wBay);
      }
    }

    // North (-Z) & South (+Z) Cream Horizontal Ventilation Louver Walls + Triangular Gable Peaks
    const louverWallMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.industrialLouverTex,
      roughness: 0.76,
      metalness: 0.06,
    });

    for (const sz of [-1, 1]) {
      const rectLouver = new THREE.Mesh(
        new THREE.BoxGeometry(loc.w - 0.3, 3.35, 0.24),
        louverWallMat
      );
      rectLouver.position.set(0, plinthH + 1.5 + 1.675, sz * (loc.d / 2 - 0.02));
      rectLouver.castShadow = true;
      group.add(rectLouver);

      // Triangular gable peak with exact planar UVs so horizontal louver slats stay level
      const triGeo = new THREE.BufferGeometry();
      const hw = loc.w / 2;
      const zPos = sz * (loc.d / 2);
      const verts =
        sz < 0
          ? new Float32Array([hw, 0, zPos, -hw, 0, zPos, 0, ridgeH, zPos])
          : new Float32Array([-hw, 0, zPos, hw, 0, zPos, 0, ridgeH, zPos]);
      const uvs = new Float32Array([0, 0, 1, 0, 0.5, 0.45]);
      triGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      triGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      triGeo.computeVertexNormals();
      const triMesh = new THREE.Mesh(triGeo, louverWallMat);
      triMesh.position.y = plinthH + wallH;
      group.add(triMesh);
    }

    // Cantilevered West (-X) Steel-Truss Side Awning & Hazard-Striped Columns
    const steelDarkMat = new THREE.MeshStandardMaterial({
      color: '#27272a',
      roughness: 0.45,
      metalness: 0.65,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.hazardStripeTex,
      roughness: 0.55,
    });
    const westColX = -loc.w / 2 - 1.85;
    const colCount = loc.d > 28 ? 7 : 5;
    for (let i = 0; i < colCount; i++) {
      const cz = ((i / (colCount - 1)) - 0.5) * (loc.d - 1.4);
      // Lower hazard-striped steel post
      const hPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.85, 0.24), hazardMat);
      hPost.position.set(westColX, plinthH + 0.925, cz);
      hPost.castShadow = true;
      group.add(hPost);

      // Upper steel post
      const uPost = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.7, 0.2), steelDarkMat);
      uPost.position.set(westColX, plinthH + 1.85 + 1.35, cz);
      group.add(uPost);

      // Steel roof truss strut reaching from wall to West awning edge
      const trussBeam = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.14), steelDarkMat);
      trussBeam.position.set(-loc.w / 2 - 0.95, plinthH + wallH - 0.42, cz);
      trussBeam.rotation.z = 0.26;
      group.add(trussBeam);
    }

    // Blue Signboard ("ศูนย์ทดสอบมาตรฐานฝีมือแรงงาน") at NW corner of Building 9
    if (loc.id === 9) {
      const wSignMat = new THREE.MeshStandardMaterial({
        map: ctx.textures.weldingSignTex,
        emissiveMap: ctx.textures.weldingSignTex,
        emissive: new THREE.Color('#93c5fd'),
        emissiveIntensity: 0.06,
        roughness: 0.4,
      });
      ctx.shrineGlowMaterials.push(wSignMat);
      const wSign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 3.6), wSignMat);
      wSign.position.set(westColX - 0.05, plinthH + 3.05, -loc.d / 2 + 2.4);
      group.add(wSign);
    }

    // Wide Shallow Gable Roof with Extended West Canopy & Red Fascia Trim (ExtrudeGeometry along Z)
    const westOverhang = 2.35;
    const eastOverhang = 0.85;
    const leftX = -loc.w / 2 - westOverhang;
    const rightX = loc.w / 2 + eastOverhang;
    const leftEaveY = -0.62;
    const rightEaveY = -0.22;

    const roofShellShape = new THREE.Shape();
    roofShellShape.moveTo(leftX, leftEaveY);
    roofShellShape.lineTo(0, ridgeH);
    roofShellShape.lineTo(rightX, rightEaveY);
    roofShellShape.lineTo(rightX, rightEaveY + 0.26);
    roofShellShape.lineTo(0, ridgeH + 0.26);
    roofShellShape.lineTo(leftX, leftEaveY + 0.26);
    roofShellShape.closePath();

    const roofDepth = loc.d + 2.2;
    const roofShellGeo = new THREE.ExtrudeGeometry(roofShellShape, {
      depth: roofDepth,
      bevelEnabled: false,
    });
    roofShellGeo.translate(0, 0, -roofDepth / 2);

    const metalRoofMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      map: ctx.textures.roofTileTex,
      roughness: 0.42,
      metalness: 0.45,
    });
    const roofMesh = new THREE.Mesh(roofShellGeo, metalRoofMat);
    roofMesh.position.y = plinthH + wallH;
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    group.add(roofMesh);

    // Red Fascia Trim along North (-Z) & South (+Z) gable eaves and East/West eave edges
    const redFasciaMat = new THREE.MeshStandardMaterial({ color: '#c83732', roughness: 0.48 });
    for (const sz of [-1, 1]) {
      const fShape = new THREE.Shape();
      fShape.moveTo(leftX - 0.05, leftEaveY - 0.08);
      fShape.lineTo(0, ridgeH - 0.08);
      fShape.lineTo(rightX + 0.05, rightEaveY - 0.08);
      fShape.lineTo(rightX + 0.05, rightEaveY + 0.28);
      fShape.lineTo(0, ridgeH + 0.28);
      fShape.lineTo(leftX - 0.05, leftEaveY + 0.28);
      fShape.closePath();
      const fGeo = new THREE.ExtrudeGeometry(fShape, { depth: 0.16, bevelEnabled: false });
      const fMesh = new THREE.Mesh(fGeo, redFasciaMat);
      fMesh.position.set(0, plinthH + wallH, sz * (roofDepth / 2) - (sz > 0 ? 0.14 : 0.02));
      group.add(fMesh);
    }
    const westFascia = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, roofDepth), redFasciaMat);
    westFascia.position.set(leftX, plinthH + wallH + leftEaveY + 0.1, 0);
    group.add(westFascia);

    if (loc.hasSolar) {
      addSolarPanels(group, loc.w, loc.d, plinthH + wallH, ridgeH, ctx.textures.solarTex);
    }

    totalHeight = plinthH + wallH + ridgeH + 0.8;
  } else if (loc.id === 8) {
    // 8. แผนกวิชาช่างไฟฟ้า (ส่วนเหนือ): 4-story white academic wing with solid North concrete panel wall, NW red-brick & blue-glass stairwell tower, East/West white sun-breaker balconies & terracotta roof
    const floorH = 2.75;
    const plinthH = 0.45;
    const bodyH = 4 * floorH;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, plinthH, loc.d + 0.8), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(loc.w - 0.8, bodyH, loc.d), wallMat);
    body.position.y = plinthH + bodyH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Multi-pane windows tucked behind the open corridors on East (+X) & West (-X)
    const mpWinMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.multiPaneWinTex,
      emissiveMap: ctx.textures.multiPaneWinTex,
      emissive: new THREE.Color('#ffca63'),
      emissiveIntensity: 0,
      roughness: 0.22,
      metalness: 0.4,
    });
    ctx.windowMaterials.push(mpWinMat);

    for (let f = 0; f < 4; f++) {
      const wy = plinthH + f * floorH + floorH * 0.56;
      for (const sx of [-1, 1]) {
        const winStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, loc.d - 2.2), mpWinMat);
        winStrip.position.set(sx * ((loc.w - 0.8) / 2 + 0.04), wy, 0);
        group.add(winStrip);
      }
    }

    // Solid North (-Z) Concrete End Wall Panels & 1st-Floor Cornice Ledge (seen in Photo 2)
    const trimWhiteMat = new THREE.MeshStandardMaterial({ color: '#ede9df', roughness: 0.78 });
    const northBaseCornice = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.2, 0.26, 0.45), trimWhiteMat);
    northBaseCornice.position.set(0, plinthH + floorH, -loc.d / 2 - 0.14);
    group.add(northBaseCornice);

    for (const px of [-loc.w / 2 + 0.55, -1.65, 1.65, loc.w / 2 - 0.55]) {
      const nPilaster = new THREE.Mesh(new THREE.BoxGeometry(0.42, bodyH, 0.35), trimWhiteMat);
      nPilaster.position.set(px, plinthH + bodyH / 2, -loc.d / 2 - 0.08);
      group.add(nPilaster);
    }

    // Projecting Horizontal Floor Slabs, Corridor Columns, White Sun-Breaker Panels & AC Condensers
    const acMat = new THREE.MeshStandardMaterial({ color: '#e5e0d3', roughness: 0.65 });
    for (let f = 1; f <= 4; f++) {
      const sy = plinthH + f * floorH;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 1.1, 0.24, loc.d + 0.4), trimWhiteMat);
      slab.position.set(0, sy - 0.1, 0);
      slab.castShadow = true;
      group.add(slab);

      // White vertical sun-breaker privacy panels & AC units along East (+X) corridor (Floors 1-3)
      if (f < 4) {
        for (let b = 0; b < 4; b++) {
          const bz = ((b + 0.5) / 4 - 0.5) * (loc.d - 2.4);
          const sunBreaker = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 2.3), wallMat);
          sunBreaker.position.set(loc.w / 2 + 0.45, sy + 0.52, bz + 0.55);
          sunBreaker.castShadow = true;
          group.add(sunBreaker);

          const acBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.65), acMat);
          acBox.position.set(loc.w / 2 + 0.3, sy + 0.32, bz - 1.0);
          group.add(acBox);
        }
      }
    }

    // Corridor outer vertical structural columns along East (+X) & West (-X)
    for (let c = 0; c <= 4; c++) {
      const cz = ((c / 4) - 0.5) * (loc.d - 0.8);
      for (const sx of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.36, bodyH, 0.38), trimWhiteMat);
        col.position.set(sx * (loc.w / 2 + 0.35), plinthH + bodyH / 2, cz);
        col.castShadow = true;
        group.add(col);
      }
    }

    // Tall Red-Brick & Dark-Blue Curtain-Glass Stairwell Tower on North-West (-X, -Z) Corner (matching right side of Photo 2)
    const redBrickMat = new THREE.MeshStandardMaterial({ color: '#8b372e', roughness: 0.85 });
    const blueStairMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.blueCurtainGlassTex,
      emissiveMap: ctx.textures.blueCurtainGlassTex,
      emissive: new THREE.Color('#60a5fa'),
      emissiveIntensity: 0.1,
      roughness: 0.18,
      metalness: 0.45,
    });
    ctx.windowMaterials.push(blueStairMat);

    const towerH = bodyH + 1.4;
    const brickPier = new THREE.Mesh(new THREE.BoxGeometry(2.1, towerH, 3.6), redBrickMat);
    brickPier.position.set(-loc.w / 2 - 0.85, plinthH + towerH / 2, -loc.d / 2 + 2.8);
    brickPier.castShadow = true;
    group.add(brickPier);

    const stairCurtain = new THREE.Mesh(new THREE.BoxGeometry(2.25, towerH - 0.6, 2.55), blueStairMat);
    stairCurtain.position.set(-loc.w / 2 - 0.88, plinthH + towerH / 2, -loc.d / 2 + 2.8);
    group.add(stairCurtain);

    // Terracotta-Red Roof sitting atop the 4th-floor roof slab
    const roof = createHippedRoof(loc.w + 0.9, loc.d + 0.2, 2.25, loc.roofColor, ctx.textures.roofTileTex);
    roof.position.y = plinthH + bodyH;
    group.add(roof);

    totalHeight = plinthH + bodyH + 2.75;
  } else if (loc.id === 4) {
    // 4. อาคาร 4 แผนกวิชาช่างไฟฟ้า: Continuous 4-story wing extending south from Building 8 with soft dusty-rose corridor parapets, cream columns & terracotta roof
    const floorH = 2.75;
    const plinthH = 0.45;
    const bodyH = 4 * floorH;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, plinthH, loc.d + 0.8), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(loc.w - 0.8, bodyH, loc.d), wallMat);
    body.position.y = plinthH + bodyH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const mpWinMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.multiPaneWinTex,
      emissiveMap: ctx.textures.multiPaneWinTex,
      emissive: new THREE.Color('#ffca63'),
      emissiveIntensity: 0,
      roughness: 0.22,
      metalness: 0.4,
    });
    ctx.windowMaterials.push(mpWinMat);

    for (let f = 0; f < 4; f++) {
      const wy = plinthH + f * floorH + floorH * 0.56;
      for (const sx of [-1, 1]) {
        const winStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, loc.d - 2.4), mpWinMat);
        winStrip.position.set(sx * ((loc.w - 0.8) / 2 + 0.04), wy, 0);
        group.add(winStrip);
      }
    }

    // Continuous Projecting Corridor Balconies with Soft Dusty-Rose Parapet Bands (seen extending South in Photo 2)
    const creamSlabMat = new THREE.MeshStandardMaterial({ color: '#ede9df', roughness: 0.78 });
    const dustyRoseMat = new THREE.MeshStandardMaterial({ color: '#d49b94', roughness: 0.76 });

    for (let f = 1; f <= 4; f++) {
      const sy = plinthH + f * floorH;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 1.1, 0.24, loc.d + 0.4), creamSlabMat);
      slab.position.set(0, sy - 0.1, 0);
      slab.castShadow = true;
      group.add(slab);

      if (f < 4) {
        for (const sx of [-1, 1]) {
          const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.88, loc.d - 0.8), dustyRoseMat);
          parapet.position.set(sx * (loc.w / 2 + 0.42), sy + 0.46, 0);
          parapet.castShadow = true;
          group.add(parapet);
        }
      }
    }

    // Rhythmic cream concrete corridor columns along East (+X) & West (-X)
    for (let c = 0; c <= 6; c++) {
      const cz = ((c / 6) - 0.5) * (loc.d - 1.0);
      for (const sx of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.36, bodyH, 0.38), creamSlabMat);
        col.position.set(sx * (loc.w / 2 + 0.35), plinthH + bodyH / 2, cz);
        col.castShadow = true;
        group.add(col);
      }
    }

    const roof = createHippedRoof(loc.w + 0.9, loc.d + 0.2, 2.25, loc.roofColor, ctx.textures.roofTileTex);
    roof.position.y = plinthH + bodyH;
    group.add(roof);

    totalHeight = plinthH + bodyH + 2.75;
  } else if (loc.id === 12) {
    // 12. อาคารพัสดุกลาง: 2-story dusty-pink concrete warehouse/office with continuous horizontal louver bands,
    // cantilevered white roof fascia & South recessed open corner balconies, tall curved white barrel-vault roof
    // with lightning masts, and West steel-truss loading shed canopy
    const plinthH = 0.45;
    const floorH = 3.25;
    const bodyH = 2 * floorH;
    const coreW = loc.w - 1.2;
    const coreD = loc.d - 4.2;
    const coreZ = -1.7;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.6, plinthH, loc.d + 0.6), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const pinkWallMat = new THREE.MeshStandardMaterial({ color: '#e29a9d', roughness: 0.86 });
    const whiteConcMat = new THREE.MeshStandardMaterial({ color: '#ebe9e3', roughness: 0.76 });
    const louverMat = new THREE.MeshStandardMaterial({
      color: '#d8cfc4',
      map: ctx.textures.louverSunshadeTex,
      roughness: 0.48,
      metalness: 0.35,
    });
    const steelDarkMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.6 });
    const railMetalMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.35, metalness: 0.75 });
    const winGlassMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.multiPaneWinTex,
      emissiveMap: ctx.textures.multiPaneWinTex,
      emissive: new THREE.Color('#ffca63'),
      emissiveIntensity: 0,
      roughness: 0.2,
      metalness: 0.4,
    });
    ctx.windowMaterials.push(winGlassMat);

    // Main 2-story dusty-pink building core (recessed from South +Z end to create open 2-story veranda)
    const core = new THREE.Mesh(new THREE.BoxGeometry(coreW, bodyH, coreD), pinkWallMat);
    core.position.set(0, plinthH + bodyH / 2, coreZ);
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);

    // Subtle horizontal white concrete floor band wrapping the core at 2nd floor
    const midBand = new THREE.Mesh(new THREE.BoxGeometry(coreW + 0.25, 0.28, coreD + 0.25), whiteConcMat);
    midBand.position.set(0, plinthH + floorH, coreZ);
    group.add(midBand);

    // Windows & rolling warehouse shutter on South (+Z) recessed core face + East (+X) face
    const southCoreFaceZ = coreZ + coreD / 2;
    const shutterMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.rollShutterTex,
      roughness: 0.55,
      metalness: 0.45,
    });
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.5, 0.14), shutterMat);
    shutter.position.set(-2.2, plinthH + 1.25, southCoreFaceZ + 0.04);
    group.add(shutter);

    for (const sx of [1.8, 4.4]) {
      const sWin1 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.45, 0.12), winGlassMat);
      sWin1.position.set(sx, plinthH + floorH * 0.56, southCoreFaceZ + 0.04);
      group.add(sWin1);
    }
    for (const sx of [-3.6, 0, 3.6]) {
      const sWin2 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.35, 0.12), winGlassMat);
      sWin2.position.set(sx, plinthH + floorH + floorH * 0.52, southCoreFaceZ + 0.04);
      group.add(sWin2);
    }
    for (let i = 0; i < 4; i++) {
      const wz = coreZ - coreD / 2 + ((i + 0.5) / 4) * (coreD - 1.6);
      for (const f of [0, 1]) {
        const eWin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 2.4), winGlassMat);
        eWin.position.set(coreW / 2 + 0.04, plinthH + f * floorH + floorH * 0.54, wz);
        group.add(eWin);
      }
    }

    // Top cantilevered white concrete roof fascia box wrapping full footprint
    const topFascia = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.4, 0.88, loc.d + 0.4), whiteConcMat);
    topFascia.position.set(0, plinthH + bodyH - 0.14, 0);
    topFascia.castShadow = true;
    topFascia.receiveShadow = true;
    group.add(topFascia);

    // Continuous horizontal slatted louver sunshade band directly under the white top fascia (matching photo)
    const upperLouverBand = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w + 0.12, 0.94, loc.d + 0.12),
      louverMat
    );
    upperLouverBand.position.set(0, plinthH + bodyH - 1.02, 0);
    upperLouverBand.castShadow = true;
    group.add(upperLouverBand);

    // Recessed South (+Z) 2nd-floor open balcony deck, solid white parapet, steel top rail & recessed columns
    const deckSouth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.3, 0.36, 4.3), whiteConcMat);
    deckSouth.position.set(0, plinthH + floorH, loc.d / 2 - 1.95);
    deckSouth.castShadow = true;
    deckSouth.receiveShadow = true;
    group.add(deckSouth);

    const southParapet = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.25, 0.86, 0.22), whiteConcMat);
    southParapet.position.set(0, plinthH + floorH + 0.55, loc.d / 2 + 0.06);
    southParapet.castShadow = true;
    group.add(southParapet);

    const southTopRail = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.25, 0.06, 0.06), railMetalMat);
    southTopRail.position.set(0, plinthH + floorH + 1.12, loc.d / 2 + 0.06);
    group.add(southTopRail);

    for (const sx of [-1, 1]) {
      const sideParapet = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.86, 3.8), whiteConcMat);
      sideParapet.position.set(sx * (loc.w / 2 + 0.02), plinthH + floorH + 0.55, loc.d / 2 - 1.78);
      sideParapet.castShadow = true;
      group.add(sideParapet);

      const sideTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 3.8), railMetalMat);
      sideTopRail.position.set(sx * (loc.w / 2 + 0.02), plinthH + floorH + 1.12, loc.d / 2 - 1.78);
      group.add(sideTopRail);
    }

    // Recessed interior veranda columns supporting the cantilevered South slabs
    for (const cx of [-loc.w / 2 + 1.3, 0, loc.w / 2 - 1.3]) {
      const innerCol = new THREE.Mesh(new THREE.BoxGeometry(0.38, bodyH - 0.5, 0.38), whiteConcMat);
      innerCol.position.set(cx, plinthH + (bodyH - 0.5) / 2, loc.d / 2 - 1.5);
      innerCol.castShadow = true;
      group.add(innerCol);
    }

    // Lower 1st-floor horizontal louver sunshade apron hanging beneath 2nd-floor South-West corner slab
    const lowerCornerLouverS = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.08, 0.78, 0.16), louverMat);
    lowerCornerLouverS.position.set(0, plinthH + floorH - 0.52, loc.d / 2 + 0.02);
    group.add(lowerCornerLouverS);

    for (const sx of [-1, 1]) {
      const lowerCornerLouverSide = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 3.7), louverMat);
      lowerCornerLouverSide.position.set(sx * (loc.w / 2 + 0.02), plinthH + floorH - 0.52, loc.d / 2 - 1.8);
      group.add(lowerCornerLouverSide);
    }

    // Small colorful safety/grid corner accent panel on SE 2nd-floor balcony (seen at right edge of photo)
    const seCornerAccent = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.46, 0.9),
      new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.45 })
    );
    seCornerAccent.position.set(loc.w / 2 + 0.08, plinthH + floorH + 0.88, loc.d / 2 - 0.45);
    group.add(seCornerAccent);

    // Tall Curved White Barrel-Vault Arch Roof spanning Z over main body
    const archRise = 2.85;
    const halfArchZ = (loc.d - 2.8) / 2;
    const archZCenter = -0.7;
    const archW = loc.w - 0.9;

    const archWallShape = new THREE.Shape();
    archWallShape.moveTo(-halfArchZ, 0);
    archWallShape.lineTo(halfArchZ, 0);
    archWallShape.quadraticCurveTo(0, archRise * 1.9, -halfArchZ, 0);
    archWallShape.closePath();

    const archWallGeo = new THREE.ExtrudeGeometry(archWallShape, {
      depth: archW,
      bevelEnabled: false,
      curveSegments: 24,
    });
    archWallGeo.translate(0, 0, -archW / 2);
    archWallGeo.rotateY(Math.PI / 2);

    const archWallMat = new THREE.MeshStandardMaterial({ color: '#e6e4de', roughness: 0.78 });
    const archWall = new THREE.Mesh(archWallGeo, archWallMat);
    archWall.position.set(0, plinthH + bodyH + 0.28, archZCenter);
    archWall.castShadow = true;
    archWall.receiveShadow = true;
    group.add(archWall);

    // Curved corrugated roof sheet + subtle red outer eave trim on top of the barrel arch
    const archSheetShape = new THREE.Shape();
    const sheetHalfZ = halfArchZ + 0.45;
    archSheetShape.moveTo(-sheetHalfZ, 0.08);
    archSheetShape.lineTo(-sheetHalfZ, -0.14);
    archSheetShape.quadraticCurveTo(0, archRise * 1.92 - 0.14, sheetHalfZ, -0.14);
    archSheetShape.lineTo(sheetHalfZ, 0.08);
    archSheetShape.quadraticCurveTo(0, archRise * 1.92 + 0.08, -sheetHalfZ, 0.08);
    archSheetShape.closePath();

    const archSheetGeo = new THREE.ExtrudeGeometry(archSheetShape, {
      depth: archW + 0.65,
      bevelEnabled: false,
      curveSegments: 24,
    });
    archSheetGeo.translate(0, 0, -(archW + 0.65) / 2);
    archSheetGeo.rotateY(Math.PI / 2);

    const archRoofMat = new THREE.MeshStandardMaterial({
      color: '#dce0e5',
      map: ctx.textures.roofTileTex,
      roughness: 0.46,
      metalness: 0.35,
    });
    const archSheet = new THREE.Mesh(archSheetGeo, archRoofMat);
    archSheet.position.set(0, plinthH + bodyH + 0.28, archZCenter);
    archSheet.castShadow = true;
    group.add(archSheet);

    const redEdgeGeo = new THREE.ExtrudeGeometry(archSheetShape, {
      depth: 0.24,
      bevelEnabled: false,
      curveSegments: 24,
    });
    redEdgeGeo.translate(0, 0, -0.12);
    redEdgeGeo.rotateY(Math.PI / 2);
    const redEdgeMat = new THREE.MeshStandardMaterial({ color: '#b83b36', roughness: 0.5 });
    for (const sx of [-1, 1]) {
      const redEdge = new THREE.Mesh(redEdgeGeo, redEdgeMat);
      redEdge.position.set(sx * (archW / 2 + 0.36), plinthH + bodyH + 0.28, archZCenter);
      group.add(redEdge);
    }

    // Subtle vertical panel seam lines & slender lightning-protection masts along the arch curve
    const seamMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.8 });
    for (let i = 0; i < 5; i++) {
      const t = (i + 1) / 6;
      const pz = -halfArchZ + t * (2 * halfArchZ);
      const u = 1 - Math.pow((pz) / halfArchZ, 2);
      const py = archRise * 0.95 * u;

      for (const sx of [-1, 1]) {
        const seam = new THREE.Mesh(new THREE.BoxGeometry(0.05, Math.max(0.25, py), 0.05), seamMat);
        seam.position.set(sx * (archW / 2 + 0.02), plinthH + bodyH + 0.28 + py / 2, archZCenter + pz);
        group.add(seam);

        // Slender lightning rod mast above curve
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.65, 5), railMetalMat);
        mast.position.set(sx * (archW / 2 - 0.15), plinthH + bodyH + 0.28 + py + 0.35, archZCenter + pz);
        group.add(mast);
      }
    }

    // Foreground West (-X) 1-Story Warehouse Loading Shed Canopy with Steel Lattice Trusses & Red Fascia
    const shedLen = loc.d - 6.8;
    const shedZ = -2.8;
    const shedX = -loc.w / 2 + 0.15;
    const shedWin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.55, shedLen - 1.2), winGlassMat);
    shedWin.position.set(-coreW / 2 - 0.04, plinthH + 2.05, shedZ);
    group.add(shedWin);

    const shedRoof = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.14, shedLen),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.52, metalness: 0.45 })
    );
    shedRoof.position.set(shedX - 0.25, plinthH + 2.95, shedZ);
    shedRoof.rotation.z = 0.2;
    shedRoof.castShadow = true;
    group.add(shedRoof);

    const shedRedFascia = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, shedLen), redEdgeMat);
    shedRedFascia.position.set(shedX - 1.15, plinthH + 2.75, shedZ);
    group.add(shedRedFascia);

    for (let i = 0; i < 6; i++) {
      const tz = shedZ - shedLen / 2 + 0.7 + (i / 5) * (shedLen - 1.4);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 0.08), steelDarkMat);
      strut.position.set(shedX - 0.2, plinthH + 2.65, tz);
      group.add(strut);

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.7, 0.14), steelDarkMat);
      post.position.set(shedX - 0.98, plinthH + 1.35, tz);
      post.castShadow = true;
      group.add(post);
    }

    totalHeight = plinthH + bodyH + archRise + 0.8;
  } else if (loc.id === 14) {
    // 14. อาคารวิทยบริการ: 3-story cream library building with cobalt-blue ceramic-tiled corner tower, raised Thai-gable roof peak, X-pattern open balconies & two-tiered Thai entrance porch
    const floorH = 2.95;
    const plinthH = 0.45;
    const bodyH = 3 * floorH;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, plinthH, loc.d + 0.8), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const coreW = loc.w - 1.2;
    const coreD = loc.d - 0.8;
    const body = new THREE.Mesh(new THREE.BoxGeometry(coreW, bodyH, coreD), wallMat);
    body.position.y = plinthH + bodyH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Subtle horizontal concrete floor slab ledges
    const slabMat = new THREE.MeshStandardMaterial({ color: '#e6e0d4', roughness: 0.78 });
    for (let f = 1; f <= 3; f++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(coreW + 0.3, 0.24, coreD + 0.3), slabMat);
      band.position.y = plinthH + f * floorH;
      group.add(band);
    }

    // Windows with X-cross lower grilles on South-East wing & clean upper windows (matching left side of Photo 1)
    const grilleMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.grilleWindowTex,
      emissiveMap: ctx.textures.grilleWindowTex,
      emissive: new THREE.Color('#ffca63'),
      emissiveIntensity: 0.05,
      roughness: 0.3,
      metalness: 0.35,
    });
    ctx.windowMaterials.push(grilleMat);

    for (let f = 0; f < 3; f++) {
      const wy = plinthH + f * floorH + floorH * 0.56;
      const wMat = f < 2 ? grilleMat : winMat;
      for (const sx of [-1, 1]) {
        for (let b = 0; b < 3; b++) {
          const wz = ((b + 0.5) / 3 - 0.5) * (coreD - 2.6);
          const pane = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.48, 2.4), wMat);
          pane.position.set(sx * (coreW / 2 + 0.04), wy, wz);
          group.add(pane);
        }
      }
      for (const bx of [-3.6, 0, 3.6]) {
        const backPane = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.45, 0.14), wMat);
        backPane.position.set(bx, wy, coreD / 2 + 0.04);
        group.add(backPane);
      }
    }

    // Iconic Cobalt-Blue Ceramic-Tiled Corner Tower on North-East (+X, -Z) Shoulder
    const blueTileMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.blueTileTex,
      roughness: 0.26,
      metalness: 0.14,
    });
    const towerH = bodyH + 1.1;
    const towerX = loc.w / 2 - 1.55;
    const towerZ = -loc.d / 2 + 2.2;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3.6, towerH, 4.1), blueTileMat);
    tower.position.set(towerX, plinthH + towerH / 2, towerZ);
    tower.castShadow = true;
    tower.receiveShadow = true;
    group.add(tower);

    // Horizontal cream-framed windows on East face of the blue tower
    for (let f = 1; f <= 2; f++) {
      const tw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 2.2), winMat);
      tw.position.set(towerX + 1.82, plinthH + f * floorH + 1.5, towerZ);
      group.add(tw);
    }

    // North-East (-Z) Open Veranda Terraces with Cream X-Cross Balcony Railings (Floors 2 & 3)
    const xRailMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.xRailingTex,
      roughness: 0.72,
    });
    for (const f of [1, 2]) {
      const by = plinthH + f * floorH;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 2.6), slabMat);
      deck.position.set(-1.6, by, -loc.d / 2 - 0.35);
      deck.castShadow = true;
      group.add(deck);

      const railFront = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.92, 0.16), xRailMat);
      railFront.position.set(-1.6, by + 0.54, -loc.d / 2 - 1.55);
      railFront.castShadow = true;
      group.add(railFront);

      const railSide = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 2.5), xRailMat);
      railSide.position.set(1.9, by + 0.54, -loc.d / 2 - 0.35);
      group.add(railSide);
    }

    // Two-Tiered Steep Terracotta-Red Thai Gable Entrance Porch on North (-Z) Side
    const thaiPorchRoofMat = new THREE.MeshStandardMaterial({
      color: '#9c3528',
      map: ctx.textures.roofTileTex,
      roughness: 0.52,
    });
    const bargeGoldMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.45 });
    const porchX = -0.8;
    const porchZ = -loc.d / 2 - 1.25;

    for (const sx of [-1.3, 1.3]) {
      const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, floorH, 8), wallMat);
      pCol.position.set(porchX + sx, plinthH + floorH / 2, porchZ - 0.55);
      pCol.castShadow = true;
      group.add(pCol);
    }

    const addSteepGable = (cx: number, cy: number, cz: number, gw: number, gh: number, gd: number) => {
      const gs = new THREE.Shape();
      gs.moveTo(-gw / 2, 0);
      gs.lineTo(gw / 2, 0);
      gs.lineTo(0, gh);
      gs.closePath();
      const gGeo = new THREE.ExtrudeGeometry(gs, { depth: gd, bevelEnabled: false });
      gGeo.translate(0, 0, -gd / 2);
      const gMesh = new THREE.Mesh(gGeo, thaiPorchRoofMat);
      gMesh.position.set(cx, cy, cz);
      gMesh.castShadow = true;
      group.add(gMesh);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.25, 0.14, 0.14), bargeGoldMat);
      trim.position.set(cx, cy + 0.05, cz - gd / 2 - 0.04);
      group.add(trim);
    };
    addSteepGable(porchX, plinthH + floorH - 0.1, porchZ, 3.6, 1.85, 2.2);
    addSteepGable(porchX, plinthH + floorH + 1.05, porchZ + 0.4, 2.7, 1.5, 1.8);

    // Lower Main Hipped Terracotta-Brown Roof
    const mainRoof = createHippedRoof(loc.w + 0.4, loc.d + 0.4, 2.1, loc.roofColor, ctx.textures.roofTileTex);
    mainRoof.position.y = plinthH + bodyH;
    group.add(mainRoof);

    // Raised Thai-Gable Roof Peak above the East Blue Ceramic Tower (matching top of Photo 1)
    const gableBaseY = plinthH + bodyH + 0.95;
    const popW = 4.5;
    const popH = 2.05;
    const popD = 5.4;

    const popWallShape = new THREE.Shape();
    popWallShape.moveTo(-popD / 2, 0);
    popWallShape.lineTo(popD / 2, 0);
    popWallShape.lineTo(0, popH);
    popWallShape.closePath();
    const popWallGeo = new THREE.ExtrudeGeometry(popWallShape, { depth: popW, bevelEnabled: false });
    popWallGeo.rotateY(Math.PI / 2);
    const popWall = new THREE.Mesh(popWallGeo, wallMat);
    popWall.position.set(towerX - popW / 2, gableBaseY, towerZ);
    popWall.castShadow = true;
    group.add(popWall);

    // Pitched Roof Slopes over the Raised Gable Peak (facing East +X)
    const roofPlateShape = new THREE.Shape();
    roofPlateShape.moveTo(-popD / 2 - 0.6, -0.35);
    roofPlateShape.lineTo(0, popH);
    roofPlateShape.lineTo(popD / 2 + 0.6, -0.35);
    roofPlateShape.lineTo(popD / 2 + 0.6, -0.15);
    roofPlateShape.lineTo(0, popH + 0.22);
    roofPlateShape.lineTo(-popD / 2 - 0.6, -0.15);
    roofPlateShape.closePath();
    const roofPlateGeo = new THREE.ExtrudeGeometry(roofPlateShape, { depth: popW + 1.4, bevelEnabled: false });
    roofPlateGeo.rotateY(Math.PI / 2);
    const popRoof = new THREE.Mesh(roofPlateGeo, thaiPorchRoofMat);
    popRoof.position.set(towerX - popW / 2 - 0.55, gableBaseY, towerZ);
    popRoof.castShadow = true;
    group.add(popRoof);

    // Two small dark attic vents on East (+X) raised gable triangle
    for (const vz of [-0.55, 0.55]) {
      const vent = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.45, 0.42),
        new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.7 })
      );
      vent.position.set(towerX + popW / 2 + 0.04, gableBaseY + 0.85, towerZ + vz);
      group.add(vent);
    }

    totalHeight = gableBaseY + popH + 0.9;
  } else if (loc.id === 2) {
    // 2. อาคาร 2 (ห้องประชุมร่มประดู่ 1): 2-story cream building with dark slate hipped roof, continuous 2nd-floor ribbon windows, cantilevered SW open balcony with white steel pipe rails & royal-blue/white NW utility cabin
    const floorH = 2.85;
    const plinthH = 0.45;
    const bodyH = 2 * floorH;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, plinthH, loc.d + 0.8), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(loc.w, bodyH, loc.d), wallMat);
    body.position.y = plinthH + bodyH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // 2nd Floor Continuous Dark-Tinted Clerestory Window Ribbon under the Roof Eaves
    const mpWinMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.multiPaneWinTex,
      emissiveMap: ctx.textures.multiPaneWinTex,
      emissive: new THREE.Color('#ffca63'),
      emissiveIntensity: 0,
      roughness: 0.2,
      metalness: 0.42,
    });
    ctx.windowMaterials.push(mpWinMat);

    const wy2 = plinthH + floorH + floorH * 0.58;
    for (const sx of [-1, 1]) {
      const stripZ = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.18, loc.d - 0.6), mpWinMat);
      stripZ.position.set(sx * (loc.w / 2 + 0.04), wy2, 0);
      group.add(stripZ);
    }
    for (const sz of [-1, 1]) {
      const stripX = new THREE.Mesh(new THREE.BoxGeometry(loc.w - 0.6, 1.18, 0.14), mpWinMat);
      stripX.position.set(0, wy2, sz * (loc.d / 2 + 0.04));
      group.add(stripX);
    }

    // Ground Floor Windows: Large black-framed conference window on SW side (West wall, solid cream NW half) + East/South windows
    const blackFrameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45 });
    const westBigWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.75, 2.5), winMat);
    westBigWin.position.set(-loc.w / 2 - 0.04, plinthH + 1.55, 1.25);
    group.add(westBigWin);

    const westBigFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.88, 2.65), blackFrameMat);
    westBigFrame.position.set(-loc.w / 2 - 0.02, plinthH + 1.55, 1.25);
    group.add(westBigFrame);

    // East (+X) and South (+Z) ground-floor windows
    const eastWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.55, loc.d - 2.2), mpWinMat);
    eastWin.position.set(loc.w / 2 + 0.04, plinthH + 1.55, 0);
    group.add(eastWin);

    const southWin = new THREE.Mesh(new THREE.BoxGeometry(loc.w - 3.0, 1.55, 0.14), mpWinMat);
    southWin.position.set(0, plinthH + 1.55, loc.d / 2 + 0.04);
    group.add(southWin);

    // Signature Projecting 2nd-Floor Open Balcony Deck on South-West (-X, +Z) Corner (matching Photo 2)
    const balcDeck = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.26, 3.8),
      new THREE.MeshStandardMaterial({ color: '#ede9df', roughness: 0.78 })
    );
    balcDeck.position.set(-loc.w / 2 - 0.95, plinthH + floorH, loc.d / 2 - 1.8);
    balcDeck.castShadow = true;
    group.add(balcDeck);

    // Crisp White Steel Pipe Guardrails on the projecting SW balcony
    const whiteRailMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.35,
      metalness: 0.35,
    });
    for (const ry of [0.48, 0.92]) {
      const rWest = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 3.76), whiteRailMat);
      rWest.position.set(-loc.w / 2 - 1.92, plinthH + floorH + ry, loc.d / 2 - 1.8);
      group.add(rWest);

      const rSouth = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.07, 0.07), whiteRailMat);
      rSouth.position.set(-loc.w / 2 - 0.95, plinthH + floorH + ry, loc.d / 2 + 0.05);
      group.add(rSouth);

      const rNorth = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.07, 0.07), whiteRailMat);
      rNorth.position.set(-loc.w / 2 - 0.95, plinthH + floorH + ry, loc.d / 2 - 3.65);
      group.add(rNorth);
    }
    for (const pz of [loc.d / 2 + 0.05, loc.d / 2 - 1.8, loc.d / 2 - 3.65]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.08), whiteRailMat);
      post.position.set(-loc.w / 2 - 1.92, plinthH + floorH + 0.48, pz);
      group.add(post);
    }

    // AC condenser units (one on balcony, one on NW wall as seen in Photo 2)
    const acMat = new THREE.MeshStandardMaterial({ color: '#e5e0d3', roughness: 0.65 });
    const acBalc = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.55, 0.72), acMat);
    acBalc.position.set(-loc.w / 2 - 0.4, plinthH + floorH + 0.42, loc.d / 2 - 1.4);
    group.add(acBalc);
    const acWall = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.7), acMat);
    acWall.position.set(-loc.w / 2 - 0.2, plinthH + floorH - 0.35, -1.6);
    group.add(acWall);

    // Dark Charcoal-Slate Hipped Roof
    const roof = createHippedRoof(loc.w + 0.8, loc.d + 0.8, 2.35, loc.roofColor, ctx.textures.roofTileTex);
    roof.position.y = plinthH + bodyH;
    group.add(roof);

    // Cute Royal-Blue & White Gable Utility Cabin nestled on the NW (-X, -Z) side (seen left of Building 2 in Photo 2)
    const cabinW = 2.4;
    const cabinD = 2.6;
    const cabinH = 2.15;
    const cabinX = -loc.w / 2 - 1.55;
    const cabinZ = -loc.d / 2 + 0.85;

    const cabinMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.blueSidingTex,
      roughness: 0.7,
    });
    const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(cabinW, cabinH, cabinD), cabinMat);
    cabinBody.position.set(cabinX, plinthH + cabinH / 2, cabinZ);
    cabinBody.castShadow = true;
    cabinBody.receiveShadow = true;
    group.add(cabinBody);

    // White corner trims & sliding square window facing West (-X)
    for (const sz of [-1, 1]) {
      const cTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, cabinH + 0.05, 0.14), whiteRailMat);
      cTrim.position.set(cabinX - cabinW / 2, plinthH + cabinH / 2, cabinZ + sz * (cabinD / 2));
      group.add(cTrim);
    }
    const cabinWinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.96, 1.1), whiteRailMat);
    cabinWinFrame.position.set(cabinX - cabinW / 2 - 0.03, plinthH + 1.15, cabinZ);
    group.add(cabinWinFrame);
    const cabinWinGlass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.82, 0.96), winMat);
    cabinWinGlass.position.set(cabinX - cabinW / 2 - 0.04, plinthH + 1.15, cabinZ);
    group.add(cabinWinGlass);

    // Pitched Blue Gable Roof with Crisp White Gable Trim on Cabin
    const cabGableShape = new THREE.Shape();
    cabGableShape.moveTo(-cabinD / 2 - 0.22, 0);
    cabGableShape.lineTo(cabinD / 2 + 0.22, 0);
    cabGableShape.lineTo(0, 1.05);
    cabGableShape.closePath();
    const cabGableGeo = new THREE.ExtrudeGeometry(cabGableShape, { depth: cabinW + 0.35, bevelEnabled: false });
    cabGableGeo.rotateY(Math.PI / 2);
    const cabRoof = new THREE.Mesh(
      cabGableGeo,
      new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.55 })
    );
    cabRoof.position.set(cabinX - cabinW / 2 - 0.18, plinthH + cabinH, cabinZ);
    cabRoof.castShadow = true;
    group.add(cabRoof);

    const cabFascia = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, cabinD + 0.45), whiteRailMat);
    cabFascia.position.set(cabinX - cabinW / 2 - 0.18, plinthH + cabinH + 0.04, cabinZ);
    group.add(cabFascia);

    totalHeight = plinthH + bodyH + 2.7;
  } else if (loc.id === 3) {
    // 3. อาคาร 3: 3-story long cream open-corridor academic building with double-rail concrete balconies, ground-floor colonnade, West exterior cantilevered dog-leg concrete staircase & low terracotta roof
    const floorH = 2.85;
    const plinthH = 0.45;
    const bodyH = 3 * floorH;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, plinthH, loc.d + 0.8), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Recessed main classroom block shifted slightly toward North (-Z) so South (+Z) has an open corridor veranda
    const coreD = loc.d - 2.2;
    const core = new THREE.Mesh(new THREE.BoxGeometry(loc.w - 0.4, bodyH, coreD), wallMat);
    core.position.set(0, plinthH + bodyH / 2, -0.55);
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);

    const mpWinMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.multiPaneWinTex,
      emissiveMap: ctx.textures.multiPaneWinTex,
      emissive: new THREE.Color('#ffca63'),
      emissiveIntensity: 0,
      roughness: 0.22,
      metalness: 0.4,
    });
    ctx.windowMaterials.push(mpWinMat);

    // 3 floors of classroom window bands on South (+Z corridor wall) and North (-Z)
    for (let f = 0; f < 3; f++) {
      const wy = plinthH + f * floorH + floorH * 0.56;
      for (let i = 0; i < 8; i++) {
        const wx = ((i + 0.5) / 8 - 0.5) * (loc.w - 3.0);
        const sWin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.42, 0.14), mpWinMat);
        sWin.position.set(wx, wy, -0.55 + coreD / 2 + 0.04);
        group.add(sWin);

        const nWin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.42, 0.14), mpWinMat);
        nWin.position.set(wx, wy, -0.55 - coreD / 2 - 0.04);
        group.add(nWin);
      }
    }

    // 2nd & 3rd floor open corridor slabs + double-band white concrete balcony rails along South (+Z)
    const railCreamMat = new THREE.MeshStandardMaterial({ color: '#ede9df', roughness: 0.78 });
    for (const f of [1, 2]) {
      const by = plinthH + f * floorH;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(loc.w, 0.24, 2.0), railCreamMat);
      deck.position.set(0, by, loc.d / 2 - 0.9);
      deck.castShadow = true;
      group.add(deck);

      // Lower parapet band + upper horizontal concrete rail (matching Photo 2 background)
      const lowBand = new THREE.Mesh(new THREE.BoxGeometry(loc.w - 0.2, 0.26, 0.16), wallMat);
      lowBand.position.set(0, by + 0.24, loc.d / 2 - 0.05);
      group.add(lowBand);

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(loc.w - 0.2, 0.2, 0.18), wallMat);
      topRail.position.set(0, by + 0.82, loc.d / 2 - 0.05);
      group.add(topRail);
    }

    // Top ceiling fascia beam & rhythmic corridor columns from ground to 3rd floor
    const topDeck = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.4, 0.28, 2.1), railCreamMat);
    topDeck.position.set(0, plinthH + bodyH, loc.d / 2 - 0.9);
    group.add(topDeck);

    for (let c = 0; c <= 10; c++) {
      const cx = ((c / 10) - 0.5) * (loc.w - 1.0);
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.36, bodyH, 0.36), wallMat);
      col.position.set(cx, plinthH + bodyH / 2, loc.d / 2 - 0.05);
      col.castShadow = true;
      group.add(col);
    }

    // West (-X) Projecting Concrete Roof Overhang & Iconic Exterior Dog-Leg Concrete Staircase (matching Photo 1)
    const westCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.28, loc.d + 0.4), railCreamMat);
    westCanopy.position.set(-loc.w / 2 - 0.4, plinthH + bodyH - 0.14, 0);
    westCanopy.castShadow = true;
    group.add(westCanopy);

    const stairX = -loc.w / 2 - 0.85;
    const stairSteelMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 });

    // Central stair support wall pier on West face
    const stairPier = new THREE.Mesh(new THREE.BoxGeometry(1.1, bodyH * 0.72, 0.45), railCreamMat);
    stairPier.position.set(-loc.w / 2 - 0.55, plinthH + bodyH * 0.36, 0);
    stairPier.castShadow = true;
    group.add(stairPier);

    // Mid-landing & 2nd-floor landing projecting slabs
    const midLand = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.24, 2.2), railCreamMat);
    midLand.position.set(stairX, plinthH + floorH * 0.55, -1.7);
    midLand.castShadow = true;
    group.add(midLand);

    const f2Land = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.24, 2.2), railCreamMat);
    f2Land.position.set(stairX, plinthH + floorH, 1.8);
    f2Land.castShadow = true;
    group.add(f2Land);

    const f3Land = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.24, 2.2), railCreamMat);
    f3Land.position.set(stairX, plinthH + 2 * floorH, -1.7);
    f3Land.castShadow = true;
    group.add(f3Land);

    // Slanted concrete flights + dark steel handrails
    const addFlight = (y1: number, z1: number, y2: number, z2: number) => {
      const len = Math.hypot(y2 - y1, z2 - z1);
      const ang = Math.atan2(y2 - y1, z2 - z1);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.22, len), railCreamMat);
      slab.position.set(stairX, (y1 + y2) / 2, (z1 + z2) / 2);
      slab.rotation.x = -ang;
      slab.castShadow = true;
      group.add(slab);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, len), stairSteelMat);
      rail.position.set(stairX - 0.58, (y1 + y2) / 2 + 0.78, (z1 + z2) / 2);
      rail.rotation.x = -ang;
      group.add(rail);
    };
    addFlight(plinthH, 1.4, plinthH + floorH * 0.55, -0.8);
    addFlight(plinthH + floorH * 0.55, -0.8, plinthH + floorH, 1.0);
    addFlight(plinthH + floorH, 1.0, plinthH + 2 * floorH, -0.8);

    // AC condensers along West-South side (visible in Photo 1)
    const acMat = new THREE.MeshStandardMaterial({ color: '#e5e0d3', roughness: 0.65 });
    for (const ax of [-loc.w / 2 + 2.2, -loc.w / 2 + 4.4, -loc.w / 2 + 6.6]) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.48, 0.32), acMat);
      ac.position.set(ax, plinthH + floorH + 0.55, loc.d / 2 - 1.55);
      group.add(ac);
    }

    const roof = createHippedRoof(loc.w + 1.0, loc.d + 0.4, 2.0, loc.roofColor, ctx.textures.roofTileTex);
    roof.position.y = plinthH + bodyH;
    group.add(roof);

    totalHeight = plinthH + bodyH + 2.5;
  } else if (loc.id === 5) {
    // 5. อาคาร 5 (แผนกวิชาเทคโนโลยีสารสนเทศ): 3-story cream building with dramatic curved barrel-vault roof, red curved arch fascia, wrap-around white cornices, brick accent wall & stepped arch clerestory windows
    const floorH = 2.8;
    const plinthH = 0.45;
    const bodyH = 3 * floorH;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, plinthH, loc.d + 0.8), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const coreW = loc.w - 0.6;
    const coreD = loc.d - 0.6;
    const body = new THREE.Mesh(new THREE.BoxGeometry(coreW, bodyH, coreD), wallMat);
    body.position.y = plinthH + bodyH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Wrap-around projecting white concrete cornices at Floors 1, 2, 3
    const slabMat = new THREE.MeshStandardMaterial({ color: '#ece7dc', roughness: 0.76 });
    for (let f = 1; f <= 3; f++) {
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, 0.28, loc.d + 0.8), slabMat);
      cornice.position.y = plinthH + f * floorH;
      cornice.castShadow = true;
      group.add(cornice);
    }

    // Structural concrete piers framing window bays
    for (const px of [-coreW / 2 + 0.35, -1.8, 2.2, coreW / 2 - 0.35]) {
      for (const sz of [-1, 1]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.55, bodyH, 0.35), slabMat);
        pier.position.set(px, plinthH + bodyH / 2, sz * (coreD / 2 + 0.05));
        group.add(pier);
      }
    }

    // Multi-pane dark-tinted glass bands on Floors 1 & 2, plus continuous 3rd-floor clerestory ribbon
    const mpWinMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.multiPaneWinTex,
      emissiveMap: ctx.textures.multiPaneWinTex,
      emissive: new THREE.Color('#ffca63'),
      emissiveIntensity: 0,
      roughness: 0.2,
      metalness: 0.42,
    });
    ctx.windowMaterials.push(mpWinMat);

    for (let f = 0; f < 2; f++) {
      const wy = plinthH + f * floorH + floorH * 0.56;
      for (const sz of [-1, 1]) {
        for (const bx of [0.2, coreW * 0.31]) {
          const sPane = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.45, 0.14), mpWinMat);
          sPane.position.set(bx, wy, sz * (coreD / 2 + 0.04));
          group.add(sPane);
        }
      }
      for (const sx of [-1, 1]) {
        for (const bz of [-coreD * 0.24, coreD * 0.24]) {
          const ePane = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 3.8), mpWinMat);
          ePane.position.set(sx * (coreW / 2 + 0.04), wy, bz);
          group.add(ePane);
        }
      }
    }

    // Terracotta Red Brick Accent Panel on South-West wall bay (matching left side of Photo 2)
    const brickMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.redBrickTex,
      roughness: 0.85,
    });
    const brickPanel = new THREE.Mesh(new THREE.BoxGeometry(2.8, floorH * 0.85, 0.18), brickMat);
    brickPanel.position.set(-coreW * 0.26, plinthH + floorH * 1.48, coreD / 2 + 0.06);
    group.add(brickPanel);

    // 3rd Floor continuous upper clerestory ribbon under curved roof overhang (South & North)
    for (const sz of [-1, 1]) {
      const f3Strip = new THREE.Mesh(new THREE.BoxGeometry(coreW - 1.0, 1.25, 0.14), mpWinMat);
      f3Strip.position.set(0, plinthH + 2 * floorH + floorH * 0.62, sz * (coreD / 2 + 0.04));
      group.add(f3Strip);
    }

    // AC condenser & small black cornice floodlights on South-East 2nd floor ledge (seen in Photo 2)
    const acBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.6, 0.38),
      new THREE.MeshStandardMaterial({ color: '#e5e0d3', roughness: 0.65 })
    );
    acBox.position.set(coreW * 0.12, plinthH + floorH + 0.45, coreD / 2 + 0.28);
    group.add(acBox);

    // Iconic Curved Barrel-Vault Roof arching across Z (East/West arch tympanum gables)
    const archH = 3.1;
    const gableWallShape = new THREE.Shape();
    gableWallShape.moveTo(-coreD / 2, 0);
    gableWallShape.lineTo(coreD / 2, 0);
    gableWallShape.quadraticCurveTo(0, archH * 1.85, -coreD / 2, 0);
    gableWallShape.closePath();

    const gableWallGeo = new THREE.ExtrudeGeometry(gableWallShape, {
      depth: coreW,
      bevelEnabled: false,
      curveSegments: 20,
    });
    gableWallGeo.translate(0, 0, -coreW / 2);
    gableWallGeo.rotateY(Math.PI / 2);

    const gableWall = new THREE.Mesh(gableWallGeo, wallMat);
    gableWall.position.y = plinthH + bodyH;
    gableWall.castShadow = true;
    group.add(gableWall);

    // Arched Clerestory Window Band inside the East (+X) & West (-X) Tympanum Gables (matching Photo 2)
    for (const sx of [-1, 1]) {
      const archWin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, coreD * 0.46), mpWinMat);
      archWin.position.set(sx * (coreW / 2 + 0.04), plinthH + bodyH + 1.05, 0);
      group.add(archWin);
    }

    // Curved Barrel Roof Shell & Bright Red Curved Fascia Trim
    const hd = loc.d / 2 + 1.15;
    const makeArchShell = (thickBottom: number, thickTop: number, spanX: number, mat: THREE.Material) => {
      const s = new THREE.Shape();
      s.moveTo(-hd, thickBottom);
      s.quadraticCurveTo(0, archH * 1.92 + thickBottom, hd, thickBottom);
      s.lineTo(hd, thickTop);
      s.quadraticCurveTo(0, archH * 1.92 + thickTop, -hd, thickTop);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: spanX, bevelEnabled: false, curveSegments: 22 });
      g.translate(0, 0, -spanX / 2);
      g.rotateY(Math.PI / 2);
      const m = new THREE.Mesh(g, mat);
      m.position.y = plinthH + bodyH;
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    };

    const barrelRoofMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      map: ctx.textures.roofTileTex,
      roughness: 0.45,
      metalness: 0.38,
    });
    const redArchFasciaMat = new THREE.MeshStandardMaterial({
      color: '#c83732',
      roughness: 0.45,
      metalness: 0.2,
    });

    group.add(makeArchShell(-0.14, 0.14, loc.w + 1.1, barrelRoofMat));
    for (const sx of [-1, 1]) {
      const redTrim = makeArchShell(-0.18, 0.2, 0.28, redArchFasciaMat);
      redTrim.position.x = sx * (loc.w / 2 + 0.62);
      group.add(redTrim);
    }

    totalHeight = plinthH + bodyH + archH + 0.6;
  } else {
    // Academic, Workshop, Canteen, Small Office
    const floorH = loc.archetype === 'canteen' ? 4.4 : 2.95;
    const plinthH = 0.45;
    const bodyH = loc.floors * floorH;

    // Foundation plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.6, plinthH, loc.d + 0.6), plinthMat);
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Main building volume
    const body = new THREE.Mesh(new THREE.BoxGeometry(loc.w, bodyH, loc.d), wallMat);
    body.position.y = plinthH + bodyH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Horizontal architectural floor bands for multi-story buildings
    if (loc.floors >= 2) {
      for (let f = 1; f < loc.floors; f++) {
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(loc.w + 0.22, 0.22, loc.d + 0.22),
          accentMat
        );
        band.position.y = plinthH + f * floorH;
        group.add(band);
      }
    }

    // Glowing Window Bays
    addWindowBands(group, loc.w, loc.d, loc.floors, floorH, plinthH, winMat);

    // Front entrance portico on main buildings (5, 6, 14, 15, 16)
    if ([5, 6, 14, 15, 16].includes(loc.id)) {
      const porticoW = Math.min(loc.w * 0.34, 5.5);
      const porticoZ = loc.id === 6 ? -loc.d / 2 - 0.8 : loc.d / 2 + 0.8;
      const portico = new THREE.Mesh(
        new THREE.BoxGeometry(porticoW, 0.35, 1.8),
        accentMat
      );
      portico.position.set(0, plinthH + 2.6, porticoZ);
      portico.castShadow = true;
      group.add(portico);

      for (const sx of [-1, 1]) {
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.2, 2.6, 8),
          plinthMat
        );
        pillar.position.set(sx * (porticoW * 0.4), plinthH + 1.3, porticoZ + (loc.id === 6 ? -0.55 : 0.55));
        pillar.castShadow = true;
        group.add(pillar);
      }
    }

    // Roof
    const roofH = Math.min(4.2, Math.max(1.5, Math.min(loc.w, loc.d) * 0.24));
    const roof = createHippedRoof(loc.w, loc.d, roofH, loc.roofColor, ctx.textures.roofTileTex);
    roof.position.y = plinthH + bodyH;
    group.add(roof);

    // Optional Solar Panels (Buildings 7, 9, 10, 11, 12, 13)
    if (loc.hasSolar) {
      addSolarPanels(group, loc.w, loc.d, plinthH + bodyH, roofH, ctx.textures.solarTex);
    }

    totalHeight = plinthH + bodyH + roofH + 0.5;
  }

  // Contact shadow grounding plane
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(loc.w + 3.2, loc.d + 3.2),
    new THREE.MeshBasicMaterial({
      map: ctx.textures.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  group.add(shadowPlane);

  // Selection highlight ring at base (hidden unless selected)
  const ringGeo = new THREE.RingGeometry(
    Math.max(loc.w, loc.d) * 0.56,
    Math.max(loc.w, loc.d) * 0.64,
    36
  );
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#f59e0b',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const highlightRing = new THREE.Mesh(ringGeo, ringMat);
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.08;
  group.add(highlightRing);

  // Simplified invisible hit proxy for crisp raycasting (Layer 1)
  const hitGeo = new THREE.BoxGeometry(Math.max(4.5, loc.w + 1), totalHeight + 1.5, Math.max(4.5, loc.d + 1));
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.y = (totalHeight + 1.5) / 2;
  hitMesh.layers.set(1);
  hitMesh.userData.locationId = loc.id;
  group.add(hitMesh);

  return {
    location: loc,
    group,
    hitMesh,
    labelWorldPos: new THREE.Vector3(loc.x, totalHeight + 1.4, loc.z),
    height: totalHeight,
    highlightRing,
  };
}
