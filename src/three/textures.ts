import * as THREE from 'three';

export interface ProceduralTextures {
  grassTex: THREE.CanvasTexture;
  asphaltTex: THREE.CanvasTexture;
  solarTex: THREE.CanvasTexture;
  roofTileTex: THREE.CanvasTexture;
  contactShadowTex: THREE.CanvasTexture;
  lightGlowTex: THREE.CanvasTexture;
  thaiFlagTex: THREE.CanvasTexture;
  collegeMainSignTex: THREE.CanvasTexture;
  collegeTopSignTex: THREE.CanvasTexture;
  adminSignTex: THREE.CanvasTexture;
  clockFaceTex: THREE.CanvasTexture;
  santussakoSignTex: THREE.CanvasTexture;
  witsanuPlaqueTex: THREE.CanvasTexture;
  rearCollegeSignTex: THREE.CanvasTexture;
  dept6SignTex: THREE.CanvasTexture;
  stonePillarTex: THREE.CanvasTexture;
  grilleWindowTex: THREE.CanvasTexture;
  rollShutterTex: THREE.CanvasTexture;
  louverSunshadeTex: THREE.CanvasTexture;
  multiPaneWinTex: THREE.CanvasTexture;
  autoBannerTex: THREE.CanvasTexture;
  industrialLouverTex: THREE.CanvasTexture;
  weldingSignTex: THREE.CanvasTexture;
  hazardStripeTex: THREE.CanvasTexture;
  blueCurtainGlassTex: THREE.CanvasTexture;
  rearGateBannerTex: THREE.CanvasTexture;
  blueTileTex: THREE.CanvasTexture;
  xRailingTex: THREE.CanvasTexture;
  blueSidingTex: THREE.CanvasTexture;
  redBrickTex: THREE.CanvasTexture;
  adminOrangeSignTex: THREE.CanvasTexture;
  adminApplySignTex: THREE.CanvasTexture;
  buddhaPlaqueTex: THREE.CanvasTexture;
  gateEnterSignTex: THREE.CanvasTexture;
  gateExitSignTex: THREE.CanvasTexture;
  gateMedianSignTex: THREE.CanvasTexture;
  gateSafetyBannerTex: THREE.CanvasTexture;
  prSignTex: THREE.CanvasTexture;
  constructionSignTex: THREE.CanvasTexture;
  breezeBlockTex: THREE.CanvasTexture;
  ventedSoffitTex: THREE.CanvasTexture;
  ornateCircleGrilleTex: THREE.CanvasTexture;
  brownShutterTex: THREE.CanvasTexture;
  weatheredConcreteRoofTex: THREE.CanvasTexture;
  pepsiKioskTex: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. Stylized campus grass texture with subtle mowing stripes
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = 256;
  grassCanvas.height = 256;
  const gCtx = grassCanvas.getContext('2d')!;
  gCtx.fillStyle = '#6dbb59';
  gCtx.fillRect(0, 0, 256, 256);
  gCtx.fillStyle = '#78c763';
  for (let i = 0; i < 256; i += 32) {
    gCtx.fillRect(0, i, 256, 16);
  }
  for (let i = 0; i < 420; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 256;
    const py = Math.abs(y) * 256;
    gCtx.fillStyle = i % 2 === 0 ? 'rgba(92, 165, 74, 0.35)' : 'rgba(145, 215, 118, 0.35)';
    gCtx.fillRect(px, py, 3, 3);
  }
  const grassTex = new THREE.CanvasTexture(grassCanvas);
  grassTex.wrapS = THREE.RepeatWrapping;
  grassTex.wrapT = THREE.RepeatWrapping;
  grassTex.repeat.set(14, 16);
  grassTex.colorSpace = THREE.SRGBColorSpace;
  grassTex.anisotropy = maxAnisotropy;

  // 2. Smooth asphalt texture
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = 256;
  asphaltCanvas.height = 256;
  const aCtx = asphaltCanvas.getContext('2d')!;
  aCtx.fillStyle = '#535b66';
  aCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const px = (Math.abs(Math.sin(i * 91.1) * 43758.5) % 1) * 256;
    const py = (Math.abs(Math.sin(i * 31.7) * 23421.3) % 1) * 256;
    aCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    aCtx.fillRect(px, py, 2, 2);
  }
  const asphaltTex = new THREE.CanvasTexture(asphaltCanvas);
  asphaltTex.wrapS = THREE.RepeatWrapping;
  asphaltTex.wrapT = THREE.RepeatWrapping;
  asphaltTex.repeat.set(8, 8);
  asphaltTex.colorSpace = THREE.SRGBColorSpace;
  asphaltTex.anisotropy = maxAnisotropy;

  // 3. Solar panel array texture
  const solarCanvas = document.createElement('canvas');
  solarCanvas.width = 256;
  solarCanvas.height = 256;
  const sCtx = solarCanvas.getContext('2d')!;
  sCtx.fillStyle = '#182b49';
  sCtx.fillRect(0, 0, 256, 256);
  sCtx.strokeStyle = '#6ea8fe';
  sCtx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 32) {
    sCtx.beginPath();
    sCtx.moveTo(x, 0);
    sCtx.lineTo(x, 256);
    sCtx.stroke();
  }
  for (let y = 0; y <= 256; y += 64) {
    sCtx.beginPath();
    sCtx.moveTo(0, y);
    sCtx.lineTo(256, y);
    sCtx.stroke();
  }
  sCtx.strokeStyle = '#cbd5e1';
  sCtx.lineWidth = 6;
  sCtx.strokeRect(3, 3, 250, 250);
  const solarTex = new THREE.CanvasTexture(solarCanvas);
  solarTex.colorSpace = THREE.SRGBColorSpace;
  solarTex.anisotropy = maxAnisotropy;

  // 4. Subtle roof rib / tile texture (grayscale multiplied by material color)
  const roofCanvas = document.createElement('canvas');
  roofCanvas.width = 128;
  roofCanvas.height = 128;
  const rCtx = roofCanvas.getContext('2d')!;
  rCtx.fillStyle = '#ffffff';
  rCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    rCtx.fillStyle = 'rgba(0,0,0,0.08)';
    rCtx.fillRect(0, y, 128, 3);
  }
  for (let x = 0; x < 128; x += 16) {
    rCtx.fillStyle = 'rgba(255,255,255,0.08)';
    rCtx.fillRect(x, 0, 2, 128);
  }
  const roofTileTex = new THREE.CanvasTexture(roofCanvas);
  roofTileTex.wrapS = THREE.RepeatWrapping;
  roofTileTex.wrapT = THREE.RepeatWrapping;
  roofTileTex.repeat.set(3, 3);
  roofTileTex.colorSpace = THREE.SRGBColorSpace;
  roofTileTex.anisotropy = maxAnisotropy;

  // 5. Soft radial contact shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shCtx = shadowCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadowTex = new THREE.CanvasTexture(shadowCanvas);

  // 5b. Bright warm-white radial glow for night street lamp halos & ground pools
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const glCtx = glowCanvas.getContext('2d')!;
  const glGrad = glCtx.createRadialGradient(64, 64, 1, 64, 64, 64);
  glGrad.addColorStop(0, 'rgba(255, 253, 235, 0.98)');
  glGrad.addColorStop(0.24, 'rgba(255, 238, 172, 0.65)');
  glGrad.addColorStop(0.56, 'rgba(255, 214, 110, 0.22)');
  glGrad.addColorStop(1, 'rgba(255, 196, 80, 0)');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 128, 128);
  const lightGlowTex = new THREE.CanvasTexture(glowCanvas);
  lightGlowTex.colorSpace = THREE.SRGBColorSpace;

  // 6. Thai Flag texture (Red-White-Blue-White-Red 1:1:2:1:1)
  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 180;
  flagCanvas.height = 120;
  const fCtx = flagCanvas.getContext('2d')!;
  fCtx.fillStyle = '#d92128';
  fCtx.fillRect(0, 0, 180, 20);
  fCtx.fillRect(0, 100, 180, 20);
  fCtx.fillStyle = '#ffffff';
  fCtx.fillRect(0, 20, 180, 20);
  fCtx.fillRect(0, 80, 180, 20);
  fCtx.fillStyle = '#1e3a8a';
  fCtx.fillRect(0, 40, 180, 40);
  const thaiFlagTex = new THREE.CanvasTexture(flagCanvas);
  thaiFlagTex.colorSpace = THREE.SRGBColorSpace;

  // 7. Main College Monument Sign ("วิทยาลัยเทคนิคอุดรธานี" gold on sleek glossy black granite)
  const mainSignCanvas = document.createElement('canvas');
  mainSignCanvas.width = 1024;
  mainSignCanvas.height = 280;
  const mCtx = mainSignCanvas.getContext('2d')!;
  const marbleGrad = mCtx.createLinearGradient(0, 0, 1024, 280);
  marbleGrad.addColorStop(0, '#0c0f14');
  marbleGrad.addColorStop(0.5, '#181c24');
  marbleGrad.addColorStop(1, '#0b0e12');
  mCtx.fillStyle = marbleGrad;
  mCtx.fillRect(0, 0, 1024, 280);

  // Subtle vertical granite sheen highlight
  const sheen = mCtx.createLinearGradient(120, 0, 480, 280);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  mCtx.fillStyle = sheen;
  mCtx.fillRect(0, 0, 1024, 280);

  // Golden embossed Thai title
  const goldGrad = mCtx.createLinearGradient(0, 75, 0, 205);
  goldGrad.addColorStop(0, '#fde68a');
  goldGrad.addColorStop(0.45, '#f59e0b');
  goldGrad.addColorStop(1, '#b45309');
  mCtx.fillStyle = goldGrad;
  mCtx.font = 'bold 84px "Prompt", "Noto Sans Thai", sans-serif';
  mCtx.textAlign = 'center';
  mCtx.textBaseline = 'middle';
  mCtx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  mCtx.shadowBlur = 10;
  mCtx.shadowOffsetY = 4;
  mCtx.fillText('วิทยาลัยเทคนิคอุดรธานี', 512, 144);

  const collegeMainSignTex = new THREE.CanvasTexture(mainSignCanvas);
  collegeMainSignTex.colorSpace = THREE.SRGBColorSpace;
  collegeMainSignTex.anisotropy = maxAnisotropy;

  // 8. Upper White Banner Sign ("สถาบันการอาชีวศึกษาภาคตะวันออกเฉียงเหนือ 1")
  const topSignCanvas = document.createElement('canvas');
  topSignCanvas.width = 1024;
  topSignCanvas.height = 200;
  const tCtx = topSignCanvas.getContext('2d')!;
  tCtx.fillStyle = '#f8fafc';
  tCtx.fillRect(0, 0, 1024, 200);
  tCtx.strokeStyle = '#94a3b8';
  tCtx.lineWidth = 5;
  tCtx.strokeRect(4, 4, 1016, 192);

  tCtx.fillStyle = '#0f172a';
  tCtx.textAlign = 'center';
  tCtx.textBaseline = 'middle';
  tCtx.font = 'bold 46px "Prompt", "Noto Sans Thai", sans-serif';
  tCtx.fillText('สถาบันการอาชีวศึกษาภาคตะวันออกเฉียงเหนือ 1', 512, 74);
  tCtx.font = 'bold 33px "Prompt", "Noto Sans Thai", sans-serif';
  tCtx.fillStyle = '#1e293b';
  tCtx.fillText('Vocational Education Institute North Eastern Area 1', 512, 138);

  const collegeTopSignTex = new THREE.CanvasTexture(topSignCanvas);
  collegeTopSignTex.colorSpace = THREE.SRGBColorSpace;
  collegeTopSignTex.anisotropy = maxAnisotropy;

  // 9. Building 1 Sign ("อาคารอำนวยการ" golden embossed lettering on white concrete beam)
  const adminSignCanvas = document.createElement('canvas');
  adminSignCanvas.width = 512;
  adminSignCanvas.height = 110;
  const adCtx = adminSignCanvas.getContext('2d')!;
  adCtx.fillStyle = '#f6f4ec';
  adCtx.fillRect(0, 0, 512, 110);
  const adGold = adCtx.createLinearGradient(0, 24, 0, 88);
  adGold.addColorStop(0, '#eab308');
  adGold.addColorStop(0.5, '#b45309');
  adGold.addColorStop(1, '#78350f');
  adCtx.fillStyle = adGold;
  adCtx.font = 'bold 54px "Prompt", "Noto Sans Thai", sans-serif';
  adCtx.textAlign = 'center';
  adCtx.textBaseline = 'middle';
  adCtx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  adCtx.shadowBlur = 4;
  adCtx.shadowOffsetY = 3;
  adCtx.fillText('อาคารอำนวยการ', 256, 56);
  const adminSignTex = new THREE.CanvasTexture(adminSignCanvas);
  adminSignTex.colorSpace = THREE.SRGBColorSpace;
  adminSignTex.anisotropy = maxAnisotropy;

  // 10. Building 1 Square White Wall Clock
  const clockCanvas = document.createElement('canvas');
  clockCanvas.width = 256;
  clockCanvas.height = 256;
  const clCtx = clockCanvas.getContext('2d')!;
  clCtx.fillStyle = '#ffffff';
  clCtx.fillRect(0, 0, 256, 256);
  clCtx.strokeStyle = '#1e293b';
  clCtx.lineWidth = 14;
  clCtx.strokeRect(7, 7, 242, 242);
  clCtx.save();
  clCtx.translate(128, 128);
  for (let i = 0; i < 12; i++) {
    clCtx.save();
    clCtx.rotate((i * Math.PI) / 6);
    clCtx.fillStyle = '#0f172a';
    clCtx.fillRect(-3, -96, 6, i % 3 === 0 ? 18 : 10);
    clCtx.restore();
  }
  // Hour hand (10)
  clCtx.save();
  clCtx.rotate(-Math.PI / 3);
  clCtx.fillStyle = '#0f172a';
  clCtx.fillRect(-5, -58, 10, 62);
  clCtx.restore();
  // Minute hand (2)
  clCtx.save();
  clCtx.rotate(Math.PI / 3);
  clCtx.fillStyle = '#0f172a';
  clCtx.fillRect(-3.5, -82, 7, 86);
  clCtx.restore();
  clCtx.beginPath();
  clCtx.arc(0, 0, 8, 0, Math.PI * 2);
  clCtx.fillStyle = '#dc2626';
  clCtx.fill();
  clCtx.restore();
  const clockFaceTex = new THREE.CanvasTexture(clockCanvas);
  clockFaceTex.colorSpace = THREE.SRGBColorSpace;
  clockFaceTex.anisotropy = maxAnisotropy;

  // 11. Building 25 Arch Sign ("อาคารสันตุสสโก")
  const santCanvas = document.createElement('canvas');
  santCanvas.width = 768;
  santCanvas.height = 160;
  const saCtx = santCanvas.getContext('2d')!;
  saCtx.fillStyle = '#b5595e';
  saCtx.fillRect(0, 0, 768, 160);
  saCtx.fillStyle = '#f8fafc';
  saCtx.font = 'bold 76px "Prompt", "Noto Sans Thai", sans-serif';
  saCtx.textAlign = 'center';
  saCtx.textBaseline = 'middle';
  saCtx.shadowColor = 'rgba(0,0,0,0.45)';
  saCtx.shadowBlur = 6;
  saCtx.shadowOffsetY = 3;
  saCtx.fillText('อาคารสันตุสสโก', 384, 82);
  const santussakoSignTex = new THREE.CanvasTexture(santCanvas);
  santussakoSignTex.colorSpace = THREE.SRGBColorSpace;
  santussakoSignTex.anisotropy = maxAnisotropy;

  // 12. Phra Witsanu Prayer Plaque ("คาถาบูชาองค์พระวิษณุกรรม")
  const wpCanvas = document.createElement('canvas');
  wpCanvas.width = 512;
  wpCanvas.height = 240;
  const wpCtx = wpCanvas.getContext('2d')!;
  wpCtx.fillStyle = '#18181b';
  wpCtx.fillRect(0, 0, 512, 240);
  wpCtx.strokeStyle = '#d4af37';
  wpCtx.lineWidth = 6;
  wpCtx.strokeRect(8, 8, 496, 224);
  wpCtx.fillStyle = '#facc15';
  wpCtx.textAlign = 'center';
  wpCtx.textBaseline = 'middle';
  wpCtx.font = 'bold 34px "Prompt", "Noto Sans Thai", sans-serif';
  wpCtx.fillText('คาถาบูชาองค์พระวิษณุกรรม', 256, 52);
  wpCtx.fillStyle = '#fde68a';
  wpCtx.font = '20px "Noto Sans Thai", sans-serif';
  wpCtx.fillText('นะโม ตัสสะ ภะคะวะโต อะระหะโต สัมมาสัมพุทธัสสะ (๓ จบ)', 256, 102);
  wpCtx.fillText('โอม คุรุ วิษณุกรรม เทวา นะมามิหัง', 256, 144);
  wpCtx.fillText('สิทธะกัมมัง ปะสิทธิเม สาธุ สาธุ สาธุ', 256, 186);
  const witsanuPlaqueTex = new THREE.CanvasTexture(wpCanvas);
  witsanuPlaqueTex.colorSpace = THREE.SRGBColorSpace;
  witsanuPlaqueTex.anisotropy = maxAnisotropy;

  // 13. Rear College Monument Sign (ถ.โพนพิสัย: golden emblem + "วิทยาลัยเทคนิคอุดรธานี" + "สำนักงานคณะกรรมการการอาชีวศึกษา กระทรวงศึกษาธิการ")
  const rearCanvas = document.createElement('canvas');
  rearCanvas.width = 1024;
  rearCanvas.height = 340;
  const rSignCtx = rearCanvas.getContext('2d')!;
  const rGrad = rSignCtx.createLinearGradient(0, 0, 1024, 340);
  rGrad.addColorStop(0, '#121418');
  rGrad.addColorStop(0.5, '#1d2026');
  rGrad.addColorStop(1, '#101216');
  rSignCtx.fillStyle = rGrad;
  rSignCtx.fillRect(0, 0, 1024, 340);

  // Subtle golden circular OVEC emblem at top center
  rSignCtx.save();
  rSignCtx.translate(512, 58);
  rSignCtx.strokeStyle = '#fbbf24';
  rSignCtx.lineWidth = 4;
  rSignCtx.beginPath();
  rSignCtx.arc(0, 0, 32, 0, Math.PI * 2);
  rSignCtx.stroke();
  rSignCtx.fillStyle = '#d97706';
  rSignCtx.beginPath();
  rSignCtx.arc(0, 0, 22, 0, Math.PI * 2);
  rSignCtx.fill();
  rSignCtx.fillStyle = '#fef3c7';
  rSignCtx.beginPath();
  rSignCtx.moveTo(0, -14);
  rSignCtx.lineTo(10, 10);
  rSignCtx.lineTo(-10, 10);
  rSignCtx.closePath();
  rSignCtx.fill();
  rSignCtx.restore();

  // Main golden Thai title
  const rGold = rSignCtx.createLinearGradient(0, 110, 0, 210);
  rGold.addColorStop(0, '#fef08a');
  rGold.addColorStop(0.5, '#f59e0b');
  rGold.addColorStop(1, '#b45309');
  rSignCtx.fillStyle = rGold;
  rSignCtx.font = 'bold 82px "Prompt", "Noto Sans Thai", sans-serif';
  rSignCtx.textAlign = 'center';
  rSignCtx.textBaseline = 'middle';
  rSignCtx.shadowColor = 'rgba(0,0,0,0.8)';
  rSignCtx.shadowBlur = 8;
  rSignCtx.shadowOffsetY = 3;
  rSignCtx.fillText('วิทยาลัยเทคนิคอุดรธานี', 512, 165);

  // Secondary subtitle
  rSignCtx.font = 'bold 31px "Prompt", "Noto Sans Thai", sans-serif';
  rSignCtx.fillStyle = '#fbbf24';
  rSignCtx.fillText('สำนักงานคณะกรรมการการอาชีวศึกษา  กระทรวงศึกษาธิการ', 512, 268);

  const rearCollegeSignTex = new THREE.CanvasTexture(rearCanvas);
  rearCollegeSignTex.colorSpace = THREE.SRGBColorSpace;
  rearCollegeSignTex.anisotropy = maxAnisotropy;

  // 14. Building 6 Parapet Sign ("แผนกอิเล็กทรอนิกส์ / ELECTRONICS DEPARTMENT")
  const d6Canvas = document.createElement('canvas');
  d6Canvas.width = 512;
  d6Canvas.height = 96;
  const d6Ctx = d6Canvas.getContext('2d')!;
  d6Ctx.fillStyle = '#f2efe7';
  d6Ctx.fillRect(0, 0, 512, 96);
  d6Ctx.fillStyle = '#1e293b';
  d6Ctx.textAlign = 'center';
  d6Ctx.textBaseline = 'middle';
  d6Ctx.font = 'bold 30px "Prompt", "Noto Sans Thai", sans-serif';
  d6Ctx.fillText('แผนกวิชาอิเล็กทรอนิกส์', 256, 36);
  d6Ctx.font = 'bold 20px "Prompt", sans-serif';
  d6Ctx.fillStyle = '#334155';
  d6Ctx.fillText('ELECTRONICS DEPARTMENT', 256, 68);
  const dept6SignTex = new THREE.CanvasTexture(d6Canvas);
  dept6SignTex.colorSpace = THREE.SRGBColorSpace;
  dept6SignTex.anisotropy = maxAnisotropy;

  // 15. Building 10 Sandstone / Stacked-Brick Pillar Cladding Texture
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 128;
  stoneCanvas.height = 256;
  const stCtx = stoneCanvas.getContext('2d')!;
  stCtx.fillStyle = '#c5a47e';
  stCtx.fillRect(0, 0, 128, 256);
  const stonePalette = ['#d4b792', '#b8926a', '#c9aa84', '#a8825b', '#dec5a4'];
  const rowH = 16;
  for (let row = 0; row < 256 / rowH; row++) {
    const offset = (row % 2) * 24;
    for (let col = -1; col < 4; col++) {
      const idx = (row * 7 + col * 3 + 10) % stonePalette.length;
      stCtx.fillStyle = stonePalette[Math.abs(idx)];
      stCtx.fillRect(col * 44 + offset + 2, row * rowH + 1, 41, rowH - 2);
    }
  }
  const stonePillarTex = new THREE.CanvasTexture(stoneCanvas);
  stonePillarTex.wrapS = THREE.RepeatWrapping;
  stonePillarTex.wrapT = THREE.RepeatWrapping;
  stonePillarTex.repeat.set(1, 3);
  stonePillarTex.colorSpace = THREE.SRGBColorSpace;
  stonePillarTex.anisotropy = maxAnisotropy;

  // 16. Building 10 Ground-Floor Diamond Security Grille Window Texture
  const grilleCanvas = document.createElement('canvas');
  grilleCanvas.width = 256;
  grilleCanvas.height = 160;
  const grCtx = grilleCanvas.getContext('2d')!;
  grCtx.fillStyle = '#24343d';
  grCtx.fillRect(0, 0, 256, 160);
  // Subtle interior glass reflection
  const grGrad = grCtx.createLinearGradient(0, 0, 256, 160);
  grGrad.addColorStop(0, 'rgba(148, 197, 204, 0.16)');
  grGrad.addColorStop(1, 'rgba(15, 23, 42, 0.05)');
  grCtx.fillStyle = grGrad;
  grCtx.fillRect(0, 0, 256, 160);
  // White diamond criss-cross security bars
  grCtx.strokeStyle = '#e2e8f0';
  grCtx.lineWidth = 3;
  for (let x = -160; x <= 416; x += 28) {
    grCtx.beginPath();
    grCtx.moveTo(x, 0);
    grCtx.lineTo(x + 160, 160);
    grCtx.stroke();
    grCtx.beginPath();
    grCtx.moveTo(x, 160);
    grCtx.lineTo(x + 160, 0);
    grCtx.stroke();
  }
  // Outer and center mullions
  grCtx.strokeStyle = '#cbd5e1';
  grCtx.lineWidth = 8;
  grCtx.strokeRect(4, 4, 248, 152);
  grCtx.fillStyle = '#cbd5e1';
  grCtx.fillRect(124, 0, 8, 160);
  const grilleWindowTex = new THREE.CanvasTexture(grilleCanvas);
  grilleWindowTex.colorSpace = THREE.SRGBColorSpace;
  grilleWindowTex.anisotropy = maxAnisotropy;

  // 17. Building 10 Corrugated Roll-Up Shutter Door Texture
  const shutCanvas = document.createElement('canvas');
  shutCanvas.width = 128;
  shutCanvas.height = 160;
  const shuCtx = shutCanvas.getContext('2d')!;
  shuCtx.fillStyle = '#a89378';
  shuCtx.fillRect(0, 0, 128, 160);
  for (let y = 0; y < 160; y += 8) {
    shuCtx.fillStyle = 'rgba(255,255,255,0.14)';
    shuCtx.fillRect(0, y, 128, 2);
    shuCtx.fillStyle = 'rgba(0,0,0,0.2)';
    shuCtx.fillRect(0, y + 6, 128, 2);
  }
  const rollShutterTex = new THREE.CanvasTexture(shutCanvas);
  rollShutterTex.colorSpace = THREE.SRGBColorSpace;
  rollShutterTex.anisotropy = maxAnisotropy;

  // 18. Building 15 Horizontal Louver Sunshade Texture (แผงกันแดดระแนงเหล็กแนวนอน)
  const louverCanvas = document.createElement('canvas');
  louverCanvas.width = 128;
  louverCanvas.height = 128;
  const lvCtx = louverCanvas.getContext('2d')!;
  lvCtx.fillStyle = '#334155';
  lvCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 12) {
    lvCtx.fillStyle = '#cbd5e1';
    lvCtx.fillRect(0, y, 128, 4);
    lvCtx.fillStyle = '#64748b';
    lvCtx.fillRect(0, y + 4, 128, 3);
  }
  // Vertical louver frame ribs
  lvCtx.fillStyle = '#94a3b8';
  lvCtx.fillRect(0, 0, 4, 128);
  lvCtx.fillRect(62, 0, 4, 128);
  const louverSunshadeTex = new THREE.CanvasTexture(louverCanvas);
  louverSunshadeTex.wrapS = THREE.RepeatWrapping;
  louverSunshadeTex.wrapT = THREE.RepeatWrapping;
  louverSunshadeTex.repeat.set(6, 1);
  louverSunshadeTex.colorSpace = THREE.SRGBColorSpace;
  louverSunshadeTex.anisotropy = maxAnisotropy;

  // 19. Building 15 Dense Multi-Pane Window Ribbon Texture
  const mpCanvas = document.createElement('canvas');
  mpCanvas.width = 256;
  mpCanvas.height = 128;
  const mpCtx = mpCanvas.getContext('2d')!;
  mpCtx.fillStyle = '#2b3a44';
  mpCtx.fillRect(0, 0, 256, 128);
  // Subtle sky reflection
  const mpGrad = mpCtx.createLinearGradient(0, 0, 0, 128);
  mpGrad.addColorStop(0, 'rgba(148, 197, 214, 0.2)');
  mpGrad.addColorStop(1, 'rgba(15, 23, 42, 0.08)');
  mpCtx.fillStyle = mpGrad;
  mpCtx.fillRect(0, 0, 256, 128);
  // Vertical aluminum mullions
  mpCtx.fillStyle = '#cbd5e1';
  for (let x = 0; x <= 256; x += 32) {
    mpCtx.fillRect(x, 0, 4, 128);
  }
  // Horizontal transom bar
  mpCtx.fillRect(0, 36, 256, 5);
  mpCtx.fillRect(0, 0, 256, 5);
  mpCtx.fillRect(0, 123, 256, 5);
  const multiPaneWinTex = new THREE.CanvasTexture(mpCanvas);
  multiPaneWinTex.wrapS = THREE.RepeatWrapping;
  multiPaneWinTex.wrapT = THREE.ClampToEdgeWrapping;
  multiPaneWinTex.repeat.set(3, 1);
  multiPaneWinTex.colorSpace = THREE.SRGBColorSpace;
  multiPaneWinTex.anisotropy = maxAnisotropy;

  // 20. Building 15 Vertical Recruitment Banner ("เทคนิคอุดรธานี เปิดรับสมัคร")
  const abCanvas = document.createElement('canvas');
  abCanvas.width = 256;
  abCanvas.height = 512;
  const abCtx = abCanvas.getContext('2d')!;
  const abBg = abCtx.createLinearGradient(0, 0, 0, 512);
  abBg.addColorStop(0, '#e0f2fe');
  abBg.addColorStop(0.55, '#bae6fd');
  abBg.addColorStop(0.85, '#f8fafc');
  abBg.addColorStop(1, '#e2e8f0');
  abCtx.fillStyle = abBg;
  abCtx.fillRect(0, 0, 256, 512);

  // Diagonal dynamic blue/orange accent shapes
  abCtx.fillStyle = '#0284c7';
  abCtx.beginPath();
  abCtx.moveTo(0, 0);
  abCtx.lineTo(256, 0);
  abCtx.lineTo(256, 95);
  abCtx.lineTo(0, 125);
  abCtx.closePath();
  abCtx.fill();

  abCtx.fillStyle = '#ffffff';
  abCtx.textAlign = 'center';
  abCtx.font = 'bold 28px "Prompt", "Noto Sans Thai", sans-serif';
  abCtx.fillText('เทคนิคอุดรธานี', 128, 48);

  abCtx.fillStyle = '#ea580c';
  abCtx.font = 'bold 34px "Prompt", "Noto Sans Thai", sans-serif';
  abCtx.fillText('เปิดรับสมัคร', 128, 152);

  abCtx.fillStyle = '#0f172a';
  abCtx.font = 'bold 22px "Prompt", "Noto Sans Thai", sans-serif';
  abCtx.fillText('ปวช. • ปวส.', 128, 192);

  // Stylized graphic blocks representing student silhouettes & info grid
  abCtx.fillStyle = '#1e3a8a';
  abCtx.fillRect(24, 224, 208, 130);
  abCtx.fillStyle = '#38bdf8';
  abCtx.fillRect(34, 236, 88, 106);
  abCtx.fillStyle = '#f59e0b';
  abCtx.fillRect(134, 236, 88, 106);

  abCtx.fillStyle = '#ffffff';
  abCtx.font = 'bold 18px "Prompt", "Noto Sans Thai", sans-serif';
  abCtx.fillText('แผนกวิชาช่างยนต์', 128, 392);

  // Red-orange footer strip matching photo
  abCtx.fillStyle = '#dc2626';
  abCtx.fillRect(0, 444, 256, 68);
  abCtx.fillStyle = '#ffffff';
  abCtx.font = 'bold 18px "Prompt", "Noto Sans Thai", sans-serif';
  abCtx.fillText('วิทยาลัยเทคนิคอุดรธานี', 128, 484);

  const autoBannerTex = new THREE.CanvasTexture(abCanvas);
  autoBannerTex.colorSpace = THREE.SRGBColorSpace;
  autoBannerTex.anisotropy = maxAnisotropy;

  // 21. Building 9 Industrial Horizontal Ventilation Louvers (บานเกล็ดระบายอากาศสีครีม)
  const ilCanvas = document.createElement('canvas');
  ilCanvas.width = 256;
  ilCanvas.height = 256;
  const ilCtx = ilCanvas.getContext('2d')!;
  ilCtx.fillStyle = '#cfc5b2';
  ilCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 22) {
    ilCtx.fillStyle = '#e6decb';
    ilCtx.fillRect(0, y, 256, 13);
    ilCtx.fillStyle = '#5c5346';
    ilCtx.fillRect(0, y + 13, 256, 9);
  }
  const industrialLouverTex = new THREE.CanvasTexture(ilCanvas);
  industrialLouverTex.wrapS = THREE.RepeatWrapping;
  industrialLouverTex.wrapT = THREE.RepeatWrapping;
  industrialLouverTex.repeat.set(2, 1);
  industrialLouverTex.colorSpace = THREE.SRGBColorSpace;
  industrialLouverTex.anisotropy = maxAnisotropy;

  // 22. Building 9 Signboard ("ศูนย์ทดสอบมาตรฐานฝีมือแรงงาน")
  const wsCanvas = document.createElement('canvas');
  wsCanvas.width = 512;
  wsCanvas.height = 192;
  const wsCtx = wsCanvas.getContext('2d')!;
  wsCtx.fillStyle = '#1e3a8a';
  wsCtx.fillRect(0, 0, 512, 192);
  wsCtx.strokeStyle = '#dc2626';
  wsCtx.lineWidth = 10;
  wsCtx.strokeRect(5, 5, 502, 182);
  wsCtx.fillStyle = '#ffffff';
  wsCtx.textAlign = 'center';
  wsCtx.textBaseline = 'middle';
  wsCtx.font = 'bold 34px "Prompt", "Noto Sans Thai", sans-serif';
  wsCtx.fillText('ศูนย์ทดสอบมาตรฐานฝีมือแรงงาน', 256, 60);
  wsCtx.font = 'bold 20px "Prompt", sans-serif';
  wsCtx.fillStyle = '#fde68a';
  wsCtx.fillText('Authorized Welder Approval Examining Center', 256, 108);
  wsCtx.font = 'bold 22px "Prompt", "Noto Sans Thai", sans-serif';
  wsCtx.fillStyle = '#f87171';
  wsCtx.fillText('แผนกวิชาเทคนิคอุตสาหกรรม', 256, 150);
  const weldingSignTex = new THREE.CanvasTexture(wsCanvas);
  weldingSignTex.colorSpace = THREE.SRGBColorSpace;
  weldingSignTex.anisotropy = maxAnisotropy;

  // 23. Building 9 Yellow-and-Black Hazard Stripe Column Texture
  const hzCanvas = document.createElement('canvas');
  hzCanvas.width = 64;
  hzCanvas.height = 128;
  const hzCtx = hzCanvas.getContext('2d')!;
  hzCtx.fillStyle = '#eab308';
  hzCtx.fillRect(0, 0, 64, 128);
  hzCtx.fillStyle = '#18181b';
  for (let y = -64; y < 192; y += 32) {
    hzCtx.beginPath();
    hzCtx.moveTo(0, y);
    hzCtx.lineTo(64, y + 32);
    hzCtx.lineTo(64, y + 48);
    hzCtx.lineTo(0, y + 16);
    hzCtx.closePath();
    hzCtx.fill();
  }
  const hazardStripeTex = new THREE.CanvasTexture(hzCanvas);
  hazardStripeTex.wrapS = THREE.RepeatWrapping;
  hazardStripeTex.wrapT = THREE.RepeatWrapping;
  hazardStripeTex.repeat.set(1, 2);
  hazardStripeTex.colorSpace = THREE.SRGBColorSpace;
  hazardStripeTex.anisotropy = maxAnisotropy;

  // 24. Building 8 Dark-Blue Grid Curtain-Wall Stairwell Glass Texture
  const bcCanvas = document.createElement('canvas');
  bcCanvas.width = 128;
  bcCanvas.height = 256;
  const bcCtx = bcCanvas.getContext('2d')!;
  bcCtx.fillStyle = '#163554';
  bcCtx.fillRect(0, 0, 128, 256);
  const bcGrad = bcCtx.createLinearGradient(0, 0, 128, 256);
  bcGrad.addColorStop(0, 'rgba(96, 165, 250, 0.28)');
  bcGrad.addColorStop(1, 'rgba(15, 23, 42, 0.12)');
  bcCtx.fillStyle = bcGrad;
  bcCtx.fillRect(0, 0, 128, 256);
  bcCtx.strokeStyle = '#94a3b8';
  bcCtx.lineWidth = 4;
  for (let x = 0; x <= 128; x += 32) {
    bcCtx.beginPath();
    bcCtx.moveTo(x, 0);
    bcCtx.lineTo(x, 256);
    bcCtx.stroke();
  }
  for (let y = 0; y <= 256; y += 32) {
    bcCtx.beginPath();
    bcCtx.moveTo(0, y);
    bcCtx.lineTo(128, y);
    bcCtx.stroke();
  }
  const blueCurtainGlassTex = new THREE.CanvasTexture(bcCanvas);
  blueCurtainGlassTex.wrapS = THREE.RepeatWrapping;
  blueCurtainGlassTex.wrapT = THREE.RepeatWrapping;
  blueCurtainGlassTex.repeat.set(1, 2);
  blueCurtainGlassTex.colorSpace = THREE.SRGBColorSpace;
  blueCurtainGlassTex.anisotropy = maxAnisotropy;

  // 25. Rear Gate Community Banner ("รวมพลังเยาวชนไทย ใช้ชีวิตอย่างรู้ค่า")
  const rgCanvas = document.createElement('canvas');
  rgCanvas.width = 512;
  rgCanvas.height = 160;
  const rgCtx = rgCanvas.getContext('2d')!;
  rgCtx.fillStyle = '#f8fafc';
  rgCtx.fillRect(0, 0, 210, 160);
  rgCtx.fillStyle = '#1e1b4b';
  rgCtx.fillRect(210, 0, 302, 160);
  // Yellow bottom strip
  rgCtx.fillStyle = '#facc15';
  rgCtx.fillRect(0, 130, 512, 30);
  // Left crest circle + label
  rgCtx.fillStyle = '#2563eb';
  rgCtx.beginPath();
  rgCtx.arc(46, 62, 24, 0, Math.PI * 2);
  rgCtx.fill();
  rgCtx.fillStyle = '#1e3a8a';
  rgCtx.textAlign = 'center';
  rgCtx.font = 'bold 20px "Prompt", "Noto Sans Thai", sans-serif';
  rgCtx.fillText('รวมพลังไทย', 135, 48);
  rgCtx.font = 'bold 16px "Prompt", "Noto Sans Thai", sans-serif';
  rgCtx.fillStyle = '#b91c1c';
  rgCtx.fillText('พ้นภัยยาเสพติด', 135, 86);
  // Right bold yellow headline
  rgCtx.fillStyle = '#fde047';
  rgCtx.font = 'bold 26px "Prompt", "Noto Sans Thai", sans-serif';
  rgCtx.fillText('รวมพลังเยาวชนไทย', 362, 40);
  rgCtx.fillStyle = '#ffffff';
  rgCtx.font = 'bold 22px "Prompt", "Noto Sans Thai", sans-serif';
  rgCtx.fillText('ใช้ชีวิตอย่างรู้ค่า', 362, 76);
  rgCtx.fillStyle = '#fef08a';
  rgCtx.fillText('ไม่พึ่งพายาเสพติด', 362, 108);
  rgCtx.fillStyle = '#0f172a';
  rgCtx.font = 'bold 14px "Prompt", "Noto Sans Thai", sans-serif';
  rgCtx.fillText('สายด่วนแจ้งเบาะแสยาเสพติด โทร. 1386  •  บำบัดรักษา โทร. 1165', 256, 146);

  const rearGateBannerTex = new THREE.CanvasTexture(rgCanvas);
  rearGateBannerTex.colorSpace = THREE.SRGBColorSpace;
  rearGateBannerTex.anisotropy = maxAnisotropy;

  // 26. Building 14 Cobalt-Blue Square Ceramic Tile Tower Texture
  const btCanvas = document.createElement('canvas');
  btCanvas.width = 128;
  btCanvas.height = 256;
  const btCtx = btCanvas.getContext('2d')!;
  btCtx.fillStyle = '#244d8f';
  btCtx.fillRect(0, 0, 128, 256);
  const tilePal = ['#234c8e', '#2957a3', '#1e427d', '#2b5ca8'];
  const tileSz = 16;
  for (let ty = 0; ty < 256 / tileSz; ty++) {
    for (let tx = 0; tx < 128 / tileSz; tx++) {
      const idx = (tx * 5 + ty * 3) % tilePal.length;
      btCtx.fillStyle = tilePal[idx];
      btCtx.fillRect(tx * tileSz + 1, ty * tileSz + 1, tileSz - 2, tileSz - 2);
    }
  }
  const blueTileTex = new THREE.CanvasTexture(btCanvas);
  blueTileTex.wrapS = THREE.RepeatWrapping;
  blueTileTex.wrapT = THREE.RepeatWrapping;
  blueTileTex.repeat.set(2, 4);
  blueTileTex.colorSpace = THREE.SRGBColorSpace;
  blueTileTex.anisotropy = maxAnisotropy;

  // 27. Building 14 X-Cross Concrete Balcony Railing Texture
  const xrCanvas = document.createElement('canvas');
  xrCanvas.width = 128;
  xrCanvas.height = 128;
  const xrCtx = xrCanvas.getContext('2d')!;
  xrCtx.fillStyle = '#334155';
  xrCtx.fillRect(0, 0, 128, 128);
  xrCtx.strokeStyle = '#efeae0';
  xrCtx.lineWidth = 14;
  xrCtx.strokeRect(7, 7, 114, 114);
  xrCtx.lineWidth = 12;
  xrCtx.beginPath();
  xrCtx.moveTo(8, 8);
  xrCtx.lineTo(120, 120);
  xrCtx.moveTo(120, 8);
  xrCtx.lineTo(8, 120);
  xrCtx.stroke();
  const xRailingTex = new THREE.CanvasTexture(xrCanvas);
  xRailingTex.wrapS = THREE.RepeatWrapping;
  xRailingTex.wrapT = THREE.ClampToEdgeWrapping;
  xRailingTex.repeat.set(3, 1);
  xRailingTex.colorSpace = THREE.SRGBColorSpace;
  xRailingTex.anisotropy = maxAnisotropy;

  // 28. Building 2 Side Utility Booth Royal-Blue Horizontal Siding Texture
  const bsCanvas = document.createElement('canvas');
  bsCanvas.width = 128;
  bsCanvas.height = 128;
  const bsCtx = bsCanvas.getContext('2d')!;
  bsCtx.fillStyle = '#1d4ed8';
  bsCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    bsCtx.fillStyle = 'rgba(255,255,255,0.12)';
    bsCtx.fillRect(0, y, 128, 3);
    bsCtx.fillStyle = 'rgba(15,23,42,0.22)';
    bsCtx.fillRect(0, y + 13, 128, 3);
  }
  const blueSidingTex = new THREE.CanvasTexture(bsCanvas);
  blueSidingTex.colorSpace = THREE.SRGBColorSpace;
  blueSidingTex.anisotropy = maxAnisotropy;

  // 29. Building 5 Terracotta Red Brick Accent Wall Texture
  const rbCanvas = document.createElement('canvas');
  rbCanvas.width = 128;
  rbCanvas.height = 128;
  const rbCtx = rbCanvas.getContext('2d')!;
  rbCtx.fillStyle = '#8b3e26';
  rbCtx.fillRect(0, 0, 128, 128);
  const brPal = ['#9e492e', '#843922', '#b05536', '#7a331d'];
  for (let row = 0; row < 16; row++) {
    const off = (row % 2) * 16;
    for (let col = -1; col < 5; col++) {
      rbCtx.fillStyle = brPal[Math.abs((row * 5 + col * 3) % brPal.length)];
      rbCtx.fillRect(col * 32 + off + 1, row * 8 + 1, 30, 6);
    }
  }
  const redBrickTex = new THREE.CanvasTexture(rbCanvas);
  redBrickTex.wrapS = THREE.RepeatWrapping;
  redBrickTex.wrapT = THREE.RepeatWrapping;
  redBrickTex.repeat.set(2, 2);
  redBrickTex.colorSpace = THREE.SRGBColorSpace;
  redBrickTex.anisotropy = maxAnisotropy;

  // 30. Building 1 Left 2nd-Floor Vibrant Orange Slatted Board
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = 512;
  aoCanvas.height = 240;
  const aoCtx = aoCanvas.getContext('2d')!;
  aoCtx.fillStyle = '#ea6e1d';
  aoCtx.fillRect(0, 0, 512, 240);
  for (let y = 0; y < 240; y += 16) {
    aoCtx.fillStyle = 'rgba(0,0,0,0.12)';
    aoCtx.fillRect(0, y + 13, 512, 3);
  }
  // Top emblem & Thai project title
  aoCtx.fillStyle = '#fbbf24';
  aoCtx.beginPath();
  aoCtx.arc(256, 36, 18, 0, Math.PI * 2);
  aoCtx.fill();
  aoCtx.fillStyle = '#ffffff';
  aoCtx.textAlign = 'center';
  aoCtx.textBaseline = 'middle';
  aoCtx.font = 'bold 24px "Prompt", "Noto Sans Thai", sans-serif';
  aoCtx.fillText('โครงการอาชีวศึกษาเพื่อพัฒนาวิชาชีพ', 256, 94);
  aoCtx.font = 'bold 28px "Prompt", "Noto Sans Thai", sans-serif';
  aoCtx.fillStyle = '#fef08a';
  aoCtx.fillText('วิทยาลัยเทคนิคอุดรธานี', 256, 142);
  aoCtx.font = 'bold 20px "Prompt", "Noto Sans Thai", sans-serif';
  aoCtx.fillStyle = '#ffffff';
  aoCtx.fillText('อุดรธานี • มุ่งมั่นสู่ความเป็นเลิศทางวิชาชีพ', 256, 190);
  const adminOrangeSignTex = new THREE.CanvasTexture(aoCanvas);
  adminOrangeSignTex.colorSpace = THREE.SRGBColorSpace;
  adminOrangeSignTex.anisotropy = maxAnisotropy;

  // 31. Building 1 Blue Admissions Sign ("สมัครเรียนได้ที่นี่")
  const apCanvas = document.createElement('canvas');
  apCanvas.width = 512;
  apCanvas.height = 128;
  const apCtx = apCanvas.getContext('2d')!;
  const apGrad = apCtx.createLinearGradient(0, 0, 512, 0);
  apGrad.addColorStop(0, '#0284c7');
  apGrad.addColorStop(0.5, '#0ea5e9');
  apGrad.addColorStop(1, '#0284c7');
  apCtx.fillStyle = apGrad;
  apCtx.fillRect(0, 0, 512, 128);
  apCtx.strokeStyle = '#ffffff';
  apCtx.lineWidth = 6;
  apCtx.strokeRect(4, 4, 504, 120);
  // Red pin icon on left & orange arrow on right
  apCtx.fillStyle = '#ef4444';
  apCtx.beginPath();
  apCtx.arc(46, 56, 18, 0, Math.PI * 2);
  apCtx.fill();
  apCtx.fillStyle = '#f97316';
  apCtx.beginPath();
  apCtx.moveTo(458, 28);
  apCtx.lineTo(486, 66);
  apCtx.lineTo(472, 66);
  apCtx.lineTo(472, 102);
  apCtx.lineTo(444, 102);
  apCtx.lineTo(444, 66);
  apCtx.lineTo(430, 66);
  apCtx.closePath();
  apCtx.fill();
  apCtx.fillStyle = '#ffffff';
  apCtx.textAlign = 'center';
  apCtx.textBaseline = 'middle';
  apCtx.font = 'bold 40px "Prompt", "Noto Sans Thai", sans-serif';
  apCtx.fillText('สมัครเรียนได้ที่นี่', 244, 54);
  apCtx.font = 'bold 18px "Prompt", "Noto Sans Thai", sans-serif';
  apCtx.fillStyle = '#e0f2fe';
  apCtx.fillText('งานทะเบียนและแนะแนวการศึกษา', 244, 96);
  const adminApplySignTex = new THREE.CanvasTexture(apCanvas);
  adminApplySignTex.colorSpace = THREE.SRGBColorSpace;
  adminApplySignTex.anisotropy = maxAnisotropy;

  // 32. Landmark 20 Buddha Shrine Dark Bronze Nameplate ("พระพุทธพิทักษ์มงคลโลกนาถ")
  const bpCanvas = document.createElement('canvas');
  bpCanvas.width = 512;
  bpCanvas.height = 104;
  const bpCtx = bpCanvas.getContext('2d')!;
  bpCtx.fillStyle = '#292524';
  bpCtx.fillRect(0, 0, 512, 104);
  bpCtx.strokeStyle = '#ca8a04';
  bpCtx.lineWidth = 4;
  bpCtx.strokeRect(5, 5, 502, 94);
  const bpGrad = bpCtx.createLinearGradient(0, 24, 0, 82);
  bpGrad.addColorStop(0, '#fde047');
  bpGrad.addColorStop(0.55, '#eab308');
  bpGrad.addColorStop(1, '#a16207');
  bpCtx.fillStyle = bpGrad;
  bpCtx.font = 'bold 34px "Prompt", "Noto Sans Thai", sans-serif';
  bpCtx.textAlign = 'center';
  bpCtx.textBaseline = 'middle';
  bpCtx.fillText('พระพุทธพิทักษ์มงคลโลกนาถ', 256, 54);
  const buddhaPlaqueTex = new THREE.CanvasTexture(bpCanvas);
  buddhaPlaqueTex.colorSpace = THREE.SRGBColorSpace;
  buddhaPlaqueTex.anisotropy = maxAnisotropy;

  // 33. Main Gate Directional Signs ("ทางเข้า" & "ทางออก")
  const makeGateDirTex = (label: string, arrowDir: 'up' | 'down') => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const x = c.getContext('2d')!;
    x.fillStyle = '#1e3a8a';
    x.fillRect(0, 0, 256, 128);
    x.strokeStyle = '#ffffff';
    x.lineWidth = 6;
    x.strokeRect(5, 5, 246, 118);
    x.fillStyle = '#ffffff';
    x.font = 'bold 52px "Prompt", "Noto Sans Thai", sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(label, 128, 52);
    x.font = 'bold 26px "Prompt", "Noto Sans Thai", sans-serif';
    x.fillStyle = '#fde047';
    x.fillText(arrowDir === 'up' ? '▲ IN' : '▼ OUT', 128, 98);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };
  const gateEnterSignTex = makeGateDirTex('ทางเข้า', 'up');
  const gateExitSignTex = makeGateDirTex('ทางออก', 'down');

  // 34. Main Gate Median Keep-Left & No-Parking Notice Board
  const gmCanvas = document.createElement('canvas');
  gmCanvas.width = 160;
  gmCanvas.height = 280;
  const gmCtx = gmCanvas.getContext('2d')!;
  gmCtx.fillStyle = '#f8fafc';
  gmCtx.fillRect(0, 0, 160, 280);
  gmCtx.strokeStyle = '#94a3b8';
  gmCtx.lineWidth = 5;
  gmCtx.strokeRect(3, 3, 154, 274);
  // Blue circular keep-left sign at top
  gmCtx.fillStyle = '#1d4ed8';
  gmCtx.beginPath();
  gmCtx.arc(80, 56, 36, 0, Math.PI * 2);
  gmCtx.fill();
  gmCtx.fillStyle = '#ffffff';
  gmCtx.font = 'bold 42px sans-serif';
  gmCtx.textAlign = 'center';
  gmCtx.textBaseline = 'middle';
  gmCtx.fillText('↙', 80, 58);
  // Red no-parking / speed warning badge at bottom
  gmCtx.fillStyle = '#dc2626';
  gmCtx.beginPath();
  gmCtx.arc(80, 200, 26, 0, Math.PI * 2);
  gmCtx.fill();
  gmCtx.fillStyle = '#ffffff';
  gmCtx.fillRect(62, 196, 36, 8);
  gmCtx.fillStyle = '#1e293b';
  gmCtx.font = 'bold 20px "Prompt", "Noto Sans Thai", sans-serif';
  gmCtx.fillText('ชะลอความเร็ว', 80, 128);
  gmCtx.fillStyle = '#b91c1c';
  gmCtx.font = 'bold 22px "Prompt", "Noto Sans Thai", sans-serif';
  gmCtx.fillText('ห้ามจอด', 80, 248);
  const gateMedianSignTex = new THREE.CanvasTexture(gmCanvas);
  gateMedianSignTex.colorSpace = THREE.SRGBColorSpace;
  gateMedianSignTex.anisotropy = maxAnisotropy;

  // 35. Main Gate Right Fence Traffic Safety Banner
  const gsCanvas = document.createElement('canvas');
  gsCanvas.width = 512;
  gsCanvas.height = 140;
  const gsCtx = gsCanvas.getContext('2d')!;
  gsCtx.fillStyle = '#f8fafc';
  gsCtx.fillRect(0, 0, 512, 140);
  gsCtx.fillStyle = '#1d4ed8';
  gsCtx.fillRect(0, 0, 512, 46);
  gsCtx.strokeStyle = '#2563eb';
  gsCtx.lineWidth = 4;
  gsCtx.strokeRect(2, 2, 508, 136);
  gsCtx.fillStyle = '#ffffff';
  gsCtx.font = 'bold 26px "Prompt", "Noto Sans Thai", sans-serif';
  gsCtx.textAlign = 'center';
  gsCtx.textBaseline = 'middle';
  gsCtx.fillText('จุดอาสาจราจรและความปลอดภัย', 256, 24);
  gsCtx.fillStyle = '#1e3a8a';
  gsCtx.font = 'bold 22px "Prompt", "Noto Sans Thai", sans-serif';
  gsCtx.fillText('วิทยาลัยเทคนิคอุดรธานี • ขับขี่ปลอดภัย สวมหมวกนิรภัย', 256, 94);
  const gateSafetyBannerTex = new THREE.CanvasTexture(gsCanvas);
  gateSafetyBannerTex.colorSpace = THREE.SRGBColorSpace;
  gateSafetyBannerTex.anisotropy = maxAnisotropy;

  // 36. Public Relations Office Signboard ("งานประชาสัมพันธ์")
  const prCanvas = document.createElement('canvas');
  prCanvas.width = 512;
  prCanvas.height = 128;
  const prCtx = prCanvas.getContext('2d')!;
  prCtx.fillStyle = '#292320';
  prCtx.fillRect(0, 0, 512, 128);
  prCtx.strokeStyle = '#a89060';
  prCtx.lineWidth = 5;
  prCtx.strokeRect(4, 4, 504, 120);
  // Small circular college emblem on left
  prCtx.fillStyle = '#d4af37';
  prCtx.beginPath();
  prCtx.arc(48, 64, 22, 0, Math.PI * 2);
  prCtx.fill();
  prCtx.fillStyle = '#5a2323';
  prCtx.beginPath();
  prCtx.arc(48, 64, 14, 0, Math.PI * 2);
  prCtx.fill();
  // Crisp golden-cream Thai title
  prCtx.fillStyle = '#f5e6c4';
  prCtx.font = 'bold 42px "Prompt", "Noto Sans Thai", sans-serif';
  prCtx.textAlign = 'center';
  prCtx.textBaseline = 'middle';
  prCtx.fillText('งานประชาสัมพันธ์', 284, 56);
  prCtx.fillStyle = '#cbd5e1';
  prCtx.font = 'bold 18px "Prompt", sans-serif';
  prCtx.fillText('PUBLIC RELATIONS OFFICE', 284, 98);
  const prSignTex = new THREE.CanvasTexture(prCanvas);
  prSignTex.colorSpace = THREE.SRGBColorSpace;
  prSignTex.anisotropy = maxAnisotropy;

  // 37. Building 10 Construction & Civil Signboard ("ก่อสร้าง - โยธา / CONSTRUCTION & CIVIL")
  const csCanvas = document.createElement('canvas');
  csCanvas.width = 512;
  csCanvas.height = 160;
  const csCtx = csCanvas.getContext('2d')!;
  csCtx.fillStyle = '#18181b';
  csCtx.fillRect(0, 0, 512, 160);
  csCtx.strokeStyle = '#d97706';
  csCtx.lineWidth = 6;
  csCtx.strokeRect(5, 5, 502, 150);
  csCtx.fillStyle = '#f59e0b';
  csCtx.font = 'bold 54px "Prompt", "Noto Sans Thai", sans-serif';
  csCtx.textAlign = 'center';
  csCtx.textBaseline = 'middle';
  csCtx.fillText('ก่อสร้าง - โยธา', 256, 62);
  csCtx.fillStyle = '#fde68a';
  csCtx.font = 'bold 26px "Prompt", sans-serif';
  csCtx.fillText('CONSTRUCTION & CIVIL', 256, 118);
  const constructionSignTex = new THREE.CanvasTexture(csCanvas);
  constructionSignTex.colorSpace = THREE.SRGBColorSpace;
  constructionSignTex.anisotropy = maxAnisotropy;

  // 38. Building 10 Concrete Breeze-Block Ventilation Wall Texture
  const bbCanvas = document.createElement('canvas');
  bbCanvas.width = 128;
  bbCanvas.height = 128;
  const bbCtx = bbCanvas.getContext('2d')!;
  bbCtx.fillStyle = '#d6d3cb';
  bbCtx.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const bx = c * 32;
      const by = r * 32;
      bbCtx.strokeStyle = '#9ca3af';
      bbCtx.lineWidth = 2;
      bbCtx.strokeRect(bx + 1, by + 1, 30, 30);
      bbCtx.fillStyle = '#334155';
      bbCtx.fillRect(bx + 7, by + 7, 18, 18);
      bbCtx.fillStyle = '#b8b4aa';
      bbCtx.fillRect(bx + 13, by + 7, 6, 18);
      bbCtx.fillRect(bx + 7, by + 13, 18, 6);
    }
  }
  const breezeBlockTex = new THREE.CanvasTexture(bbCanvas);
  breezeBlockTex.wrapS = THREE.RepeatWrapping;
  breezeBlockTex.wrapT = THREE.RepeatWrapping;
  breezeBlockTex.repeat.set(3, 2);
  breezeBlockTex.colorSpace = THREE.SRGBColorSpace;
  breezeBlockTex.anisotropy = maxAnisotropy;

  // 39. Building 10 Vented White Ribbed Soffit Texture
  const sfCanvas = document.createElement('canvas');
  sfCanvas.width = 256;
  sfCanvas.height = 128;
  const sfCtx = sfCanvas.getContext('2d')!;
  sfCtx.fillStyle = '#edeae4';
  sfCtx.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 32) {
    sfCtx.fillStyle = '#cbd5e1';
    sfCtx.fillRect(x, 0, 2, 128);
    // Small perforated vent slots
    sfCtx.fillStyle = '#94a3b8';
    for (let y = 16; y < 112; y += 28) {
      sfCtx.fillRect(x + 8, y, 16, 4);
      sfCtx.fillRect(x + 8, y + 8, 16, 4);
    }
  }
  const ventedSoffitTex = new THREE.CanvasTexture(sfCanvas);
  ventedSoffitTex.wrapS = THREE.RepeatWrapping;
  ventedSoffitTex.wrapT = THREE.RepeatWrapping;
  ventedSoffitTex.repeat.set(6, 4);
  ventedSoffitTex.colorSpace = THREE.SRGBColorSpace;
  ventedSoffitTex.anisotropy = maxAnisotropy;

  // 40. Building 9 Ornamental Wrought-Iron Circular-Ring Window Grille Texture
  const ocCanvas = document.createElement('canvas');
  ocCanvas.width = 256;
  ocCanvas.height = 160;
  const ocCtx = ocCanvas.getContext('2d')!;
  // Warm interior glimpse behind window glass
  const ocBg = ocCtx.createLinearGradient(0, 0, 256, 160);
  ocBg.addColorStop(0, '#3a424a');
  ocBg.addColorStop(0.5, '#2b333b');
  ocBg.addColorStop(1, '#1e252c');
  ocCtx.fillStyle = ocBg;
  ocCtx.fillRect(0, 0, 256, 160);
  // Subtle warm-orange/cream interior accents visible behind glass
  ocCtx.fillStyle = 'rgba(220, 95, 65, 0.28)';
  ocCtx.fillRect(28, 52, 46, 70);
  ocCtx.fillStyle = 'rgba(226, 232, 240, 0.14)';
  ocCtx.fillRect(108, 34, 62, 86);
  // Cream-white vertical bars & oval/circle ring ornaments
  ocCtx.strokeStyle = '#ece6d8';
  ocCtx.lineWidth = 3;
  for (let x = 20; x < 246; x += 26) {
    ocCtx.beginPath();
    ocCtx.moveTo(x, 6);
    ocCtx.lineTo(x, 154);
    ocCtx.stroke();

    // Ornamental circle/oval rings along each vertical bar
    for (const cy of [46, 114]) {
      ocCtx.beginPath();
      ocCtx.arc(x, cy, 10, 0, Math.PI * 2);
      ocCtx.stroke();
    }
    // Center oval ring
    ocCtx.beginPath();
    ocCtx.ellipse(x, 80, 8, 14, 0, 0, Math.PI * 2);
    ocCtx.stroke();
  }
  // Horizontal rail bars & aluminum outer frame
  ocCtx.fillStyle = '#e2ddd0';
  ocCtx.fillRect(0, 78, 256, 4);
  ocCtx.strokeStyle = '#cbd5e1';
  ocCtx.lineWidth = 8;
  ocCtx.strokeRect(4, 4, 248, 152);
  ocCtx.fillStyle = '#cbd5e1';
  ocCtx.fillRect(125, 0, 6, 160);
  const ornateCircleGrilleTex = new THREE.CanvasTexture(ocCanvas);
  ornateCircleGrilleTex.colorSpace = THREE.SRGBColorSpace;
  ornateCircleGrilleTex.anisotropy = maxAnisotropy;

  // 41. Building 12 Brown Corrugated Roll-Up Shutter Door Texture
  const bshCanvas = document.createElement('canvas');
  bshCanvas.width = 160;
  bshCanvas.height = 160;
  const bshCtx = bshCanvas.getContext('2d')!;
  bshCtx.fillStyle = '#71533b';
  bshCtx.fillRect(0, 0, 160, 160);
  for (let y = 0; y < 160; y += 8) {
    bshCtx.fillStyle = 'rgba(255,240,220,0.12)';
    bshCtx.fillRect(0, y, 160, 2);
    bshCtx.fillStyle = 'rgba(25,15,8,0.28)';
    bshCtx.fillRect(0, y + 6, 160, 2);
  }
  // Perforated vent slats near upper shutter
  bshCtx.fillStyle = '#2d1e14';
  for (let y = 26; y <= 46; y += 8) {
    for (let x = 28; x <= 128; x += 10) {
      bshCtx.fillRect(x, y, 5, 3);
    }
  }
  const brownShutterTex = new THREE.CanvasTexture(bshCanvas);
  brownShutterTex.colorSpace = THREE.SRGBColorSpace;
  brownShutterTex.anisotropy = maxAnisotropy;

  // 28. Weathered concrete flat-roof slab texture (mottled grey-beige concrete with rainwater streaks & seams)
  const wcrCanvas = document.createElement('canvas');
  wcrCanvas.width = 256;
  wcrCanvas.height = 256;
  const wcrCtx = wcrCanvas.getContext('2d')!;
  wcrCtx.fillStyle = '#9e9a8e';
  wcrCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 65; i++) {
    const sx = (Math.abs(Math.sin(i * 19.3) * 43758.5) % 1) * 256;
    const sy = (Math.abs(Math.sin(i * 47.1) * 23421.3) % 1) * 256;
    const sw = 10 + (i % 4) * 8;
    const sh = 24 + (i % 5) * 16;
    wcrCtx.fillStyle = i % 3 === 0 ? 'rgba(72, 70, 62, 0.24)' : 'rgba(182, 178, 166, 0.22)';
    wcrCtx.fillRect(sx, sy, sw, sh);
  }
  for (let i = 0; i < 380; i++) {
    const px = (Math.abs(Math.sin(i * 83.7) * 43758.5) % 1) * 256;
    const py = (Math.abs(Math.sin(i * 29.1) * 23421.3) % 1) * 256;
    wcrCtx.fillStyle = i % 2 === 0 ? 'rgba(55, 53, 48, 0.2)' : 'rgba(220, 216, 206, 0.16)';
    wcrCtx.fillRect(px, py, 3, 5);
  }
  wcrCtx.strokeStyle = 'rgba(65, 62, 56, 0.22)';
  wcrCtx.lineWidth = 2;
  for (let gx = 0; gx < 256; gx += 64) {
    wcrCtx.beginPath();
    wcrCtx.moveTo(gx, 0);
    wcrCtx.lineTo(gx, 256);
    wcrCtx.stroke();
  }
  for (let gy = 0; gy < 256; gy += 64) {
    wcrCtx.beginPath();
    wcrCtx.moveTo(0, gy);
    wcrCtx.lineTo(256, gy);
    wcrCtx.stroke();
  }
  const weatheredConcreteRoofTex = new THREE.CanvasTexture(wcrCanvas);
  weatheredConcreteRoofTex.wrapS = THREE.RepeatWrapping;
  weatheredConcreteRoofTex.wrapT = THREE.RepeatWrapping;
  weatheredConcreteRoofTex.repeat.set(3, 2);
  weatheredConcreteRoofTex.colorSpace = THREE.SRGBColorSpace;
  weatheredConcreteRoofTex.anisotropy = maxAnisotropy;

  // 29. Blue beverage kiosk graphic wrap (for Building 7 Canteen front kiosk)
  const pkCanvas = document.createElement('canvas');
  pkCanvas.width = 256;
  pkCanvas.height = 256;
  const pkCtx = pkCanvas.getContext('2d')!;
  pkCtx.fillStyle = '#0f4fa8';
  pkCtx.fillRect(0, 0, 256, 256);
  pkCtx.strokeStyle = '#38bdf8';
  pkCtx.lineWidth = 5;
  for (let i = -256; i < 512; i += 36) {
    pkCtx.beginPath();
    pkCtx.moveTo(i, 0);
    pkCtx.lineTo(i + 160, 256);
    pkCtx.stroke();
  }
  // White-rimmed circular red/white/blue emblem
  pkCtx.fillStyle = '#ffffff';
  pkCtx.beginPath();
  pkCtx.arc(128, 120, 48, 0, Math.PI * 2);
  pkCtx.fill();
  pkCtx.fillStyle = '#dc2626';
  pkCtx.beginPath();
  pkCtx.arc(128, 120, 42, Math.PI * 0.92, Math.PI * 2.02);
  pkCtx.fill();
  pkCtx.fillStyle = '#1d4ed8';
  pkCtx.beginPath();
  pkCtx.arc(128, 120, 42, Math.PI * 0.08, Math.PI * 0.95);
  pkCtx.fill();
  pkCtx.fillStyle = '#ffffff';
  pkCtx.fillRect(86, 113, 84, 14);
  const pepsiKioskTex = new THREE.CanvasTexture(pkCanvas);
  pepsiKioskTex.colorSpace = THREE.SRGBColorSpace;
  pepsiKioskTex.anisotropy = maxAnisotropy;

  return {
    grassTex,
    asphaltTex,
    solarTex,
    roofTileTex,
    contactShadowTex,
    lightGlowTex,
    thaiFlagTex,
    collegeMainSignTex,
    collegeTopSignTex,
    adminSignTex,
    clockFaceTex,
    santussakoSignTex,
    witsanuPlaqueTex,
    rearCollegeSignTex,
    dept6SignTex,
    stonePillarTex,
    grilleWindowTex,
    rollShutterTex,
    louverSunshadeTex,
    multiPaneWinTex,
    autoBannerTex,
    industrialLouverTex,
    weldingSignTex,
    hazardStripeTex,
    blueCurtainGlassTex,
    rearGateBannerTex,
    blueTileTex,
    xRailingTex,
    blueSidingTex,
    redBrickTex,
    adminOrangeSignTex,
    adminApplySignTex,
    buddhaPlaqueTex,
    gateEnterSignTex,
    gateExitSignTex,
    gateMedianSignTex,
    gateSafetyBannerTex,
    prSignTex,
    constructionSignTex,
    breezeBlockTex,
    ventedSoffitTex,
    ornateCircleGrilleTex,
    brownShutterTex,
    weatheredConcreteRoofTex,
    pepsiKioskTex,
    dispose: () => {
      grassTex.dispose();
      asphaltTex.dispose();
      solarTex.dispose();
      roofTileTex.dispose();
      contactShadowTex.dispose();
      lightGlowTex.dispose();
      thaiFlagTex.dispose();
      collegeMainSignTex.dispose();
      collegeTopSignTex.dispose();
      adminSignTex.dispose();
      clockFaceTex.dispose();
      santussakoSignTex.dispose();
      witsanuPlaqueTex.dispose();
      rearCollegeSignTex.dispose();
      dept6SignTex.dispose();
      stonePillarTex.dispose();
      grilleWindowTex.dispose();
      rollShutterTex.dispose();
      louverSunshadeTex.dispose();
      multiPaneWinTex.dispose();
      autoBannerTex.dispose();
      industrialLouverTex.dispose();
      weldingSignTex.dispose();
      hazardStripeTex.dispose();
      blueCurtainGlassTex.dispose();
      rearGateBannerTex.dispose();
      blueTileTex.dispose();
      xRailingTex.dispose();
      blueSidingTex.dispose();
      redBrickTex.dispose();
      adminOrangeSignTex.dispose();
      adminApplySignTex.dispose();
      buddhaPlaqueTex.dispose();
      gateEnterSignTex.dispose();
      gateExitSignTex.dispose();
      gateMedianSignTex.dispose();
      gateSafetyBannerTex.dispose();
      prSignTex.dispose();
      constructionSignTex.dispose();
      breezeBlockTex.dispose();
      ventedSoffitTex.dispose();
      ornateCircleGrilleTex.dispose();
      brownShutterTex.dispose();
      weatheredConcreteRoofTex.dispose();
      pepsiKioskTex.dispose();
    },
  };
}
