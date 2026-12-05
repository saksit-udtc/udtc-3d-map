import * as THREE from 'three';

export interface Compass3D {
  render: (
    renderer: THREE.WebGLRenderer,
    mainCamera: THREE.PerspectiveCamera,
    viewportW: number,
    viewportH: number,
    slotSize?: number,
    rightPx?: number,
    topPx?: number
  ) => void;
  dispose: () => void;
}

const _camOffset = new THREE.Vector3();

function createCompassDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Deep slate-navy dial gradient background
  const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 250);
  bg.addColorStop(0, '#1e293b');
  bg.addColorStop(0.75, '#0f172a');
  bg.addColorStop(1, '#090d16');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 252, 0, Math.PI * 2);
  ctx.fill();

  // Outer degree ticks (every 15°; thicker every 45° and 90°)
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const isCard = deg % 90 === 0;
    const isInter = deg % 45 === 0;
    const rOut = 236;
    const rIn = isCard ? 204 : isInter ? 212 : 220;

    ctx.strokeStyle = deg === 0 ? '#ef4444' : deg === 180 ? '#60a5fa' : isCard ? '#e2e8f0' : '#64748b';
    ctx.lineWidth = isCard ? 6 : isInter ? 4 : 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(rad) * rIn, cy - Math.cos(rad) * rIn);
    ctx.lineTo(cx + Math.sin(rad) * rOut, cy - Math.cos(rad) * rOut);
    ctx.stroke();
  }

  // Subtle inner compass rose crosshairs
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 134, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - 134, cy);
  ctx.lineTo(cx + 134, cy);
  ctx.moveTo(cx, cy - 134);
  ctx.lineTo(cx, cy + 134);
  ctx.stroke();

  // Cardinal Labels (Canvas top = -Z = North, Canvas bottom = +Z = South)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // North ("N" + "เหนือ")
  ctx.fillStyle = '#ef4444';
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText('N', cx, cy - 166);
  ctx.fillStyle = '#fca5a5';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('เหนือ', cx, cy - 122);

  // South ("S" + "ใต้")
  ctx.fillStyle = '#60a5fa';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('S', cx, cy + 168);
  ctx.fillStyle = '#bfdbfe';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('ใต้', cx, cy + 124);

  // East ("E") & West ("W")
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('E', cx + 174, cy);
  ctx.fillText('W', cx - 174, cy);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createCompass3D(
  envMap: THREE.Texture | null,
  maxAnisotropy: number
): Compass3D {
  const scene = new THREE.Scene();
  scene.background = null; // Transparent over main canvas
  if (envMap) {
    scene.environment = envMap;
    scene.environmentIntensity = 0.85;
  }

  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 30);

  // Crisp studio lighting independent of campus day/night time
  const hemi = new THREE.HemisphereLight('#f1f5f9', '#334155', 1.15);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#ffffff', 1.55);
  keyLight.position.set(4, 9, 5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#93c5fd', 0.6);
  rimLight.position.set(-5, 4, -5);
  scene.add(rimLight);

  const dialTex = createCompassDialTexture(maxAnisotropy);
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const compassGroup = new THREE.Group();
  scene.add(compassGroup);

  // 1. Dark brushed metallic housing base
  const bodyGeo = new THREE.CylinderGeometry(1.16, 1.24, 0.2, 36);
  geometries.push(bodyGeo);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.38,
    metalness: 0.72,
  });
  materials.push(bodyMat);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.position.y = -0.1;
  compassGroup.add(bodyMesh);

  // 2. Dial face facing +Y (-Z North at canvas top)
  const dialGeo = new THREE.CircleGeometry(1.08, 36);
  geometries.push(dialGeo);
  const dialMat = new THREE.MeshStandardMaterial({
    map: dialTex,
    roughness: 0.45,
    metalness: 0.08,
  });
  materials.push(dialMat);
  const dialMesh = new THREE.Mesh(dialGeo, dialMat);
  dialMesh.rotation.x = -Math.PI / 2;
  dialMesh.position.y = 0.015;
  compassGroup.add(dialMesh);

  // 3. Outer brushed-silver chamfered bezel ring
  const bezelGeo = new THREE.TorusGeometry(1.13, 0.085, 12, 40);
  geometries.push(bezelGeo);
  const bezelMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.25,
    metalness: 0.85,
  });
  materials.push(bezelMat);
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  bezelMesh.rotation.x = Math.PI / 2;
  bezelMesh.position.y = 0.03;
  compassGroup.add(bezelMesh);

  // 4. Raised 3D North (-Z) & South (+Z) bezel cardinal lugs for easy grazing-angle reading
  const lugGeo = new THREE.ConeGeometry(0.12, 0.24, 4);
  geometries.push(lugGeo);
  const northLugMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: new THREE.Color('#b91c1c'),
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.2,
  });
  const southLugMat = new THREE.MeshStandardMaterial({
    color: '#60a5fa',
    emissive: new THREE.Color('#1d4ed8'),
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.3,
  });
  materials.push(northLugMat, southLugMat);

  const northLug = new THREE.Mesh(lugGeo, northLugMat);
  northLug.rotation.x = -Math.PI / 2;
  northLug.position.set(0, 0.06, -1.16);
  compassGroup.add(northLug);

  const southLug = new THREE.Mesh(lugGeo, southLugMat);
  southLug.rotation.x = Math.PI / 2;
  southLug.position.set(0, 0.06, 1.16);
  compassGroup.add(southLug);

  // 5. Central 3D Diamond Compass Needle hovering over the dial
  const northNeedleGeo = new THREE.ConeGeometry(0.18, 0.86, 4);
  northNeedleGeo.rotateY(Math.PI / 4);
  northNeedleGeo.rotateX(-Math.PI / 2);
  northNeedleGeo.translate(0, 0, -0.43);
  geometries.push(northNeedleGeo);

  const southNeedleGeo = new THREE.ConeGeometry(0.18, 0.86, 4);
  southNeedleGeo.rotateY(Math.PI / 4);
  southNeedleGeo.rotateX(Math.PI / 2);
  southNeedleGeo.translate(0, 0, 0.43);
  geometries.push(southNeedleGeo);

  const northNeedleMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: new THREE.Color('#7f1d1d'),
    emissiveIntensity: 0.38,
    roughness: 0.26,
    metalness: 0.25,
    flatShading: true,
  });
  const southNeedleMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    emissive: new THREE.Color('#1e3a8a'),
    emissiveIntensity: 0.2,
    roughness: 0.26,
    metalness: 0.45,
    flatShading: true,
  });
  materials.push(northNeedleMat, southNeedleMat);

  const northNeedle = new THREE.Mesh(northNeedleGeo, northNeedleMat);
  northNeedle.position.y = 0.14;
  northNeedle.scale.set(1, 0.38, 1);
  compassGroup.add(northNeedle);

  const southNeedle = new THREE.Mesh(southNeedleGeo, southNeedleMat);
  southNeedle.position.y = 0.14;
  southNeedle.scale.set(1, 0.38, 1);
  compassGroup.add(southNeedle);

  // 6. Gold center pivot cap
  const hubGeo = new THREE.CylinderGeometry(0.14, 0.17, 0.12, 16);
  const capGeo = new THREE.SphereGeometry(0.09, 12, 10);
  geometries.push(hubGeo, capGeo);
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    roughness: 0.2,
    metalness: 0.88,
  });
  materials.push(goldMat);

  const hub = new THREE.Mesh(hubGeo, goldMat);
  hub.position.y = 0.14;
  compassGroup.add(hub);

  const cap = new THREE.Mesh(capGeo, goldMat);
  cap.position.y = 0.21;
  compassGroup.add(cap);

  const render = (
    renderer: THREE.WebGLRenderer,
    mainCamera: THREE.PerspectiveCamera,
    viewportW: number,
    viewportH: number,
    slotSize = 96,
    rightPx = 12,
    topPx = 156
  ) => {
    const vx = viewportW - rightPx - slotSize;
    const vy = viewportH - topPx - slotSize;
    if (vx < 0 || vy < 0) return;

    _camOffset.set(0, 0, 1).applyQuaternion(mainCamera.quaternion).multiplyScalar(4.35);
    camera.position.copy(_camOffset);
    camera.quaternion.copy(mainCamera.quaternion);

    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setViewport(vx, vy, slotSize, slotSize);
    renderer.setScissor(vx, vy, slotSize, slotSize);
    renderer.setScissorTest(true);
    renderer.clearDepth();
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, viewportW, viewportH);
    renderer.autoClear = prevAutoClear;
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    dialTex.dispose();
  };

  return { render, dispose };
}
