import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAMPUS_LOCATIONS, CampusLocation } from '../data/campusData';
import { createProceduralTextures } from '../three/textures';
import { buildCampusBuilding, BuiltBuilding } from '../three/buildingBuilder';
import { buildCampusEnvironment } from '../three/campusEnvironment';
import { createCompass3D } from '../three/compass3D';

interface CampusViewport3DProps {
  selectedId: number | null;
  onSelectLocation: (id: number | null) => void;
  timeOfDay: number; // 0 - 24
  showLabels: boolean;
  overviewNonce: number;
  hideCompass?: boolean;
}

// Reusable math objects outside animation loop (zero GC)
const _projVec = new THREE.Vector3();
const _skyDay = new THREE.Color('#bae6fd');
const _skyDawn = new THREE.Color('#fcd3aa');
const _skyDusk = new THREE.Color('#f29c79');
const _skyTwilight = new THREE.Color('#323a63');
const _skyNight = new THREE.Color('#0c1528');
const _currSky = new THREE.Color();
const _sunColorDay = new THREE.Color('#fff5db');
const _sunColorDusk = new THREE.Color('#ff9a5a');
const _moonColor = new THREE.Color('#96bfff');
const _hemiSkyDay = new THREE.Color('#e0f2fe');
const _hemiSkyNight = new THREE.Color('#253e66');
const _hemiGroundDay = new THREE.Color('#65a30d');
const _hemiGroundNight = new THREE.Color('#162438');
const _cloudDay = new THREE.Color('#f8fafc');
const _cloudDusk = new THREE.Color('#f4b698');
const _cloudNight = new THREE.Color('#2c3a4f');

export const CampusViewport3D: React.FC<CampusViewport3DProps> = ({
  selectedId,
  onSelectLocation,
  timeOfDay,
  showLabels,
  overviewNonce,
  hideCompass = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const [canvasHoveredId, setCanvasHoveredId] = useState<number | null>(null);
  const [pinHoveredId, setPinHoveredId] = useState<number | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const hoveredId = pinHoveredId ?? canvasHoveredId;

  // Refs synced with React props so WebGL scene never tears down
  const selectedIdRef = useRef<number | null>(selectedId);
  const timeOfDayRef = useRef<number>(timeOfDay);
  const showLabelsRef = useRef<boolean>(showLabels);
  const onSelectRef = useRef(onSelectLocation);
  const hideCompassRef = useRef<boolean>(hideCompass);

  const flyActiveRef = useRef<boolean>(false);
  const flyCamGoalRef = useRef<THREE.Vector3>(new THREE.Vector3(-24, 96, 128));
  const flyTargetGoalRef = useRef<THREE.Vector3>(new THREE.Vector3(-4, 0, 2));
  const resetNorthRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    selectedIdRef.current = selectedId;
    if (selectedId !== null) {
      const loc = CAMPUS_LOCATIONS.find((l) => l.id === selectedId);
      if (loc) {
        const isNarrow = typeof window !== 'undefined' && window.innerWidth < 640;
        const span = Math.max(loc.w, loc.d);
        const dist = Math.max(24, span * 1.45) * (isNarrow ? 1.18 : 1);
        // Shift target slightly south on narrow portrait phones so building sits cleanly above bottom sheet
        flyTargetGoalRef.current.set(loc.x, 1.5, loc.z + (isNarrow ? 3.0 : 0));
        flyCamGoalRef.current.set(loc.x + dist * 0.25, dist * 0.72 + loc.floors * 2.2, loc.z + dist * 0.92);
        flyActiveRef.current = true;
      }
    }
  }, [selectedId]);

  useEffect(() => {
    if (overviewNonce > 0) {
      const isPortrait = typeof window !== 'undefined' && window.innerWidth < window.innerHeight;
      flyTargetGoalRef.current.set(-2, 0, 2);
      flyCamGoalRef.current.set(-18, isPortrait ? 114 : 98, isPortrait ? 148 : 126);
      flyActiveRef.current = true;
    }
  }, [overviewNonce]);

  useEffect(() => {
    timeOfDayRef.current = timeOfDay;
  }, [timeOfDay]);

  useEffect(() => {
    showLabelsRef.current = showLabels;
  }, [showLabels]);

  useEffect(() => {
    onSelectRef.current = onSelectLocation;
  }, [onSelectLocation]);

  useEffect(() => {
    hideCompassRef.current = hideCompass;
  }, [hideCompass]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL cleanly from GPU renderer string
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const computeFov = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      return aspect < 0.9 ? THREE.MathUtils.clamp(42 / Math.max(aspect, 0.72), 42, 56) : 42;
    };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#bae6fd');
    scene.fog = new THREE.FogExp2('#bae6fd', 0.0024);

    const camera = new THREE.PerspectiveCamera(computeFov(width, height), width / height, 0.5, 650);
    const initPortrait = width < height;
    camera.position.set(-18, initPortrait ? 114 : 98, initPortrait ? 148 : 126);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.touchAction = 'none';

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Studio Environment Map (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Lighting Rig: Hemisphere + Warm Key Sun + Cool Rim
    const hemiLight = new THREE.HemisphereLight('#e0f2fe', '#65a30d', 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fff5db', 1.65);
    sunLight.position.set(60, 85, 55);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 260;
    const d = 88;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#93c5fd', 0.42);
    rimLight.position.set(-60, 40, -70);
    scene.add(rimLight);

    // Procedural textures & environment
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAniso);
    const env = buildCampusEnvironment(textures, isSoftwareGl);
    scene.add(env.group);
    const compass3D = createCompass3D(scene.environment, maxAniso);

    // Build all 29 buildings & landmarks
    const windowMaterials: THREE.MeshStandardMaterial[] = [];
    const shrineGlowMaterials: THREE.MeshStandardMaterial[] = [];
    const animatedFlags: THREE.Mesh[] = [];
    const builtBuildings: BuiltBuilding[] = [];
    const hitMeshes: THREE.Mesh[] = [];

    const buildCtx = {
      textures,
      windowMaterials,
      shrineGlowMaterials,
      animatedFlags,
    };

    CAMPUS_LOCATIONS.forEach((loc) => {
      const built = buildCampusBuilding(loc, buildCtx);
      scene.add(built.group);
      builtBuildings.push(built);
      hitMeshes.push(built.hitMesh);
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // OrbitControls (360° smooth orbit, zoom, pan + mobile touch gestures)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(-2, 0, 2);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.rotateSpeed = 0.85;
    controls.panSpeed = 0.9;
    controls.minDistance = 18;
    controls.maxDistance = 215;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.screenSpacePanning = false;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };

    const cancelFly = () => {
      flyActiveRef.current = false;
    };
    controls.addEventListener('start', cancelFly);

    resetNorthRef.current = () => {
      const horizDist = Math.hypot(
        camera.position.x - controls.target.x,
        camera.position.z - controls.target.z
      );
      const dy = Math.max(18, camera.position.y - controls.target.y);
      flyTargetGoalRef.current.copy(controls.target);
      flyCamGoalRef.current.set(
        controls.target.x,
        controls.target.y + dy,
        controls.target.z + Math.max(16, horizDist)
      );
      flyActiveRef.current = true;
    };

    // Raycasting for 3D building click/tap & desktop hover (with multi-touch pinch guard)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    const activePointers = new Set<number>();
    let wasMultiTouch = false;
    let downX = 0;
    let downY = 0;
    let lastHoverCheck = 0;
    let lastHoveredId: number | null = null;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      activePointers.add(e.pointerId);
      if (activePointers.size > 1) {
        wasMultiTouch = true;
      } else {
        downX = e.clientX;
        downY = e.clientY;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      const isSingleTapCandidate = !wasMultiTouch && activePointers.size === 0;
      if (activePointers.size === 0) {
        wasMultiTouch = false;
      }
      if (!isSingleTapCandidate) return;

      const tapThreshold = e.pointerType === 'touch' ? 12 : 6;
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > tapThreshold) return; // Was dragging camera

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const locId = hits[0].object.userData.locationId as number | undefined;
        if (locId !== undefined) {
          onSelectRef.current(locId);
        }
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        wasMultiTouch = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; // Touch screens tap directly instead of sticky hover
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      const nextId = hits.length > 0 ? (hits[0].object.userData.locationId as number) : null;
      if (nextId !== lastHoveredId) {
        lastHoveredId = nextId;
        setCanvasHoveredId(nextId);
        renderer.domElement.style.cursor = nextId !== null ? 'pointer' : 'grab';
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // Resize handling (handles orientation changes & mobile URL bar collapse)
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.fov = computeFov(w, h);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    // Store initial flag vertex positions for gentle wave animation
    const flagOrigZ: Float32Array[] = animatedFlags.map((flag) => {
      const posAttr = flag.geometry.attributes.position;
      const arr = new Float32Array(posAttr.count);
      for (let i = 0; i < posAttr.count; i++) {
        arr[i] = posAttr.getX(i);
      }
      return arr;
    });

    // Animation loop (paced safely for Software WebGL)
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function applyTimeOfDay(hour: number) {
      // Normalize 0..24
      const h = ((hour % 24) + 24) % 24;
      // Compute sun elevation: sunrise ~6, noon ~12.5, sunset ~18.5
      let nightFactor = 0; // 0 = full day, 1 = full night
      if (h >= 19.5 || h < 5.5) {
        nightFactor = 1;
      } else if (h >= 17 && h < 19.5) {
        nightFactor = (h - 17) / 2.5;
      } else if (h >= 5.5 && h < 8) {
        nightFactor = 1 - (h - 5.5) / 2.5;
      }

      // Sky & Fog Color
      if (h >= 5.5 && h < 7.5) {
        _currSky.copy(_skyNight).lerp(_skyDawn, (h - 5.5) / 2);
      } else if (h >= 7.5 && h < 9.5) {
        _currSky.copy(_skyDawn).lerp(_skyDay, (h - 7.5) / 2);
      } else if (h >= 9.5 && h < 16.5) {
        _currSky.copy(_skyDay);
      } else if (h >= 16.5 && h < 18.2) {
        _currSky.copy(_skyDay).lerp(_skyDusk, (h - 16.5) / 1.7);
      } else if (h >= 18.2 && h < 19.5) {
        _currSky.copy(_skyDusk).lerp(_skyTwilight, (h - 18.2) / 1.3);
      } else if (h >= 19.5 && h < 20.5) {
        _currSky.copy(_skyTwilight).lerp(_skyNight, h - 19.5);
      } else {
        _currSky.copy(_skyNight);
      }

      (scene.background as THREE.Color).copy(_currSky);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_currSky);
      }

      // Sun / Moon Trajectory
      const sunAngle = ((h - 6) / 12) * Math.PI;
      if (nightFactor < 0.85) {
        const elev = Math.max(0.18, Math.sin(sunAngle));
        sunLight.position.set(Math.cos(sunAngle) * -95, elev * 105, 52);
        const duskMix = h > 16 ? Math.min(1, (h - 16) / 2.5) : h < 8.5 ? Math.max(0, (8.5 - h) / 2.5) : 0;
        sunLight.color.copy(_sunColorDay).lerp(_sunColorDusk, duskMix);
        sunLight.intensity = THREE.MathUtils.lerp(1.72, 0.45, nightFactor);
        env.cloudMaterial.color.copy(_cloudDay).lerp(_cloudDusk, duskMix).lerp(_cloudNight, nightFactor);
      } else {
        // Cool moonlight from upper-right keeping campus lawns, trees, roads, and roofs cleanly legible
        sunLight.position.set(-40, 88, -45);
        sunLight.color.copy(_moonColor);
        sunLight.intensity = 0.78;
        env.cloudMaterial.color.copy(_cloudNight);
      }

      hemiLight.color.copy(_hemiSkyDay).lerp(_hemiSkyNight, nightFactor);
      hemiLight.groundColor.copy(_hemiGroundDay).lerp(_hemiGroundNight, nightFactor);
      hemiLight.intensity = THREE.MathUtils.lerp(0.76, 0.48, nightFactor);
      rimLight.intensity = THREE.MathUtils.lerp(0.45, 0.28, nightFactor);
      scene.environmentIntensity = THREE.MathUtils.lerp(1.0, 0.38, nightFactor);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(1.08, 1.04, nightFactor);

      // Night Lights (Crisp golden windows, lamp bulb halos, circular ground pools, shrines, signs, PointLights, Stars)
      const lightOn = THREE.MathUtils.smoothstep(nightFactor, 0.2, 0.8);
      for (let i = 0; i < windowMaterials.length; i++) {
        windowMaterials[i].emissiveIntensity = lightOn * 1.45;
      }
      for (let i = 0; i < shrineGlowMaterials.length; i++) {
        shrineGlowMaterials[i].emissiveIntensity = 0.06 + lightOn * 0.75;
      }
      env.lampBulbMaterial.emissiveIntensity = 0.1 + lightOn * 2.2;
      env.lampHaloMaterial.opacity = lightOn * 0.74;
      env.lampPoolMaterial.opacity = lightOn * 0.42;
      for (let i = 0; i < env.signGlowMaterials.length; i++) {
        env.signGlowMaterials[i].emissiveIntensity = 0.06 + lightOn * 0.65;
      }
      for (let i = 0; i < env.nightLights.length; i++) {
        env.nightLights[i].intensity = lightOn * 38;
      }
      (env.starsPoints.material as THREE.PointsMaterial).opacity =
        THREE.MathUtils.smoothstep(nightFactor, 0.55, 1) * 0.78;
      return lightOn;
    }

    function updateProjectedLabels(w: number, h: number, elapsed: number) {
      const visible = showLabelsRef.current;
      const activeId = selectedIdRef.current;

      for (let i = 0; i < builtBuildings.length; i++) {
        const b = builtBuildings[i];
        const el = labelRefs.current[b.location.id];
        const isSelected = activeId === b.location.id;

        // Pulse ring on selected building
        const ringMat = b.highlightRing.material as THREE.MeshBasicMaterial;
        if (isSelected) {
          ringMat.opacity = 0.75 + Math.sin(elapsed * 4) * 0.2;
          const s = 1 + Math.sin(elapsed * 4) * 0.04;
          b.highlightRing.scale.set(s, s, 1);
        } else {
          ringMat.opacity = 0;
        }

        if (!el) continue;
        if (!visible && !isSelected) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        _projVec.copy(b.labelWorldPos).project(camera);
        if (_projVec.z > 1 || _projVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;

        if (sx < -40 || sx > w + 40 || sy < -30 || sy > h + 30) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(0.1, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      // Animate Thai flag gently
      for (let f = 0; f < animatedFlags.length; f++) {
        const flag = animatedFlags[f];
        const posAttr = flag.geometry.attributes.position;
        const origX = flagOrigZ[f];
        for (let i = 0; i < posAttr.count; i++) {
          const x = origX[i];
          const wave = Math.sin(elapsed * 5.2 - x * 1.4) * (x / 3.4) * 0.24;
          posAttr.setZ(i, wave);
        }
        posAttr.needsUpdate = true;
      }

      // Smooth exponential damping for camera fly-to
      if (flyActiveRef.current) {
        const lambda = 4.6;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, flyCamGoalRef.current.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, flyCamGoalRef.current.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, flyCamGoalRef.current.z, lambda, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, flyTargetGoalRef.current.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, flyTargetGoalRef.current.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, flyTargetGoalRef.current.z, lambda, dt);

        if (
          camera.position.distanceTo(flyCamGoalRef.current) < 0.25 &&
          controls.target.distanceTo(flyTargetGoalRef.current) < 0.15
        ) {
          flyActiveRef.current = false;
        }
      }

      // Clamp pan target inside campus region so user doesn't wander into infinite fog
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -70, 70);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -80, 80);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0, 20);

      controls.update();
      const nightLightOn = applyTimeOfDay(timeOfDayRef.current);
      env.traffic.update(dt, nightLightOn);

      const cw = container?.clientWidth || window.innerWidth;
      const ch = container?.clientHeight || window.innerHeight;
      updateProjectedLabels(cw, ch, elapsed);

      renderer.render(scene, camera);
      const isNarrowViewport = cw < 640;
      if (!isNarrowViewport || !hideCompassRef.current) {
        const compassSize = isNarrowViewport ? 72 : 92;
        const compassTop = isNarrowViewport ? 62 : 160;
        compass3D.render(renderer, camera, cw, ch, compassSize, 12, compassTop);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      controls.removeEventListener('start', cancelFly);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      resetNorthRef.current = null;
      compass3D.dispose();
      env.dispose();
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const isNight = timeOfDay >= 18.5 || timeOfDay < 6.0;

  return (
    <div className="relative w-full h-full overflow-hidden touch-none">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full touch-none" />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/90 text-white z-40">
          <p className="text-sm font-medium">กำลังกู้คืนการแสดงผล 3 มิติ...</p>
        </div>
      )}

      {/* Interactive Hit Area Over Real-Time 3D Compass (responsive size/position on mobile & desktop) */}
      <button
        type="button"
        onClick={() => resetNorthRef.current?.()}
        title="เข็มทิศ 3 มิติ (สีแดง = ทิศเหนือ · สีฟ้า = ทิศใต้) · แตะเพื่อหันทิศเหนือขึ้นด้านบน"
        aria-label="เข็มทิศ 3 มิติแสดงทิศทางเหนือ-ใต้ แตะเพื่อหันทิศเหนือขึ้นด้านบน"
        className={`fixed top-[62px] sm:top-[160px] right-3 z-20 w-[72px] h-[72px] sm:w-[92px] sm:h-[92px] rounded-full cursor-pointer transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
          hideCompass ? 'hidden sm:block' : ''
        } ${
          isNight
            ? 'ring-1 ring-slate-600/60 hover:ring-2 hover:ring-amber-400/90'
            : 'ring-1 ring-slate-400/50 hover:ring-2 hover:ring-amber-500/90'
        }`}
      />

      {/* Floating Interactive Numbered Pins (1–30); mouse hover reveals building name, tap selects */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
        {CAMPUS_LOCATIONS.map((loc: CampusLocation) => {
          const isSelected = selectedId === loc.id;
          const isHovered = hoveredId === loc.id;
          return (
            <button
              key={loc.id}
              type="button"
              ref={(el) => {
                labelRefs.current[loc.id] = el;
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectLocation(loc.id);
              }}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') setPinHoveredId(loc.id);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'touch') {
                  setPinHoveredId((prev) => (prev === loc.id ? null : prev));
                }
              }}
              onFocus={() => setPinHoveredId(loc.id)}
              onBlur={() => setPinHoveredId((prev) => (prev === loc.id ? null : prev))}
              style={{ opacity: 0 }}
              className={`group absolute top-0 left-0 flex flex-col items-center cursor-pointer focus-visible:outline-none ${
                isHovered ? 'z-40' : isSelected ? 'z-30' : 'z-20'
              }`}
              aria-label={`${loc.id} ${loc.name}`}
            >
              {/* Building Name Tooltip (shown when hovering the number/building) */}
              {isHovered && (
                <span
                  className={`pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-md text-xs font-semibold border shadow-lg whitespace-nowrap ${
                    isNight
                      ? 'bg-slate-900/95 text-amber-300 border-amber-400/80'
                      : 'bg-white/95 text-slate-900 border-amber-500'
                  }`}
                >
                  {loc.name}
                </span>
              )}

              {/* Compact Number Badge (touch-friendly target size on mobile) */}
              <span
                className={`inline-flex items-center justify-center min-w-[28px] h-[28px] sm:min-w-[24px] sm:h-[24px] px-1.5 rounded-md text-xs sm:text-[11px] font-bold tabular-nums border shadow-sm transition-transform duration-150 ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 border-amber-300 scale-115 shadow-md'
                    : isHovered
                    ? isNight
                      ? 'bg-amber-400 text-slate-950 border-amber-200 scale-110 shadow-md'
                      : 'bg-blue-700 text-white border-amber-400 scale-110 shadow-md'
                    : isNight
                    ? 'bg-slate-900/92 text-amber-300 border-slate-600/90 hover:border-amber-400'
                    : 'bg-blue-700/95 text-white border-white/90 hover:border-amber-400'
                }`}
              >
                {loc.id}
              </span>
              <span
                className={`w-[2px] h-1.5 ${
                  isSelected || isHovered
                    ? 'bg-amber-400'
                    : isNight
                    ? 'bg-slate-400/80'
                    : 'bg-slate-600/75'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
