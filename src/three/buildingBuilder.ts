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

    // L-shaped concrete parking floor pads
    const pad1 = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.08, 5.4), plinthMat);
    pad1.position.set(0, 0.04, 2.2);
    pad1.receiveShadow = true;
    group.add(pad1);

    const pad2 = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.08, 12.6), plinthMat);
    pad2.position.set(-6.4, 0.04, -1.6);
    pad2.receiveShadow = true;
    group.add(pad2);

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
    // 10. แผนกวิชาช่างก่อสร้าง:
    // North Section: 2-story modern head block (sandstone-brick pillars, grey concrete floor-slab ledges,
    //   West roll-up shutter + sloped concrete ramp, diamond-grille windows + hand-washing sink, 2nd-floor mint glass + 6 AC units,
    //   North coral projecting bay window, slanted overhanging shed roof with white vented soffit, black diagonal struts & red fascia)
    // South Section: Long 2-story steel-truss workshop wing (grey pilasters, 5 bays with grille windows, student benches,
    //   terracotta double entrance door + canopy, "ก่อสร้าง - โยธา / CONSTRUCTION & CIVIL" signboard, breeze-block walls,
    //   2nd-floor clerestory ribbon, and wide West cantilevered roof with dark-blue underside, red fascia & 6 exposed triangular steel trusses)
    const plinthH = 0.42;
    const headD = 11.0;
    const headZ = -loc.d / 2 + headD / 2; // -9.0 (spans -14.5 .. -3.5)
    const floorH = 3.25;
    const headBodyH = 2 * floorH; // 6.5

    // Shared concrete base slab & wider West sidewalk apron
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w + 2.6, plinthH, loc.d + 0.8),
      plinthMat
    );
    plinth.position.set(-0.85, plinthH / 2, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const frameWhiteMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.48 });
    const greyBeamMat = new THREE.MeshStandardMaterial({ color: '#949aa3', roughness: 0.72 });
    const brickPillarMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.stonePillarTex,
      roughness: 0.85,
      metalness: 0.04,
    });
    const grilleMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.grilleWindowTex,
      emissiveMap: ctx.textures.grilleWindowTex,
      emissive: new THREE.Color('#ffd275'),
      emissiveIntensity: 0.06,
      roughness: 0.32,
      metalness: 0.35,
    });
    ctx.windowMaterials.push(grilleMat);

    const mintWinMat = new THREE.MeshStandardMaterial({
      color: '#5a8f85',
      emissive: new THREE.Color('#ffd275'),
      emissiveIntensity: 0,
      roughness: 0.16,
      metalness: 0.42,
    });
    ctx.windowMaterials.push(mintWinMat);

    const shutterMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.rollShutterTex,
      roughness: 0.55,
      metalness: 0.38,
    });
    const redFasciaMat = new THREE.MeshStandardMaterial({
      color: '#b93c36',
      roughness: 0.45,
      metalness: 0.22,
    });
    const metalDeckMat = new THREE.MeshStandardMaterial({
      color: loc.roofColor,
      map: ctx.textures.roofTileTex,
      roughness: 0.46,
      metalness: 0.24,
    });
    const acWhiteMat = new THREE.MeshStandardMaterial({ color: '#e8edf2', roughness: 0.55 });
    const acFanMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65 });

    const addAcUnit = (ax: number, ay: number, az: number, faceSignX: number) => {
      const acBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.54, 0.78), acWhiteMat);
      acBox.position.set(ax, ay, az);
      acBox.castShadow = true;
      group.add(acBox);
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 10), acFanMat);
      fan.rotation.z = Math.PI / 2;
      fan.position.set(ax + faceSignX * 0.16, ay, az - 0.12);
      group.add(fan);
    };

    // =========================================================================
    // SECTION A: NORTH 2-STORY HEAD BLOCK (z = -14.5 .. -3.5)
    // =========================================================================
    const headBody = new THREE.Mesh(new THREE.BoxGeometry(loc.w, headBodyH, headD), wallMat);
    headBody.position.set(0, plinthH + headBodyH / 2, headZ);
    headBody.castShadow = true;
    headBody.receiveShadow = true;
    group.add(headBody);

    // Projecting grey concrete 2nd-floor slab ledge wrapping North, West, and South of Head Block
    const headMidSlab = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w + 0.85, 0.46, headD + 0.65),
      greyBeamMat
    );
    headMidSlab.position.set(-0.1, plinthH + floorH, headZ);
    headMidSlab.castShadow = true;
    headMidSlab.receiveShadow = true;
    group.add(headMidSlab);

    // Crisp white upper window canopy/cornice right above 2nd-floor windows
    const headTopShelf = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w + 0.95, 0.2, headD + 0.75),
      frameWhiteMat
    );
    headTopShelf.position.set(-0.1, plinthH + headBodyH - 0.16, headZ);
    headTopShelf.castShadow = true;
    group.add(headTopShelf);

    // Stacked Sandstone-Brick Clad Columns on Head Block corners & West/North dividers
    const headStoneCols: [number, number][] = [
      [-loc.w / 2 + 0.35, -loc.d / 2 + 0.35], // NW corner
      [-loc.w / 2 + 0.35, headZ],             // West mid-divider
      [-loc.w / 2 + 0.35, headZ + headD / 2 - 0.35], // SW corner of Head Block
      [-2.45, -loc.d / 2 + 0.35],             // North left-center
      [2.45, -loc.d / 2 + 0.35],              // North right-center
      [loc.w / 2 - 0.35, -loc.d / 2 + 0.35],  // NE corner
      [loc.w / 2 - 0.35, headZ + headD / 2 - 0.35], // SE corner of Head Block
    ];
    for (const [cx, cz] of headStoneCols) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.76, headBodyH + 0.08, 0.76), brickPillarMat);
      col.position.set(cx, plinthH + headBodyH / 2, cz);
      col.castShadow = true;
      col.receiveShadow = true;
      group.add(col);
    }

    // West (-X) Facade of Head Block (matching Photo 1 & Photo 2)
    // 1. North bay: Steel roll-up shutter door + sloped concrete vehicle ramp
    const westShutter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 3.3), shutterMat);
    westShutter.position.set(-loc.w / 2 - 0.02, plinthH + 1.35, headZ - 2.65);
    group.add(westShutter);

    // Sloped concrete ramp leading up to roll-up shutter
    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(1.55, 0);
    rampShape.lineTo(1.55, plinthH + 0.04);
    rampShape.closePath();
    const rampGeo = new THREE.ExtrudeGeometry(rampShape, { depth: 3.3, bevelEnabled: false });
    rampGeo.translate(0, 0, -1.65);
    const rampMat = new THREE.MeshStandardMaterial({ color: '#7c828d', roughness: 0.88 });
    const rampMesh = new THREE.Mesh(rampGeo, rampMat);
    rampMesh.position.set(-loc.w / 2 - 1.55, 0.02, headZ - 2.65);
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    group.add(rampMesh);

    // 2. South bay: 2 diamond-grille windows + wall-mounted hand-washing sink trough
    for (const wz of [headZ + 1.45, headZ + 3.85]) {
      const gWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.8, 2.05), grilleMat);
      gWin.position.set(-loc.w / 2 - 0.04, plinthH + 1.82, wz);
      group.add(gWin);
    }
    const sinkMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.45 });
    const sinkTrough = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 3.6), sinkMat);
    sinkTrough.position.set(-loc.w / 2 - 0.3, plinthH + 0.45, headZ + 2.65);
    sinkTrough.castShadow = true;
    group.add(sinkTrough);

    // 3. West 2nd-floor mint-green glass window bays + white mullions + 6 York AC condenser units
    for (const wz of [headZ - 2.65, headZ + 2.65]) {
      const tWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.15, 4.1), mintWinMat);
      tWin.position.set(-loc.w / 2 - 0.04, plinthH + floorH + 1.55, wz);
      group.add(tWin);

      const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 4.18), frameWhiteMat);
      hBar.position.set(-loc.w / 2 - 0.05, plinthH + floorH + 1.98, wz);
      group.add(hBar);
      for (const mz of [-1.35, 0, 1.35]) {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.18, 0.07), frameWhiteMat);
        vBar.position.set(-loc.w / 2 - 0.05, plinthH + floorH + 1.55, wz + mz);
        group.add(vBar);
      }
    }
    // 6 AC condenser units sitting on the grey 2nd-floor ledge (exact match to Photo 1 & 2)
    for (const az of [headZ - 4.0, headZ - 2.7, headZ - 1.4, headZ + 1.2, headZ + 2.5, headZ + 3.8]) {
      addAcUnit(-loc.w / 2 - 0.24, plinthH + floorH + 0.52, az, -1);
    }

    // North (-Z) Facade of Head Block (left side of Photo 1)
    const northWingXs = [-6.2, 6.2];
    for (const wx of northWingXs) {
      const gWin = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.85, 0.14), grilleMat);
      gWin.position.set(wx, plinthH + 1.68, -loc.d / 2 - 0.04);
      group.add(gWin);

      const tWin = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.15, 0.14), mintWinMat);
      tWin.position.set(wx, plinthH + floorH + 1.55, -loc.d / 2 - 0.04);
      group.add(tWin);

      const hBar = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.08, 0.18), frameWhiteMat);
      hBar.position.set(wx, plinthH + floorH + 1.98, -loc.d / 2 - 0.05);
      group.add(hBar);
      for (const mx of [-1.1, 0, 1.1]) {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.18, 0.18), frameWhiteMat);
        vBar.position.set(wx + mx, plinthH + floorH + 1.55, -loc.d / 2 - 0.05);
        group.add(vBar);
      }
    }
    // North center roll-up shutter + concrete steps
    const northShutter = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.6, 0.16), shutterMat);
    northShutter.position.set(0, plinthH + 1.3, -loc.d / 2 - 0.02);
    group.add(northShutter);
    const northStep = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 0.8), greyBeamMat);
    northStep.position.set(0, 0.11, -loc.d / 2 - 0.65);
    group.add(northStep);

    // North center Coral-Peach Projecting Glass Bay Window (2nd floor)
    const coralMat = new THREE.MeshStandardMaterial({ color: '#e69478', roughness: 0.58 });
    const bayZ = -loc.d / 2 - 0.58;
    const coralTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.85, 1.35), coralMat);
    coralTop.position.set(0, plinthH + headBodyH - 0.35, bayZ);
    coralTop.castShadow = true;
    group.add(coralTop);
    const coralBot = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.36, 1.35), coralMat);
    coralBot.position.set(0, plinthH + floorH + 0.18, bayZ);
    coralBot.castShadow = true;
    group.add(coralBot);
    const bayGlass = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.02, 1.18), mintWinMat);
    bayGlass.position.set(0, plinthH + floorH + 1.38, bayZ + 0.04);
    group.add(bayGlass);
    const bayHBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.09, 1.24), frameWhiteMat);
    bayHBar.position.set(0, plinthH + floorH + 1.65, bayZ + 0.04);
    group.add(bayHBar);
    for (const bx of [-2.04, -0.68, 0.68, 2.04]) {
      const bayVBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.04, 1.24), frameWhiteMat);
      bayVBar.position.set(bx, plinthH + floorH + 1.38, bayZ + 0.04);
      group.add(bayVBar);
    }

    // East (+X) windows of Head Block
    for (const wz of [headZ - 2.65, headZ + 2.65]) {
      const eWin1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.8, 2.4), grilleMat);
      eWin1.position.set(loc.w / 2 + 0.04, plinthH + 1.68, wz);
      group.add(eWin1);
      const eWin2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.0, 2.4), mintWinMat);
      eWin2.position.set(loc.w / 2 + 0.04, plinthH + floorH + 1.55, wz);
      group.add(eWin2);
    }

    // Head Block Slanted Overhanging Mono-Pitch Roof (high West -X, sloping down East +X, wide vented soffit & black struts)
    const hRx1 = -loc.w / 2 - 1.65;
    const hRx2 = loc.w / 2 + 1.2;
    const hRyHigh = 2.85;
    const hRyLow = 0.65;

    const headClereShape = new THREE.Shape();
    headClereShape.moveTo(-loc.w / 2, 0);
    headClereShape.lineTo(loc.w / 2, 0);
    headClereShape.lineTo(loc.w / 2, hRyLow + 0.15);
    headClereShape.lineTo(-loc.w / 2, hRyHigh - 0.18);
    headClereShape.closePath();
    const headClereGeo = new THREE.ExtrudeGeometry(headClereShape, {
      depth: headD - 0.2,
      bevelEnabled: false,
    });
    headClereGeo.translate(0, 0, -(headD - 0.2) / 2);
    const clereMat = new THREE.MeshStandardMaterial({ color: '#44352f', roughness: 0.85 });
    const headClereMesh = new THREE.Mesh(headClereGeo, clereMat);
    headClereMesh.position.set(0, plinthH + headBodyH, headZ);
    headClereMesh.castShadow = true;
    group.add(headClereMesh);

    const makeHeadRoofLayer = (
      yOffBot: number,
      yOffTop: number,
      extD: number,
      xInset: number,
      mat: THREE.Material
    ) => {
      const s = new THREE.Shape();
      s.moveTo(hRx1 + xInset, hRyHigh + yOffBot);
      s.lineTo(hRx2 - xInset, hRyLow + yOffBot);
      s.lineTo(hRx2 - xInset, hRyLow + yOffTop);
      s.lineTo(hRx1 + xInset, hRyHigh + yOffTop);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: extD, bevelEnabled: false });
      geo.translate(0, 0, -extD / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, plinthH + headBodyH, headZ);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };

    const ventedSoffitMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.ventedSoffitTex,
      roughness: 0.72,
    });
    group.add(makeHeadRoofLayer(0, 0.24, headD + 2.8, 0.08, ventedSoffitMat));
    group.add(makeHeadRoofLayer(0.24, 0.52, headD + 3.05, 0, redFasciaMat));
    group.add(makeHeadRoofLayer(0.52, 0.62, headD + 2.76, 0.12, metalDeckMat));

    // Black diagonal steel struts under West (-X) and North (-Z) wide roof overhang (matching Photo 1)
    const strutMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.7 });
    for (const sz of [headZ - 4.2, headZ - 1.4, headZ + 1.4, headZ + 4.2]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.85, 6), strutMat);
      strut.position.set(-loc.w / 2 - 0.65, plinthH + headBodyH + 2.05, sz);
      strut.rotation.z = -0.78;
      group.add(strut);
    }
    for (const sx of [-6.5, -3.5, 3.5, 6.5]) {
      const slopeFrac = (sx - hRx1) / (hRx2 - hRx1);
      const localRoofY = THREE.MathUtils.lerp(hRyHigh, hRyLow, slopeFrac);
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.65, 6), strutMat);
      strut.position.set(sx, plinthH + headBodyH + localRoofY - 0.58, -loc.d / 2 - 0.62);
      strut.rotation.x = 0.75;
      group.add(strut);
    }

    // Solar panel arrays on North Head Block mono-pitch roof (2 columns x 3 rows matching aerial photo)
    const solarPanelMat10 = new THREE.MeshStandardMaterial({
      map: ctx.textures.solarTex,
      roughness: 0.22,
      metalness: 0.65,
    });
    const headSlopeAng = Math.atan2(hRyLow - hRyHigh, (hRx2 - 0.12) - (hRx1 + 0.12));
    for (const sx of [-4.2, 3.2]) {
      const t = (sx - (hRx1 + 0.12)) / ((hRx2 - 0.12) - (hRx1 + 0.12));
      const sy = plinthH + headBodyH + THREE.MathUtils.lerp(hRyHigh, hRyLow, t) + 0.62 + 0.1;
      for (let row = 0; row < 3; row++) {
        const sz = headZ - 3.6 + row * 3.6;
        const panel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 3.15), solarPanelMat10);
        panel.position.set(sx, sy, sz);
        panel.rotation.z = headSlopeAng;
        panel.castShadow = true;
        group.add(panel);
      }
    }

    // =========================================================================
    // SECTION B: SOUTH 2-STORY STEEL-TRUSS WORKSHOP WING (z = -3.5 .. +14.5)
    // =========================================================================
    const wingD = 18.0;
    const wingW = 19.4;
    const wingX = 0.3; // Subtle setback on West face relative to Head Block (matching Photo 2)
    const wingZ = headZ + headD / 2 + wingD / 2; // +5.5 (spans -3.5 .. +14.5)
    const wingF1H = 3.05;
    const wingF2H = 2.05;
    const wingBodyH = wingF1H + wingF2H; // 5.1

    const wingBody = new THREE.Mesh(new THREE.BoxGeometry(wingW, wingBodyH, wingD), wallMat);
    wingBody.position.set(wingX, plinthH + wingBodyH / 2, wingZ);
    wingBody.castShadow = true;
    wingBody.receiveShadow = true;
    group.add(wingBody);

    // Light-grey horizontal concrete mid-beam & top beam along workshop wing
    const wingMidBeam = new THREE.Mesh(
      new THREE.BoxGeometry(wingW + 0.3, 0.32, wingD + 0.15),
      greyBeamMat
    );
    wingMidBeam.position.set(wingX, plinthH + wingF1H, wingZ);
    group.add(wingMidBeam);

    // Green-painted concrete dado trim along bottom of South bays
    const dadoGreenMat = new THREE.MeshStandardMaterial({ color: '#3b7a46', roughness: 0.8 });
    const dadoStrip = new THREE.Mesh(new THREE.BoxGeometry(wingW + 0.16, 0.55, 7.6), dadoGreenMat);
    dadoStrip.position.set(wingX, plinthH + 0.275, wingZ + 5.2);
    group.add(dadoStrip);

    // 6 Grey concrete structural pilasters dividing the 18m wing into 5 regular 3.6m bays
    const bayZs = [-3.35, 0.2, 3.75, 7.3, 10.85, 14.35];
    const westWallX = wingX - wingW / 2; // -9.4
    const eastWallX = wingX + wingW / 2; // +10.0
    for (const pz of bayZs) {
      for (const px of [westWallX - 0.08, eastWallX + 0.08]) {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.36, wingBodyH + 0.1, 0.38), greyBeamMat);
        pilaster.position.set(px, plinthH + wingBodyH / 2, pz);
        pilaster.castShadow = true;
        group.add(pilaster);
      }
    }

    // Clerestory 2nd-floor window ribbon across bays (beige/cream-tinted curtains)
    const clereWinMat = new THREE.MeshStandardMaterial({
      color: '#9e9788',
      emissive: new THREE.Color('#ffd275'),
      emissiveIntensity: 0,
      roughness: 0.22,
      metalness: 0.32,
    });
    ctx.windowMaterials.push(clereWinMat);

    const breezeMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.breezeBlockTex,
      roughness: 0.85,
    });

    const bayCenters = [-1.57, 1.97, 5.52, 9.07, 12.6];
    bayCenters.forEach((bz, idx) => {
      // 2nd-floor clerestory window on West & East (skip West Bay 2 where signboard mounts)
      if (idx !== 2) {
        const wClere = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.38, 2.95), clereWinMat);
        wClere.position.set(westWallX - 0.04, plinthH + wingF1H + 1.05, bz);
        group.add(wClere);
      }
      const eClere = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.38, 2.95), clereWinMat);
      eClere.position.set(eastWallX + 0.04, plinthH + wingF1H + 1.05, bz);
      group.add(eClere);

      // Ground floor West (-X) bays matching Photo 2
      if (idx <= 1) {
        // Horizontal strip windows with vertical security bars
        const gStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.38, 2.95), grilleMat);
        gStrip.position.set(westWallX - 0.04, plinthH + 1.72, bz);
        group.add(gStrip);
      } else if (idx === 2) {
        // Center Workshop Entrance: Terracotta/orange double door + small overhanging steel canopy
        const doorMat = new THREE.MeshStandardMaterial({ color: '#d97a4a', roughness: 0.52 });
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.45, 2.05), doorMat);
        door.position.set(westWallX - 0.03, plinthH + 1.225, bz);
        group.add(door);

        const doorCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 2.75), strutMat);
        doorCanopy.position.set(westWallX - 0.56, plinthH + 2.68, bz);
        doorCanopy.rotation.z = 0.12;
        doorCanopy.castShadow = true;
        group.add(doorCanopy);

        // Prominent Black & Gold Signboard ("ก่อสร้าง - โยธา / CONSTRUCTION & CIVIL") above door
        const signBack = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 1.25, 3.05),
          new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.45 })
        );
        signBack.position.set(westWallX - 0.14, plinthH + wingF1H + 0.95, bz);
        signBack.castShadow = true;
        group.add(signBack);

        const csSignMat = new THREE.MeshStandardMaterial({
          map: ctx.textures.constructionSignTex,
          emissiveMap: ctx.textures.constructionSignTex,
          emissive: new THREE.Color('#fde68a'),
          emissiveIntensity: 0.12,
          roughness: 0.35,
        });
        ctx.shrineGlowMaterials.push(csSignMat);
        const signFace = new THREE.Mesh(new THREE.PlaneGeometry(2.96, 1.18), csSignMat);
        signFace.rotation.y = -Math.PI / 2;
        signFace.position.set(westWallX - 0.21, plinthH + wingF1H + 0.95, bz);
        group.add(signFace);
      } else {
        // Breeze-block ventilation walls in South bays 4 & 5
        const bbWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 2.95), breezeMat);
        bbWall.position.set(westWallX - 0.04, plinthH + 1.75, bz);
        group.add(bbWall);
      }

      // East (+X) ground-floor breeze-block & grille mix
      const eGround = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 1.75, 2.95),
        idx >= 3 ? breezeMat : grilleMat
      );
      eGround.position.set(eastWallX + 0.04, plinthH + 1.72, bz);
      group.add(eGround);
    });

    // AC condensers along Workshop Wing West wall (matching Photo 2)
    addAcUnit(westWallX - 0.22, plinthH + 2.48, -1.6, -1);
    addAcUnit(westWallX - 0.22, plinthH + 2.48, 2.8, -1);
    addAcUnit(westWallX - 0.22, plinthH + 2.48, 3.7, -1);
    addAcUnit(westWallX - 0.22, plinthH + 2.48, 7.6, -1);

    // 3 Student Table-and-Bench Sets along the Workshop Apron (matching Photo 2)
    const benchWoodMat = new THREE.MeshStandardMaterial({ color: '#9c7853', roughness: 0.78 });
    const benchLegMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55, metalness: 0.5 });
    for (const tz of [-1.8, 0.2, 2.2]) {
      const tblTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 1.45), benchWoodMat);
      tblTop.position.set(westWallX - 0.85, plinthH + 0.72, tz);
      tblTop.castShadow = true;
      group.add(tblTop);
      const seatTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 1.45), benchWoodMat);
      seatTop.position.set(westWallX - 1.35, plinthH + 0.44, tz);
      seatTop.castShadow = true;
      group.add(seatTop);
      for (const lz of [-0.58, 0.58]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.06), benchLegMat);
        leg.position.set(westWallX - 1.05, plinthH + 0.34, tz + lz);
        group.add(leg);
      }
    }

    // South (+Z) end wall windows
    for (const sx of [-4.8, 0, 5.2]) {
      const sWin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.65, 0.14), breezeMat);
      sWin.position.set(wingX + sx, plinthH + 1.65, wingZ + wingD / 2 + 0.04);
      group.add(sWin);
    }

    // Cantilevered Steel-Truss Workshop Roof (dark slate-blue underside + silver deck + red fascia)
    const wLeftX = westWallX - 2.45; // -11.85 (wide overhang out toward campus street!)
    const wRidgeX = wingX + 0.5;
    const wRightX = eastWallX + 0.95; // +10.95
    const wEaveY = plinthH + wingBodyH - 0.18; // ~5.34
    const wRidgeY = plinthH + wingBodyH + 1.35; // ~6.87

    // Dark gable end fill under pitched roof
    const wGableShape = new THREE.Shape();
    wGableShape.moveTo(westWallX, wingBodyH);
    wGableShape.lineTo(wRidgeX, wingBodyH + 1.35);
    wGableShape.lineTo(eastWallX, wingBodyH);
    wGableShape.closePath();
    const wGableGeo = new THREE.ExtrudeGeometry(wGableShape, {
      depth: wingD - 0.2,
      bevelEnabled: false,
    });
    wGableGeo.translate(0, 0, -(wingD - 0.2) / 2);
    const wGableMesh = new THREE.Mesh(wGableGeo, clereMat);
    wGableMesh.position.set(0, plinthH, wingZ);
    group.add(wGableMesh);

    const makeWingRoofLayer = (
      yOffBot: number,
      yOffTop: number,
      extD: number,
      xPad: number,
      mat: THREE.Material
    ) => {
      const s = new THREE.Shape();
      s.moveTo(wLeftX - xPad, wEaveY + yOffBot);
      s.lineTo(wRidgeX, wRidgeY + yOffBot);
      s.lineTo(wRightX + xPad, wEaveY + 0.25 + yOffBot);
      s.lineTo(wRightX + xPad, wEaveY + 0.25 + yOffTop);
      s.lineTo(wRidgeX, wRidgeY + yOffTop);
      s.lineTo(wLeftX - xPad, wEaveY + yOffTop);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: extD, bevelEnabled: false });
      geo.translate(0, 0, -extD / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, 0, wingZ + 0.15);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };

    const darkUndersideMat = new THREE.MeshStandardMaterial({
      color: '#253344',
      roughness: 0.65,
      metalness: 0.25,
    });
    group.add(makeWingRoofLayer(-0.08, 0.08, wingD + 0.9, 0, darkUndersideMat));
    group.add(makeWingRoofLayer(0.08, 0.28, wingD + 1.1, 0.1, redFasciaMat));
    group.add(makeWingRoofLayer(0.28, 0.36, wingD + 0.86, 0, metalDeckMat));

    // Solar panel arrays on East slope of Building 10 South Workshop Wing (2 columns x 5 rows matching aerial photo)
    const wingEastDx = wRightX - wRidgeX;
    const wingEastDy = (wEaveY + 0.25 + 0.36) - (wRidgeY + 0.36);
    const wingEastAng = Math.atan2(wingEastDy, wingEastDx);
    for (const sx of [3.55, 7.55]) {
      const t = (sx - wRidgeX) / wingEastDx;
      const sy = wRidgeY + 0.36 + t * wingEastDy + 0.1;
      for (let row = 0; row < 5; row++) {
        const sz = wingZ - 6.8 + row * 3.4;
        const panel = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.12, 3.0), solarPanelMat10);
        panel.position.set(sx, sy, sz);
        panel.rotation.z = wingEastAng;
        panel.castShadow = true;
        group.add(panel);
      }
    }

    // 6 Exposed Triangular Steel Space-Frame Trusses under the West Cantilever (matching Photo 2)
    const trussSteelMat = new THREE.MeshStandardMaterial({
      color: '#6b7280',
      roughness: 0.45,
      metalness: 0.65,
    });
    const trussSpan = westWallX - wLeftX; // ~2.45m cantilever
    const slopeAngle = Math.atan2(wRidgeY - wEaveY, wRidgeX - wLeftX);
    const trussRise = Math.tan(slopeAngle) * trussSpan;

    for (const tz of bayZs) {
      const trussGroup = new THREE.Group();
      trussGroup.position.set(0, 0, tz);

      // Horizontal bottom tie chord
      const botChord = new THREE.Mesh(new THREE.BoxGeometry(trussSpan, 0.08, 0.08), trussSteelMat);
      botChord.position.set((westWallX + wLeftX) / 2, wEaveY - 0.18, 0);
      trussGroup.add(botChord);

      // Vertical inner post along pilaster
      const vPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, trussRise + 0.2, 0.08), trussSteelMat);
      vPost.position.set(westWallX - 0.06, wEaveY - 0.18 + (trussRise + 0.2) / 2, 0);
      trussGroup.add(vPost);

      // Diagonal web members
      for (const [dx, dLen, dAng] of [
        [wLeftX + trussSpan * 0.32, 0.68, 0.55],
        [wLeftX + trussSpan * 0.66, 0.95, -0.68],
      ] as [number, number, number][]) {
        const diag = new THREE.Mesh(new THREE.BoxGeometry(0.055, dLen, 0.055), trussSteelMat);
        diag.position.set(dx, wEaveY + 0.02, 0);
        diag.rotation.z = dAng;
        trussGroup.add(diag);
      }

      // Angled wall knee-brace strut supporting cantilever
      const kneeBrace = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 6), trussSteelMat);
      kneeBrace.position.set(westWallX - 0.48, wEaveY - 0.58, 0);
      kneeBrace.rotation.z = -0.82;
      trussGroup.add(kneeBrace);

      group.add(trussGroup);
    }

    // Longitudinal purlin truss bar linking the 6 trusses near outer eave
    const purlinBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, wingD + 0.1), trussSteelMat);
    purlinBar.position.set(wLeftX + 0.55, wEaveY - 0.14, wingZ);
    group.add(purlinBar);

    totalHeight = plinthH + headBodyH + hRyHigh + 0.8;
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
  } else if ([11, 13].includes(loc.id)) {
    // 11, 13. แผนกวิชาเทคนิคการผลิต / ช่างกลโรงงาน: Wide industrial workshop hall with shallow gable roof, red fascia, North/South cream ventilation louvers, cantilevered West steel-truss awning & yellow-black hazard columns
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
      color: loc.roofColor,
      map: ctx.textures.roofTileTex,
      roughness: 0.46,
      metalness: 0.24,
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
      if (loc.id === 11) {
        // Building 11 aerial solar layout: 2 columns on the East slope
        const panelMat11 = new THREE.MeshStandardMaterial({
          map: ctx.textures.solarTex,
          roughness: 0.22,
          metalness: 0.65,
        });
        const eastDy = (rightEaveY + 0.26) - (ridgeH + 0.26);
        const eastAng = Math.atan2(eastDy, rightX);
        for (const sx of [3.25, 7.25]) {
          const t = sx / rightX;
          const sy = plinthH + wallH + ridgeH + 0.26 + t * eastDy + 0.1;
          for (let row = 0; row < 5; row++) {
            const sz = -8.6 + row * 4.1;
            const panel = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.12, 3.6), panelMat11);
            panel.position.set(sx, sy, sz);
            panel.rotation.z = eastAng;
            panel.castShadow = true;
            group.add(panel);
          }
        }
      } else {
        addSolarPanels(group, loc.w, loc.d, plinthH + wallH, ridgeH, ctx.textures.solarTex);
      }
    }

    totalHeight = plinthH + wallH + ridgeH + 0.8;
  } else if (loc.id === 9) {
    // 9. แผนกวิชาเทคนิคอุตสาหกรรม: 1-story cream-white workshop with grey-base pilasters, ornamental circular-ring grilles,
    //    upper dark-blue clerestory windows, cantilevered beige/yellow triangular steel-truss awning, SW corner rack & red-white curb
    const plinthH = 0.26;
    const wallH = 3.95;
    const bodyW = loc.w - 2.0; // 12.0
    const bodyX = 0.5; // West wall at -5.5 (world x = 5.0), East wall at +6.5
    const westWallX = bodyX - bodyW / 2; // -5.5
    const eastWallX = bodyX + bodyW / 2; // +6.5

    const creamWallMat = new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.78 });
    const greyBaseMat = new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.82 });
    const apronMat = new THREE.MeshStandardMaterial({ color: '#c4bfb4', roughness: 0.88 });
    const curbRedMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.75 });
    const curbWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.75 });

    // Concrete workshop slab + West walkway apron
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.6, plinthH, loc.d + 0.4), plinthMat);
    plinth.position.set(bodyX, plinthH / 2, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const westApron = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, loc.d + 0.4), apronMat);
    westApron.position.set(westWallX - 1.3, 0.05, 0);
    westApron.receiveShadow = true;
    group.add(westApron);

    // SW Corner raised sidewalk pad & red-and-white painted street curb curving into the 9-12 road
    const swPadW = 2.8;
    const swPadD = 3.0;
    const swPad = new THREE.Mesh(new THREE.BoxGeometry(swPadW, 0.22, swPadD), apronMat);
    swPad.position.set(westWallX - 1.1, 0.11, loc.d / 2 - swPadD / 2);
    swPad.receiveShadow = true;
    group.add(swPad);

    for (let i = 0; i < 4; i++) {
      const segD = swPadD / 4;
      const wC = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.2, segD - 0.04),
        i % 2 === 0 ? curbRedMat : curbWhiteMat
      );
      wC.position.set(westWallX - 2.52, 0.1, loc.d / 2 - swPadD + (i + 0.5) * segD);
      group.add(wC);
    }
    for (let i = 0; i < 6; i++) {
      const segW = 4.2 / 6;
      const sC = new THREE.Mesh(
        new THREE.BoxGeometry(segW - 0.04, 0.2, 0.22),
        i % 2 === 0 ? curbWhiteMat : curbRedMat
      );
      sC.position.set(westWallX - 2.4 + (i + 0.5) * segW, 0.1, loc.d / 2 + 0.06);
      group.add(sC);
    }

    // Main 1-story cream-white body
    const body = new THREE.Mesh(new THREE.BoxGeometry(bodyW, wallH, loc.d), creamWallMat);
    body.position.set(bodyX, plinthH + wallH / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Ornamental circular-ring grille lower windows + dark-blue upper clerestory windows
    const ornateGrilleMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.ornateCircleGrilleTex,
      emissiveMap: ctx.textures.ornateCircleGrilleTex,
      emissive: new THREE.Color('#ffd275'),
      emissiveIntensity: 0.05,
      roughness: 0.32,
      metalness: 0.3,
    });
    ctx.windowMaterials.push(ornateGrilleMat);

    const clereMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.blueCurtainGlassTex,
      emissiveMap: ctx.textures.blueCurtainGlassTex,
      emissive: new THREE.Color('#93c5fd'),
      emissiveIntensity: 0.04,
      roughness: 0.22,
      metalness: 0.35,
    });
    ctx.windowMaterials.push(clereMat);

    const bayCount = 8;
    const baySpan = (loc.d - 0.8) / bayCount;
    for (let i = 0; i <= bayCount; i++) {
      const pz = -loc.d / 2 + 0.4 + i * baySpan;
      // Pilasters with charcoal-grey painted lower bases along West & East
      for (const px of [westWallX - 0.06, eastWallX + 0.06]) {
        const pilBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.18, 0.38), greyBaseMat);
        pilBase.position.set(px, plinthH + 0.59, pz);
        pilBase.castShadow = true;
        group.add(pilBase);

        const pilTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, wallH - 1.18, 0.34), creamWallMat);
        pilTop.position.set(px, plinthH + 1.18 + (wallH - 1.18) / 2, pz);
        pilTop.castShadow = true;
        group.add(pilTop);
      }

      if (i < bayCount) {
        const bz = pz + baySpan / 2;
        for (const [wx, rot] of [
          [westWallX - 0.03, 0],
          [eastWallX + 0.03, 0],
        ] as [number, number][]) {
          void rot;
          const lowGrille = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.24, baySpan - 0.62), ornateGrilleMat);
          lowGrille.position.set(wx, plinthH + 1.56, bz);
          group.add(lowGrille);

          const upClere = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, baySpan - 0.62), clereMat);
          upClere.position.set(wx, plinthH + 3.06, bz);
          group.add(upClere);
        }
      }
    }

    // North (-Z) & South (+Z) end walls: upper clerestory + lower grille windows
    const breezeMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.breezeBlockTex,
      roughness: 0.85,
    });
    for (const sz of [-1, 1]) {
      for (const bx of [-2.8, 0.6, 3.8]) {
        const endGrille = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.15, 0.14), breezeMat);
        endGrille.position.set(bx, plinthH + 1.65, sz * (loc.d / 2 + 0.03));
        group.add(endGrille);

        const endClere = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 0.14), clereMat);
        endClere.position.set(bx, plinthH + 3.05, sz * (loc.d / 2 + 0.03));
        group.add(endClere);
      }
    }

    // SW Corner 3-Tier Stepped Steel Rack + Leaning Glass Sheets (matching photo)
    const rackSteelMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.45, metalness: 0.65 });
    const rackZ = loc.d / 2 - 1.15;
    for (let tier = 0; tier < 3; tier++) {
      const stepShelf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 1.8), rackSteelMat);
      stepShelf.position.set(westWallX - 1.55 + tier * 0.48, 0.48 + tier * 0.38, rackZ);
      stepShelf.castShadow = true;
      group.add(stepShelf);
    }
    for (const rz of [rackZ - 0.82, rackZ + 0.82]) {
      const rFrame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.1, 0.05), rackSteelMat);
      rFrame.position.set(westWallX - 1.05, 0.78, rz);
      group.add(rFrame);
    }

    // Blue Signboard ("ศูนย์ทดสอบมาตรฐานฝีมือแรงงาน") near NW corner
    const wSignMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.weldingSignTex,
      emissiveMap: ctx.textures.weldingSignTex,
      emissive: new THREE.Color('#93c5fd'),
      emissiveIntensity: 0.06,
      roughness: 0.4,
    });
    ctx.shrineGlowMaterials.push(wSignMat);
    const wSign = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 3.0), wSignMat);
    wSign.position.set(westWallX - 0.18, plinthH + 2.45, -loc.d / 2 + 2.4);
    group.add(wSign);

    // Cantilevered Sloping Corrugated Roof + Exposed Beige/Yellow Triangular Steel Trusses
    const westEaveX = westWallX - 2.9; // -8.4 (projects cleanly past Building 12's Floor 2 slab, matching photo!)
    const eastEaveX = eastWallX + 0.75; // +7.25
    const ridgeX = bodyX + 0.6;
    const roofBaseY = plinthH + wallH; // 4.21
    const westEaveY = -0.58;
    const ridgeY = 0.72;
    const eastEaveY = -0.15;

    const rShape = new THREE.Shape();
    rShape.moveTo(westEaveX, westEaveY);
    rShape.lineTo(ridgeX, ridgeY);
    rShape.lineTo(eastEaveX, eastEaveY);
    rShape.lineTo(eastEaveX, eastEaveY + 0.18);
    rShape.lineTo(ridgeX, ridgeY + 0.18);
    rShape.lineTo(westEaveX, westEaveY + 0.18);
    rShape.closePath();

    const rDepth = loc.d + 0.3;
    const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: rDepth, bevelEnabled: false });
    rGeo.translate(0, 0, -rDepth / 2);

    const darkCorrugatedMat = new THREE.MeshStandardMaterial({
      color: loc.roofColor,
      map: ctx.textures.roofTileTex,
      roughness: 0.46,
      metalness: 0.24,
    });
    const rMesh = new THREE.Mesh(rGeo, darkCorrugatedMat);
    rMesh.position.y = roofBaseY;
    rMesh.castShadow = true;
    rMesh.receiveShadow = true;
    group.add(rMesh);

    // Solar panel arrays matching aerial photo: 1 column on upper West slope + 2 columns along East slope
    if (loc.hasSolar) {
      const panelMat9 = new THREE.MeshStandardMaterial({
        map: ctx.textures.solarTex,
        roughness: 0.22,
        metalness: 0.65,
      });
      const westSlopeDx = ridgeX - westEaveX;
      const westSlopeDy = ridgeY - westEaveY;
      const westSlopeAng = Math.atan2(westSlopeDy, westSlopeDx);
      const eastSlopeDx = eastEaveX - ridgeX;
      const eastSlopeDy = eastEaveY - ridgeY;
      const eastSlopeAng = Math.atan2(eastSlopeDy, eastSlopeDx);

      // West slope upper half (1 column x 4 panels)
      const wx = -3.35;
      const wt = (wx - westEaveX) / westSlopeDx;
      const wy = roofBaseY + westEaveY + 0.18 + wt * westSlopeDy + 0.1;
      for (let row = 0; row < 4; row++) {
        const wz = -14.2 + row * 4.2;
        const panel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 3.75), panelMat9);
        panel.position.set(wx, wy, wz);
        panel.rotation.z = westSlopeAng;
        panel.castShadow = true;
        group.add(panel);
      }

      // East slope (2 columns x 6 panels)
      for (const ex of [2.65, 5.25]) {
        const et = (ex - ridgeX) / eastSlopeDx;
        const ey = roofBaseY + ridgeY + 0.18 + et * eastSlopeDy + 0.1;
        for (let row = 0; row < 6; row++) {
          const ez = -14.4 + row * 4.55;
          const panel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 4.05), panelMat9);
          panel.position.set(ex, ey, ez);
          panel.rotation.z = eastSlopeAng;
          panel.castShadow = true;
          group.add(panel);
        }
      }
    }

    // Exposed Beige/Yellow Triangular Steel Space-Frame Trusses under the 2.9m West Cantilever
    const trussOchreMat = new THREE.MeshStandardMaterial({
      color: '#b8a06a',
      roughness: 0.48,
      metalness: 0.55,
    });
    const trussSpan = westWallX - westEaveX; // 2.9
    const trussSlope = (ridgeY - westEaveY) / (ridgeX - westEaveX);
    const trussInnerTopY = westEaveY + trussSlope * trussSpan;

    for (let i = 0; i <= bayCount; i++) {
      const tz = -loc.d / 2 + 0.4 + i * baySpan;
      const tGrp = new THREE.Group();
      tGrp.position.set(0, roofBaseY, tz);

      // Horizontal bottom tie chord
      const botChord = new THREE.Mesh(new THREE.BoxGeometry(trussSpan, 0.08, 0.08), trussOchreMat);
      botChord.position.set(westEaveX + trussSpan / 2, westEaveY - 0.12, 0);
      tGrp.add(botChord);

      // Vertical post against pilaster
      const vH = trussInnerTopY - (westEaveY - 0.12);
      const vPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, vH, 0.08), trussOchreMat);
      vPost.position.set(westWallX - 0.05, westEaveY - 0.12 + vH / 2, 0);
      tGrp.add(vPost);

      // Diagonal web members forming crisp triangular trusses
      for (const [dx, dLen, dAng] of [
        [westEaveX + trussSpan * 0.28, 0.42, 0.65],
        [westEaveX + trussSpan * 0.52, 0.56, -0.68],
        [westEaveX + trussSpan * 0.78, 0.72, 0.62],
      ] as [number, number, number][]) {
        const diag = new THREE.Mesh(new THREE.BoxGeometry(0.055, dLen, 0.055), trussOchreMat);
        diag.position.set(dx, westEaveY + 0.06, 0);
        diag.rotation.z = dAng;
        tGrp.add(diag);
      }

      group.add(tGrp);
    }

    // Longitudinal purlin tie bars beneath the West steel-truss overhang
    for (const px of [westEaveX + 0.55, westWallX - 0.95]) {
      const purlin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, rDepth - 0.2), trussOchreMat);
      purlin.position.set(px, roofBaseY + westEaveY - 0.06, 0);
      group.add(purlin);
    }

    totalHeight = roofBaseY + ridgeY + 0.7;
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

    // Flat weathered concrete slab roof with raised perimeter parapet & service housings (matching aerial photo)
    const flatRoofDeckMat4 = new THREE.MeshStandardMaterial({
      color: '#d8d4ca',
      map: ctx.textures.weatheredConcreteRoofTex,
      roughness: 0.9,
      metalness: 0.02,
    });
    const flatDeck4 = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w + 0.7, 0.18, loc.d + 0.1),
      flatRoofDeckMat4
    );
    flatDeck4.position.set(0, plinthH + bodyH + 0.08, 0);
    flatDeck4.receiveShadow = true;
    group.add(flatDeck4);

    const parapetH4 = 0.44;
    for (const sx of [-1, 1]) {
      const pSide = new THREE.Mesh(new THREE.BoxGeometry(0.28, parapetH4, loc.d + 0.4), creamSlabMat);
      pSide.position.set(sx * ((loc.w + 0.9) / 2), plinthH + bodyH + parapetH4 / 2, 0);
      pSide.castShadow = true;
      group.add(pSide);
    }
    for (const sz of [-1, 1]) {
      const pEnd = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 1.15, parapetH4, 0.28), creamSlabMat);
      pEnd.position.set(0, plinthH + bodyH + parapetH4 / 2, sz * ((loc.d + 0.25) / 2));
      pEnd.castShadow = true;
      group.add(pEnd);
    }
    for (const rtz of [-7.5, 6.8]) {
      const serviceBox = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 2.2), creamSlabMat);
      serviceBox.position.set(0.6, plinthH + bodyH + 0.42, rtz);
      serviceBox.castShadow = true;
      group.add(serviceBox);
    }

    totalHeight = plinthH + bodyH + 0.9;
  } else if (loc.id === 12) {
    // 12. อาคารพัสดุกลาง (3 stories spanning 5 bays, straddling the 9-12 road and adjoining Building 9):
    //   - North Bay 0: Open drive-through road underpass at Floor 1 while Floors 2-3 & barrel roof bridge over the road to meet Building 9
    //   - Bay 1: Open covered loading porch with recessed brown roll-up shutter, breeze-block vents, glass-block sidelights & low bins
    //   - Bays 2 & 3: Enclosed white concrete walls with breeze blocks, side door, notice board, grille window & AC condensers
    //   - South-West Corner Bay 4: Open covered corner porch with white concrete planter pedestals & green shrubs
    const plinthH = 0.36;
    const f1H = 4.05; // tall clearance for road underpass & tucking beside Building 9's awning
    const f2H = 2.95;
    const f3H = 2.95;
    const mainBodyH = f1H + f2H + f3H; // 9.95

    const whiteWallMat = new THREE.MeshStandardMaterial({ color: '#f4f3ef', roughness: 0.78 });
    const whiteTrimMat = new THREE.MeshStandardMaterial({ color: '#eceae4', roughness: 0.74 });
    const greyBaseMat = new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.8 });
    const taupeFasciaMat = new THREE.MeshStandardMaterial({
      color: '#a89f96',
      map: ctx.textures.louverSunshadeTex,
      roughness: 0.55,
      metalness: 0.25,
    });
    const angledLouverMat = new THREE.MeshStandardMaterial({
      color: '#9c9288',
      map: ctx.textures.louverSunshadeTex,
      roughness: 0.5,
      metalness: 0.35,
    });
    const railMetalMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.35, metalness: 0.75 });
    const breezeMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.breezeBlockTex,
      roughness: 0.85,
    });
    const glassBlockMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.25,
      metalness: 0.15,
    });
    const winGlassMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.multiPaneWinTex,
      emissiveMap: ctx.textures.multiPaneWinTex,
      emissive: new THREE.Color('#ffca63'),
      emissiveIntensity: 0,
      roughness: 0.2,
      metalness: 0.4,
    });
    ctx.windowMaterials.push(winGlassMat);

    const mainD = loc.d; // 24.2
    const mainW = loc.w - 0.4; // 13.6
    const westWallX = -mainW / 2 + 0.25; // -6.55
    const eastWallX = mainW / 2 - 0.25; // +6.55
    const coreW = mainW - 2.6; // 11.0 (recessed behind outer colonnade)
    const coreX = 0.65;

    // 5 uniform-scale structural bays along Z:
    //   colZs[0]..colZs[1] = Bay 0 (Road Underpass Tunnel)
    //   colZs[1]..colZs[2] = Bay 1 (Open Brown Roll-Up Shutter Loading Porch)
    //   colZs[2]..colZs[3] = Bay 2 (Enclosed Side Door + Notice Board + AC)
    //   colZs[3]..colZs[4] = Bay 3 (Enclosed Grille Window + AC)
    //   colZs[4]..colZs[5] = Bay 4 (Open SW Corner Entrance Porch)
    const colZs = [-11.9, -7.5, -2.6, 2.2, 7.0, 11.7];

    // Split ground plinths so Bay 0 underpass remains completely flat/open for the asphalt road!
    const southPlinthD = mainD / 2 + 0.3 - (colZs[1] - 0.2); // 12.4 - (-7.7) = 20.1
    const southPlinth = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.6, plinthH, southPlinthD), plinthMat);
    southPlinth.position.set(0, plinthH / 2, (colZs[1] - 0.2 + mainD / 2 + 0.3) / 2);
    southPlinth.castShadow = true;
    southPlinth.receiveShadow = true;
    group.add(southPlinth);

    // North pier strip footing on the North side of the road tunnel (adjoining Building 9, clear of road asphalt)
    const northFooting = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.4, plinthH, 0.62), plinthMat);
    northFooting.position.set(0, plinthH / 2, colZs[0]);
    northFooting.castShadow = true;
    northFooting.receiveShadow = true;
    group.add(northFooting);

    // Red-and-white street curb along West edge (from Bay 1 Southward, leaving Bay 0 road tunnel open!), return at tunnel edge, & South edge
    const curbRedMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.75 });
    const curbWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.75 });
    const westCurbSpan = mainD / 2 - colZs[1]; // 12.1 - (-7.5) = 19.6
    for (let i = 0; i < 10; i++) {
      const segLen = westCurbSpan / 10;
      const cz = colZs[1] + (i + 0.5) * segLen;
      const wCurb = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.18, segLen - 0.04),
        i % 2 === 0 ? curbRedMat : curbWhiteMat
      );
      wCurb.position.set(-mainW / 2 - 0.42, 0.09, cz);
      group.add(wCurb);
    }
    // Curb return turning East along the South side of the road underpass mouth
    for (let i = 0; i < 4; i++) {
      const segLen = 2.6 / 4;
      const cx = -mainW / 2 - 0.3 + (i + 0.5) * segLen;
      const tCurb = new THREE.Mesh(
        new THREE.BoxGeometry(segLen - 0.04, 0.18, 0.22),
        i % 2 === 0 ? curbRedMat : curbWhiteMat
      );
      tCurb.position.set(cx, 0.09, colZs[1] - 0.16);
      group.add(tCurb);
    }
    for (let i = 0; i < 8; i++) {
      const segLen = mainW / 8;
      const cx = -mainW / 2 + (i + 0.5) * segLen;
      const sCurb = new THREE.Mesh(
        new THREE.BoxGeometry(segLen - 0.04, 0.18, 0.24),
        i % 2 === 0 ? curbWhiteMat : curbRedMat
      );
      sCurb.position.set(cx, 0.09, mainD / 2 + 0.34);
      group.add(sCurb);
    }

    // Floor 1 structural core: ONLY Bays 1..4 (colZs[1] .. +10.75) so Bay 0 is a wide-open drive-through underpass!
    const f1CoreStartZ = colZs[1]; // -7.5
    const f1CoreEndZ = 10.75;
    const f1CoreD = f1CoreEndZ - f1CoreStartZ; // 18.25
    const f1CoreZ = (f1CoreStartZ + f1CoreEndZ) / 2; // +1.625
    const f1Core = new THREE.Mesh(new THREE.BoxGeometry(coreW, f1H, f1CoreD), whiteWallMat);
    f1Core.position.set(coreX, plinthH + f1H / 2, f1CoreZ);
    f1Core.castShadow = true;
    f1Core.receiveShadow = true;
    group.add(f1Core);

    // Floors 2 & 3 upper structural core: Bridges across ALL 5 bays (colZs[0] - 0.1 .. +10.75) right over the road!
    const upperCoreStartZ = colZs[0] - 0.1; // -12.0
    const upperCoreD = f1CoreEndZ - upperCoreStartZ; // 22.75
    const upperCoreZ = (upperCoreStartZ + f1CoreEndZ) / 2; // -0.625
    const upperCore = new THREE.Mesh(new THREE.BoxGeometry(coreW, f2H + f3H, upperCoreD), whiteWallMat);
    upperCore.position.set(coreX, plinthH + f1H + (f2H + f3H) / 2, upperCoreZ);
    upperCore.castShadow = true;
    upperCore.receiveShadow = true;
    group.add(upperCore);

    // Tunnel interior South wall detail (service door & breeze block facing the underpass)
    const tunnelDoor = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 2.2, 0.14),
      new THREE.MeshStandardMaterial({ color: '#785138', roughness: 0.72 })
    );
    tunnelDoor.position.set(coreX - 1.8, plinthH + 1.1, f1CoreStartZ - 0.04);
    group.add(tunnelDoor);
    const tunnelBb = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 0.12), breezeMat);
    tunnelBb.position.set(coreX + 1.4, plinthH + f1H - 0.75, f1CoreStartZ - 0.04);
    group.add(tunnelBb);

    // Full-height crisp white perimeter structural columns (north row flanks road against Building 9)
    const colXs = [westWallX, -1.6, 2.5, eastWallX];
    for (const cz of colZs) {
      for (const cx of colXs) {
        if (cx > westWallX && cx < eastWallX && cz > colZs[0] && cz < colZs[5]) continue;
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.56, mainBodyH, 0.56), whiteWallMat);
        col.position.set(cx, plinthH + mainBodyH / 2, cz);
        col.castShadow = true;
        col.receiveShadow = true;
        group.add(col);
      }
    }

    // Enclosed outer white concrete wall across Middle Bays 2 & 3 ONLY (colZs[2] .. colZs[4])
    const enclosedZLen = colZs[4] - colZs[2]; // 9.6
    const enclosedCenterZ = (colZs[2] + colZs[4]) / 2; // +2.2
    const westLowerWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, f1H + f2H, enclosedZLen),
      whiteWallMat
    );
    westLowerWall.position.set(westWallX + 0.45, plinthH + (f1H + f2H) / 2, enclosedCenterZ);
    westLowerWall.castShadow = true;
    westLowerWall.receiveShadow = true;
    group.add(westLowerWall);

    const bay0Z = (colZs[0] + colZs[1]) / 2; // -9.7 (Over road tunnel)
    const bay1Z = (colZs[1] + colZs[2]) / 2; // -5.05 (Open Roll-Up Shutter Bay)
    const bay2Z = (colZs[2] + colZs[3]) / 2; // -0.2 (Enclosed Side Door Bay)
    const bay3Z = (colZs[3] + colZs[4]) / 2; // +4.6 (Enclosed Window Bay)
    const bay4Z = (colZs[4] + colZs[5]) / 2; // +9.35 (Open SW Corner Porch)
    const bay1RecessX = coreX - coreW / 2 - 0.04; // -4.89

    // BAY 1: Recessed Brown Roll-Up Shutter + Breeze Blocks + Glass-Block Sidelight + Low Bins
    const brownShutterMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.brownShutterTex,
      roughness: 0.56,
      metalness: 0.35,
    });
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.35, 3.3), brownShutterMat);
    shutter.position.set(bay1RecessX, plinthH + 1.175, bay1Z - 0.1);
    group.add(shutter);

    const bay1Bb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 2.45), breezeMat);
    bay1Bb.position.set(bay1RecessX, plinthH + f1H - 0.68, bay1Z - 0.45);
    group.add(bay1Bb);

    const bay1Gb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 0.44), glassBlockMat);
    bay1Gb.position.set(bay1RecessX, plinthH + f1H - 0.68, bay1Z + 1.25);
    group.add(bay1Gb);

    for (let k = 0; k < 4; k++) {
      const bin = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.72), greyBaseMat);
      bin.position.set(bay1RecessX - 0.42, plinthH + 0.36, bay1Z - 1.2 + k * 0.8);
      bin.castShadow = true;
      group.add(bin);
    }

    // BAY 2: Recessed niche, wood entrance door, notice board & 2 AC units
    const doorWoodMat = new THREE.MeshStandardMaterial({ color: '#85583a', roughness: 0.72 });
    const sideDoor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.25, 1.05), doorWoodMat);
    sideDoor.position.set(westWallX + 0.24, plinthH + 1.125, bay2Z + 0.85);
    group.add(sideDoor);

    const noticeBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.82, 0.98),
      new THREE.MeshStandardMaterial({ color: '#b48a5a', roughness: 0.75 })
    );
    noticeBoard.position.set(westWallX + 0.24, plinthH + 1.55, bay2Z + 1.7);
    group.add(noticeBoard);

    const acWhiteMat = new THREE.MeshStandardMaterial({ color: '#e8edf2', roughness: 0.55 });
    for (const az of [bay2Z + 1.55, bay2Z + 2.25]) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.46, 0.62), acWhiteMat);
      ac.position.set(westWallX + 0.1, plinthH + 2.95, az);
      group.add(ac);
    }

    // BAY 3: Ground window + 2 AC condensers
    const wWin3 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 2.3), winGlassMat);
    wWin3.position.set(westWallX + 0.24, plinthH + 1.42, bay3Z);
    group.add(wWin3);

    for (const az of [bay3Z - 0.85, bay3Z - 0.15]) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.46, 0.62), acWhiteMat);
      ac.position.set(westWallX + 0.1, plinthH + 2.95, az);
      group.add(ac);
    }

    // Upper breeze-block vents & vertical glass-block sidelights on Bays 2, 3, and open Bay 4
    for (const bz of [bay2Z, bay3Z, bay4Z]) {
      const bbX = bz > colZs[4] ? bay1RecessX : westWallX + 0.25;
      const bb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 2.25), breezeMat);
      bb.position.set(bbX, plinthH + f1H - 0.78, bz);
      group.add(bb);

      for (const gz of [bz - 1.42, bz + 1.42]) {
        const gb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.3), glassBlockMat);
        gb.position.set(bbX, plinthH + f1H - 0.78, gz);
        group.add(gb);
      }
    }

    // BAY 4 (SW Open Corner Porch): Recessed glass entrance door + white planter pedestals with green shrubs
    const porchGlass = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 2.95), winGlassMat);
    porchGlass.position.set(bay1RecessX, plinthH + 1.15, bay4Z);
    group.add(porchGlass);

    const shrubMat = new THREE.MeshStandardMaterial({ color: '#3b8236', roughness: 0.85, flatShading: true });
    for (const [px, pz] of [
      [westWallX - 0.48, colZs[5]],
      [westWallX, colZs[5] + 0.48],
      [eastWallX, colZs[5] + 0.48],
      [westWallX - 0.45, colZs[4]],
      [westWallX - 0.45, colZs[3]],
    ] as [number, number][]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 0.6), whiteTrimMat);
      box.position.set(px, plinthH + 0.21, pz);
      box.castShadow = true;
      group.add(box);
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 0), shrubMat);
      bush.position.set(px, plinthH + 0.54, pz);
      group.add(bush);
    }

    // South (+Z) face breeze-blocks & ground windows
    for (const sx of [-3.9, 0.45, 4.5]) {
      const sBb = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 0.12), breezeMat);
      sBb.position.set(sx, plinthH + f1H - 0.78, f1CoreEndZ + 0.04);
      group.add(sBb);
      const sWin1 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.95, 0.14), winGlassMat);
      sWin1.position.set(sx, plinthH + 1.1, f1CoreEndZ + 0.04);
      group.add(sWin1);
    }

    // FLOOR 2: Continuous crisp white projecting floor slab bridging over the road + tall windows across ALL 5 bays
    const f2SlabWest = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.34, mainD + 0.2), whiteTrimMat);
    f2SlabWest.position.set(westWallX - 0.18, plinthH + f1H, 0);
    f2SlabWest.castShadow = true;
    group.add(f2SlabWest);

    const f2SlabSouth = new THREE.Mesh(new THREE.BoxGeometry(mainW + 0.35, 0.34, 1.45), whiteTrimMat);
    f2SlabSouth.position.set(0, plinthH + f1H, colZs[5] + 0.1);
    f2SlabSouth.castShadow = true;
    group.add(f2SlabSouth);

    const f2CornerBalcW = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.82, 4.5), whiteWallMat);
    f2CornerBalcW.position.set(westWallX - 0.78, plinthH + f1H + 0.45, bay4Z);
    f2CornerBalcW.castShadow = true;
    group.add(f2CornerBalcW);

    const f2CornerBalcS = new THREE.Mesh(new THREE.BoxGeometry(mainW + 0.3, 0.82, 0.22), whiteWallMat);
    f2CornerBalcS.position.set(0, plinthH + f1H + 0.45, colZs[5] + 0.7);
    f2CornerBalcS.castShadow = true;
    group.add(f2CornerBalcS);

    for (const wz of [bay0Z, bay1Z, bay2Z, bay3Z, bay4Z]) {
      const f2WinX = wz < colZs[2] || wz > colZs[4] ? bay1RecessX : westWallX + 0.25;
      const f2W = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 3.3), winGlassMat);
      f2W.position.set(f2WinX, plinthH + f1H + 1.42, wz);
      group.add(f2W);
    }
    for (const sx of [-3.9, 0.45, 4.5]) {
      const f2S = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.65, 0.14), winGlassMat);
      f2S.position.set(sx, plinthH + f1H + 1.35, f1CoreEndZ + 0.04);
      group.add(f2S);
    }

    // East (+X) windows on Floor 1 (Bays 1-4) & Floor 2 (Bays 0-4)
    for (const ez of [bay0Z, bay1Z, bay2Z, bay3Z, bay4Z]) {
      if (ez > colZs[1]) {
        const eWin1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.6, 2.9), winGlassMat);
        eWin1.position.set(coreX + coreW / 2 + 0.04, plinthH + 1.65, ez);
        group.add(eWin1);
      }
      const eWin2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.6, 2.9), winGlassMat);
      eWin2.position.set(coreX + coreW / 2 + 0.04, plinthH + f1H + 1.38, ez);
      group.add(eWin2);
    }

    // FLOOR 3 (ห้องประชุมอินทนิล): Open Gallery Deck, Solid Parapet, Pipe Rail & Upper Louver Sunshades across ALL 5 bays
    const f3DeckW = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.36, mainD + 0.3), whiteTrimMat);
    f3DeckW.position.set(westWallX - 0.15, plinthH + f1H + f2H, 0);
    f3DeckW.castShadow = true;
    group.add(f3DeckW);

    const f3DeckS = new THREE.Mesh(new THREE.BoxGeometry(mainW + 0.45, 0.36, 2.2), whiteTrimMat);
    f3DeckS.position.set(0, plinthH + f1H + f2H, colZs[5] - 0.2);
    f3DeckS.castShadow = true;
    group.add(f3DeckS);

    const f3ParapetW = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.88, mainD + 0.2), whiteWallMat);
    f3ParapetW.position.set(westWallX - 0.82, plinthH + f1H + f2H + 0.56, 0);
    f3ParapetW.castShadow = true;
    group.add(f3ParapetW);

    const f3RailW = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, mainD + 0.2), railMetalMat);
    f3RailW.position.set(westWallX - 0.82, plinthH + f1H + f2H + 1.14, 0);
    group.add(f3RailW);

    const f3ParapetS = new THREE.Mesh(new THREE.BoxGeometry(mainW + 0.45, 0.88, 0.22), whiteWallMat);
    f3ParapetS.position.set(0, plinthH + f1H + f2H + 0.56, colZs[5] + 0.75);
    f3ParapetS.castShadow = true;
    group.add(f3ParapetS);

    const f3RailS = new THREE.Mesh(new THREE.BoxGeometry(mainW + 0.45, 0.06, 0.06), railMetalMat);
    f3RailS.position.set(0, plinthH + f1H + f2H + 1.14, colZs[5] + 0.75);
    group.add(f3RailS);

    for (const wz of [bay0Z, bay1Z, bay2Z, bay3Z, bay4Z]) {
      const f3W = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 3.1), winGlassMat);
      f3W.position.set(bay1RecessX, plinthH + f1H + f2H + 1.35, wz);
      group.add(f3W);

      const sunshade = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.72, 3.9), angledLouverMat);
      sunshade.position.set(westWallX - 0.42, plinthH + mainBodyH - 0.92, wz);
      sunshade.rotation.z = -0.18;
      sunshade.castShadow = true;
      group.add(sunshade);
    }
    for (const sx of [-3.9, 0.45, 4.5]) {
      const sShade = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.72, 0.88), angledLouverMat);
      sShade.position.set(sx, plinthH + mainBodyH - 0.92, colZs[5] + 0.35);
      sShade.rotation.x = 0.18;
      sShade.castShadow = true;
      group.add(sShade);
    }

    // North (-Z) upper wall windows above Building 9 roof
    for (const nx of [-2.4, 2.2]) {
      const nWin2 = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.6, 0.14), winGlassMat);
      nWin2.position.set(nx, plinthH + f1H + 1.45, upperCoreStartZ - 0.03);
      group.add(nWin2);
      const nWin3 = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.6, 0.14), winGlassMat);
      nWin3.position.set(nx, plinthH + f1H + f2H + 1.35, upperCoreStartZ - 0.03);
      group.add(nWin3);
    }

    // Top Roof Fascia: Warm Grey-Taupe Cladding Band + Crisp White Cantilevered Roof Parapet Cornice
    const roofTaupeBand = new THREE.Mesh(
      new THREE.BoxGeometry(mainW + 1.9, 0.96, mainD + 1.15),
      taupeFasciaMat
    );
    roofTaupeBand.position.set(-0.2, plinthH + mainBodyH - 0.44, 0);
    roofTaupeBand.castShadow = true;
    group.add(roofTaupeBand);

    const topWhiteCornice = new THREE.Mesh(
      new THREE.BoxGeometry(mainW + 2.1, 0.88, mainD + 1.35),
      whiteWallMat
    );
    topWhiteCornice.position.set(-0.2, plinthH + mainBodyH + 0.44, 0);
    topWhiteCornice.castShadow = true;
    topWhiteCornice.receiveShadow = true;
    group.add(topWhiteCornice);

    // Curved White Barrel-Vault Arch Roof sitting atop the full 5-bay 3-story building
    const archRise = 2.65;
    const halfArchZ = (mainD - 1.4) / 2;
    const archW = mainW - 0.4;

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

    const archWall = new THREE.Mesh(archWallGeo, whiteWallMat);
    archWall.position.set(0, plinthH + mainBodyH + 0.86, 0);
    archWall.castShadow = true;
    archWall.receiveShadow = true;
    group.add(archWall);

    const archSheetShape = new THREE.Shape();
    const sheetHalfZ = halfArchZ + 0.35;
    archSheetShape.moveTo(-sheetHalfZ, 0.08);
    archSheetShape.lineTo(-sheetHalfZ, -0.14);
    archSheetShape.quadraticCurveTo(0, archRise * 1.92 - 0.14, sheetHalfZ, -0.14);
    archSheetShape.lineTo(sheetHalfZ, 0.08);
    archSheetShape.quadraticCurveTo(0, archRise * 1.92 + 0.08, -sheetHalfZ, 0.08);
    archSheetShape.closePath();

    const archSheetGeo = new THREE.ExtrudeGeometry(archSheetShape, {
      depth: archW + 0.55,
      bevelEnabled: false,
      curveSegments: 24,
    });
    archSheetGeo.translate(0, 0, -(archW + 0.55) / 2);
    archSheetGeo.rotateY(Math.PI / 2);

    const archRoofMat = new THREE.MeshStandardMaterial({
      color: loc.roofColor,
      map: ctx.textures.roofTileTex,
      roughness: 0.54,
      metalness: 0.16,
    });
    const archSheet = new THREE.Mesh(archSheetGeo, archRoofMat);
    archSheet.position.set(0, plinthH + mainBodyH + 0.86, 0);
    archSheet.castShadow = true;
    group.add(archSheet);

    // Dual-column solar panel arrays following the curved barrel roof inside the white rectangular cornice frame
    if (loc.hasSolar) {
      const panelMat12 = new THREE.MeshStandardMaterial({
        map: ctx.textures.solarTex,
        roughness: 0.22,
        metalness: 0.65,
      });
      const archBaseY = plinthH + mainBodyH + 0.86;
      const archCtrlY = archRise * 1.92;
      const rows = 7;
      for (let r = 0; r < rows; r++) {
        const u = 0.12 + (r + 0.5) * ((0.88 - 0.12) / rows);
        const pz = (2 * u - 1) * sheetHalfZ;
        const localY = 0.08 + 2 * u * (1 - u) * archCtrlY;
        const dyDu = 2 * (1 - 2 * u) * archCtrlY;
        const dzDu = 2 * sheetHalfZ;
        const tiltX = -Math.atan2(dyDu, dzDu);
        for (const px of [-2.85, 2.85]) {
          const panel = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.11, 2.28), panelMat12);
          panel.position.set(px, archBaseY + localY + 0.11, pz);
          panel.rotation.x = tiltX;
          panel.castShadow = true;
          group.add(panel);
        }
      }
    }

    // Subtle lightning-rod masts along the barrel roof
    for (let i = 0; i < 4; i++) {
      const pz = -halfArchZ + ((i + 1) / 5) * (2 * halfArchZ);
      const u = 1 - Math.pow(pz / halfArchZ, 2);
      const py = archRise * 0.95 * u;
      for (const sx of [-1, 1]) {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.65, 5), railMetalMat);
        mast.position.set(sx * (archW / 2 - 0.25), plinthH + mainBodyH + 0.86 + py + 0.35, pz);
        group.add(mast);
      }
    }

    totalHeight = plinthH + mainBodyH + archRise + 1.2;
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

    // Flat weathered concrete slab roof with raised perimeter parapet border (matching aerial photo)
    const flatRoofDeckMat3 = new THREE.MeshStandardMaterial({
      color: '#dbd7cd',
      map: ctx.textures.weatheredConcreteRoofTex,
      roughness: 0.9,
      metalness: 0.02,
    });
    const flatDeck3 = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w + 0.4, 0.22, loc.d + 0.3),
      flatRoofDeckMat3
    );
    flatDeck3.position.set(-0.2, plinthH + bodyH + 0.12, 0);
    flatDeck3.castShadow = true;
    flatDeck3.receiveShadow = true;
    group.add(flatDeck3);

    const parapetH3 = 0.46;
    for (const sz of [-1, 1]) {
      const pLong = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.8, parapetH3, 0.28), railCreamMat);
      pLong.position.set(-0.2, plinthH + bodyH + parapetH3 / 2 + 0.06, sz * ((loc.d + 0.2) / 2));
      pLong.castShadow = true;
      group.add(pLong);
    }
    for (const sx of [-1, 1]) {
      const pShort = new THREE.Mesh(new THREE.BoxGeometry(0.28, parapetH3, loc.d + 0.45), railCreamMat);
      pShort.position.set(-0.2 + sx * ((loc.w + 0.55) / 2), plinthH + bodyH + parapetH3 / 2 + 0.06, 0);
      pShort.castShadow = true;
      group.add(pShort);
    }
    for (const rbx of [-11.5, 4.5, 13.5]) {
      const roofUnit = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.58, 1.8), railCreamMat);
      roofUnit.position.set(rbx, plinthH + bodyH + 0.45, -1.2);
      roofUnit.castShadow = true;
      group.add(roofUnit);
    }

    totalHeight = plinthH + bodyH + 0.9;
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
      color: loc.roofColor,
      map: ctx.textures.roofTileTex,
      roughness: 0.52,
      metalness: 0.16,
    });
    const redArchFasciaMat = new THREE.MeshStandardMaterial({
      color: '#b87c62',
      roughness: 0.48,
      metalness: 0.18,
    });

    group.add(makeArchShell(-0.14, 0.14, loc.w + 1.1, barrelRoofMat));
    for (const sx of [-1, 1]) {
      const redTrim = makeArchShell(-0.18, 0.2, 0.28, redArchFasciaMat);
      redTrim.position.x = sx * (loc.w / 2 + 0.62);
      group.add(redTrim);
    }

    totalHeight = plinthH + bodyH + archH + 0.6;
  } else if (loc.id === 7) {
    // 7. โรงอาหารกลาง (Canteen): 3 interconnected zones matching ground & aerial photos:
    //   - West enclosed white-walled kitchen/utility block with dark brown hipped roof & front white retaining wall + green hedge
    //   - Center grand open-air dining hall with white-tiled deck, square white columns with grey bases, food counters, blue beverage kiosk & 2-tier ventilated hipped roof
    //   - East open-air extension pavilion with slender white posts, blue PVC gutter/downpipe & terracotta-red hipped roof with skylight
    const plinthH = 0.36;
    const hallH = 3.95;
    const eastH = 3.65;

    const creamWallMat = new THREE.MeshStandardMaterial({ color: '#f3f1eb', roughness: 0.8 });
    const greyColBaseMat = new THREE.MeshStandardMaterial({ color: '#5b616a', roughness: 0.8 });
    const tileFloorMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.42, metalness: 0.05 });
    const steelDarkMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.48, metalness: 0.6 });
    const tableTopMat = new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.65 });
    const fasciaGreyMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.6, metalness: 0.25 });
    const hedgeGreenMat = new THREE.MeshStandardMaterial({ color: '#2f6b2f', roughness: 0.88, flatShading: true });
    const shrubLightMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.85, flatShading: true });
    const blueBinMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.45, metalness: 0.1 });
    const bluePvcMat = new THREE.MeshStandardMaterial({ color: '#60a5fa', roughness: 0.38, metalness: 0.15 });
    const skylightMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      emissive: new THREE.Color('#fef3c7'),
      emissiveIntensity: 0.12,
      roughness: 0.25,
      metalness: 0.2,
    });

    // Shared raised plinth & clean tiled dining floor across Center + East pavilions (x = -7.2 .. +13.5)
    const diningPlinth = new THREE.Mesh(new THREE.BoxGeometry(20.7, plinthH, 12.9), plinthMat);
    diningPlinth.position.set(3.15, plinthH / 2, -0.05);
    diningPlinth.castShadow = true;
    diningPlinth.receiveShadow = true;
    group.add(diningPlinth);

    const tileSurface = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.04, 12.6), tileFloorMat);
    tileSurface.position.set(3.15, plinthH + 0.02, -0.05);
    tileSurface.receiveShadow = true;
    group.add(tileSurface);

    // ZONE A: West Enclosed White Kitchen/Storage Block (x = -13.4 .. -7.2, z = -5.8 .. +4.6)
    const westPlinth = new THREE.Mesh(new THREE.BoxGeometry(6.4, plinthH, 10.6), plinthMat);
    westPlinth.position.set(-10.3, plinthH / 2, -0.6);
    westPlinth.castShadow = true;
    westPlinth.receiveShadow = true;
    group.add(westPlinth);

    const westBlockH = 3.85;
    const westBlock = new THREE.Mesh(new THREE.BoxGeometry(6.2, westBlockH, 10.4), creamWallMat);
    westBlock.position.set(-10.3, plinthH + westBlockH / 2, -0.6);
    westBlock.castShadow = true;
    westBlock.receiveShadow = true;
    group.add(westBlock);

    // Subtle vertical expansion joint seam on West block South face (visible in photo 1)
    const seamStrip = new THREE.Mesh(new THREE.BoxGeometry(0.06, westBlockH, 0.06), greyColBaseMat);
    seamStrip.position.set(-10.3, plinthH + westBlockH / 2, 4.61);
    group.add(seamStrip);

    const westRoof = createHippedRoof(6.2, 10.4, 2.05, loc.roofColor, ctx.textures.roofTileTex);
    westRoof.position.set(-10.3, plinthH + westBlockH, -0.6);
    group.add(westRoof);

    // ZONE B: Center Grand Open-Air Dining Hall (x = -7.2 .. +6.2, z = -6.5 .. +6.4)
    // Square white concrete columns with charcoal-grey painted lower bases
    const colXs = [-7.0, -2.6, 1.8, 6.0];
    const colZs = [-6.0, 0.0, 6.0];
    for (const cx of colXs) {
      for (const cz of colZs) {
        const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.9, 0.46), greyColBaseMat);
        colBase.position.set(cx, plinthH + 0.45, cz);
        colBase.castShadow = true;
        group.add(colBase);

        const colTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, hallH - 0.9, 0.42), creamWallMat);
        colTop.position.set(cx, plinthH + 0.9 + (hallH - 0.9) / 2, cz);
        colTop.castShadow = true;
        group.add(colTop);
      }
    }

    // Perimeter roof eave fascia beam & under-roof steel tie chords
    const centerFascia = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.32, 13.1), fasciaGreyMat);
    centerFascia.position.set(-0.5, plinthH + hallH - 0.16, -0.05);
    centerFascia.castShadow = true;
    group.add(centerFascia);

    for (const tz of [-3.0, 3.0]) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.12, 0.12), steelDarkMat);
      tie.position.set(-0.5, plinthH + hallH - 0.36, tz);
      group.add(tie);
    }

    // North (-Z) back food stall counters & warm menu lighting
    const counterWall = new THREE.Mesh(new THREE.BoxGeometry(13.0, 2.75, 0.35), creamWallMat);
    counterWall.position.set(-0.5, plinthH + 1.375, -6.25);
    counterWall.castShadow = true;
    group.add(counterWall);

    const counterLedge = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.95, 0.85), greyColBaseMat);
    counterLedge.position.set(-0.5, plinthH + 0.475, -5.65);
    group.add(counterLedge);

    const stallGlow = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.85, 0.14), winMat);
    stallGlow.position.set(-0.5, plinthH + 2.05, -6.02);
    group.add(stallGlow);

    // Interior canteen tables & benches (aligned cleanly around x = +3.0 walkway aisle)
    const addDiningTable = (tx: number, tz: number, tw = 2.1) => {
      const top = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.08, 0.78), tableTopMat);
      top.position.set(tx, plinthH + 0.76, tz);
      top.castShadow = true;
      group.add(top);

      for (const bz of [-0.55, 0.55]) {
        const bench = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.07, 0.28), tableTopMat);
        bench.position.set(tx, plinthH + 0.44, tz + bz);
        group.add(bench);
      }
      for (const lx of [-tw * 0.38, tw * 0.38]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.72, 1.25), steelDarkMat);
        leg.position.set(tx + lx, plinthH + 0.36, tz);
        group.add(leg);
      }
    };

    for (const tz of [-3.4, -1.2, 1.4, 3.6]) {
      addDiningTable(-5.1, tz, 2.1);
      addDiningTable(-0.6, tz, 2.1);
    }

    // Prominent Blue Beverage Kiosk near front-left entrance (visible in all 3 photos)
    const kioskMat = new THREE.MeshStandardMaterial({
      map: ctx.textures.pepsiKioskTex,
      roughness: 0.42,
      metalness: 0.12,
    });
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.35, 1.75), kioskMat);
    kiosk.position.set(-4.1, plinthH + 1.175, 4.75);
    kiosk.castShadow = true;
    group.add(kiosk);

    const kioskDoor = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.95, 0.08), steelDarkMat);
    kioskDoor.position.set(-4.45, plinthH + 0.975, 5.64);
    group.add(kioskDoor);

    // Grand Two-Tier Hipped Monitor Roof over Center Dining Hall
    const centerMainRoof = createHippedRoof(13.8, 13.3, 3.25, loc.roofColor, ctx.textures.roofTileTex);
    centerMainRoof.position.set(-0.5, plinthH + hallH, -0.05);
    group.add(centerMainRoof);

    // Raised ventilated monitor lantern & upper hipped cap
    const monitorNeck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.95, 5.0), fasciaGreyMat);
    monitorNeck.position.set(-0.5, plinthH + hallH + 2.65, -0.05);
    monitorNeck.castShadow = true;
    group.add(monitorNeck);

    const monitorCap = createHippedRoof(5.6, 5.4, 1.35, '#6b3e36', ctx.textures.roofTileTex);
    monitorCap.position.set(-0.5, plinthH + hallH + 3.05, -0.05);
    group.add(monitorCap);

    // Subtle skylight strips on South slope of Center roof
    for (const sx of [-2.4, 1.3]) {
      const skyPatch = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.65), skylightMat);
      skyPatch.position.set(sx, plinthH + hallH + 1.52, 3.6);
      skyPatch.rotation.x = 0.44;
      group.add(skyPatch);
    }

    // ZONE C: East Open-Air Extension Pavilion (x = +6.2 .. +13.5, z = -5.8 .. +6.3)
    const eastColXs = [6.3, 9.8, 13.25];
    const eastColZs = [-5.5, 0.3, 6.0];
    for (const ex of eastColXs) {
      for (const ez of eastColZs) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, eastH, 0.22), creamWallMat);
        post.position.set(ex, plinthH + eastH / 2, ez);
        post.castShadow = true;
        group.add(post);
      }
    }

    // Dark-framed glazed food/service partition along East & Back edges (photo 2 right)
    const eastBackGlass = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.7, 0.16), steelDarkMat);
    eastBackGlass.position.set(9.8, plinthH + 1.35, -5.55);
    group.add(eastBackGlass);

    const eastSideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.7, 11.4), steelDarkMat);
    eastSideGlass.position.set(13.28, plinthH + 1.35, 0.25);
    group.add(eastSideGlass);

    // Dining tables inside East Pavilion
    for (const tz of [-3.2, -0.8, 1.8, 4.1]) {
      addDiningTable(9.7, tz, 2.3);
    }

    // East pavilion eave beam & light-blue PVC gutter/downpipe along junction
    const eastFascia = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.26, 12.2), fasciaGreyMat);
    eastFascia.position.set(9.8, plinthH + eastH - 0.13, 0.25);
    eastFascia.castShadow = true;
    group.add(eastFascia);

    const blueGutter = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.2, 8), bluePvcMat);
    blueGutter.rotation.z = Math.PI / 2;
    blueGutter.position.set(8.2, plinthH + eastH - 0.22, 6.22);
    group.add(blueGutter);

    const blueDownpipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, eastH - 0.2, 8), bluePvcMat);
    blueDownpipe.position.set(6.28, plinthH + (eastH - 0.2) / 2, 6.22);
    group.add(blueDownpipe);

    const eastRoof = createHippedRoof(7.5, 12.3, 2.35, loc.accentColor, ctx.textures.roofTileTex);
    eastRoof.position.set(9.8, plinthH + eastH, 0.25);
    group.add(eastRoof);

    // Translucent skylight ribs on South hip slope of East roof (visible in photos 2 & 3)
    const eastSkylight = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.85), skylightMat);
    eastSkylight.position.set(9.8, plinthH + eastH + 1.15, 3.85);
    eastSkylight.rotation.x = 0.42;
    group.add(eastSkylight);

    // ZONE D: South Forecourt Retaining Wall + Trimmed Hedge, Brick Walkway, Blue Bins & Outdoor Seating
    // Low white concrete retaining wall + continuous green hedge along SW front (photo 1)
    const hedgeWall = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.78, 0.34), creamWallMat);
    hedgeWall.position.set(-8.8, 0.39, 6.95);
    hedgeWall.castShadow = true;
    hedgeWall.receiveShadow = true;
    group.add(hedgeWall);

    const hedgeBush = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.58, 0.62), hedgeGreenMat);
    hedgeBush.position.set(-8.8, 0.98, 6.95);
    hedgeBush.castShadow = true;
    group.add(hedgeBush);

    // Interlocking brick entrance walkway at x = +3.0 (aligned directly with covered walkway at world x = -35!)
    const brickPathMat = new THREE.MeshStandardMaterial({ color: '#78716c', roughness: 0.88 });
    const brickPath = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 2.6), brickPathMat);
    brickPath.position.set(3.0, 0.04, 7.6);
    brickPath.receiveShadow = true;
    group.add(brickPath);

    // Pair of royal-blue wheeled trash bins flanking the central walkway entrance (photos 2 & 3)
    for (const bx of [1.45, 4.55]) {
      const binBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.92, 0.56), blueBinMat);
      binBody.position.set(bx, 0.46, 6.85);
      binBody.castShadow = true;
      group.add(binBody);

      const binLid = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 0.6), blueBinMat);
      binLid.position.set(bx, 1.0, 6.85);
      group.add(binLid);
    }

    // Manicured round green shrubs beside entrance garden (photos 1, 2, 3)
    for (const [sx, sz, rad] of [
      [-1.8, 7.35, 0.68],
      [-0.5, 7.55, 0.52],
      [6.2, 7.2, 0.72],
      [7.4, 7.35, 0.62],
    ] as [number, number, number][]) {
      const mound = new THREE.Mesh(
        new THREE.IcosahedronGeometry(rad, 1),
        sx < 0 ? hedgeGreenMat : shrubLightMat
      );
      mound.scale.set(1.25, 0.78, 1.1);
      mound.position.set(sx, rad * 0.58, sz);
      mound.castShadow = true;
      group.add(mound);
    }

    // Foreground-right outdoor concrete patio pad + 2 stone/steel table sets (photo 1 right)
    const outdoorPad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 2.2), plinthMat);
    outdoorPad.position.set(10.6, 0.07, 7.65);
    outdoorPad.receiveShadow = true;
    group.add(outdoorPad);

    for (const ox of [9.2, 11.7]) {
      const oTop = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.7), tableTopMat);
      oTop.position.set(ox, 0.82, 7.65);
      oTop.castShadow = true;
      group.add(oTop);

      for (const bz of [-0.52, 0.52]) {
        const oBench = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.28), creamWallMat);
        oBench.position.set(ox, 0.48, 7.65 + bz);
        group.add(oBench);
      }
    }

    totalHeight = plinthH + hallH + 4.6;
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
