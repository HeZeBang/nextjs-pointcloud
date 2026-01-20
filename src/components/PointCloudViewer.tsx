'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  AnimationState,
  UIStatus,
  GeometrySet,
  HologramInstance,
  DEFAULT_ANIMATION_CONFIG,
} from '@/types/hologram';
import {
  createGeometries,
  createBackdrop,
  createHologramInstance,
  loadModelAsGeometry,
} from '@/utils';

interface PointCloudViewerProps {
  onStatusChange?: (status: UIStatus, modelIndex: number) => void;
  onSpeedChange?: (speed: number) => void;
}

export default function PointCloudViewer({
  onStatusChange,
  onSpeedChange,
}: PointCloudViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rotatorGroupRef = useRef<THREE.Group | null>(null);
  const backdropRef = useRef<THREE.Group | null>(null);

  // Hologram instances
  const holoARef = useRef<HologramInstance | null>(null);
  const holoBRef = useRef<HologramInstance | null>(null);
  const activeHoloRef = useRef<HologramInstance | null>(null);
  const nextHoloRef = useRef<HologramInstance | null>(null);

  // Geometry sets
  const setsRef = useRef<GeometrySet[]>([]);
  if (setsRef.current.length === 0) {
    setsRef.current = [createGeometries(0), createGeometries(1)];
  }

  // Animation state
  const animationStateRef = useRef<AnimationState>('IDLE');
  const currentModelIndexRef = useRef(0);
  const currentRotationSpeedRef = useRef(DEFAULT_ANIMATION_CONFIG.baseSpeed);

  // Timing refs
  const isRotationActiveRef = useRef(false);
  const rotationTotalDurationRef = useRef(0);
  const rotationStartTimeRef = useRef(0);
  const exitStartTimeRef = useRef(0);
  const enterStartTimeRef = useRef(0);
  const fillStartTimeRef = useRef(0);
  const isEnteringRef = useRef(false);

  const animationFrameRef = useRef<number>(0);

  const [currentModelIndex, setCurrentModelIndex] = useState(0);
  const [numModels, setNumModels] = useState(2);
  const isLoadedRef = useRef(false);

  // Load external models
  useEffect(() => {
    if (isLoadedRef.current) return;
    isLoadedRef.current = true;

    // 在这里添加你想加载的额外模型
    const extraModels = [
      { url: '/models/tamagotchi.glb', color: 0xffaa00, filled: false },
      { url: '/models/monitor.glb', color: 0x00ffaa, filled: true },
      { url: '/models/floppy.glb', color: 0xaaff00, filled: true },
      { url: '/models/fly.glb', color: 0xff00aa, filled: true },
      // 后续只需在这里继续添加即可，例如：
      // { url: '/models/yourmodel.glb', color: 0xff00ff, filled: true },
    ];

    // 依次加载所有模型
    const loadAll = async () => {
      for (const model of extraModels) {
        try {
          const geo = await loadModelAsGeometry(model.url, model.color, model.filled);
          setsRef.current.push(geo);
          setNumModels(setsRef.current.length);
          console.log(`Loaded ${model.url}, total models:`, setsRef.current.length);
        } catch (e) {
          console.log(`Failed to load ${model.url}:`, e);
        }
      }
    };

    loadAll();
  }, []);

  // Update UI callback
  const updateUI = useCallback(
    (targetIndex: number, status: UIStatus) => {
      setCurrentModelIndex(targetIndex);
      onStatusChange?.(status, targetIndex);
    },
    [onStatusChange]
  );

  // Switch model function
  const switchModel = useCallback(
    (targetIndex: number) => {
      if (
        targetIndex === currentModelIndexRef.current ||
        animationStateRef.current !== 'IDLE'
      ) {
        return;
      }

      const config = DEFAULT_ANIMATION_CONFIG;
      const totalDurationSec = config.durationExit + config.durationEnter;
      isRotationActiveRef.current = true;
      rotationTotalDurationRef.current = totalDurationSec * 1000;
      rotationStartTimeRef.current = performance.now();

      // Start exit
      animationStateRef.current = 'SWITCHING';
      exitStartTimeRef.current = performance.now();

      const activeHolo = activeHoloRef.current!;
      activeHolo.uniforms.uState.value = 1; // Exit
      const bounds = activeHolo.currentBounds;
      activeHolo.uniforms.uScanY.value = bounds.minY - 5;
      activeHolo.uniforms.uFillY.value = bounds.minY - 5;

      // Prepare next hologram
      const targetSet = setsRef.current[targetIndex];
      const nextHolo = nextHoloRef.current!;
      nextHolo.updateGeometry(targetSet);
      nextHolo.group.visible = false;
      nextHolo.uniforms.uState.value = 0;
      const newBounds = targetSet.bounds;
      nextHolo.uniforms.uScanY.value = newBounds.minY - 5;
      nextHolo.uniforms.uFillY.value = newBounds.minY - 5;

      isEnteringRef.current = false;
      currentModelIndexRef.current = targetIndex;

      updateUI(targetIndex, 'SWITCHING');
    },
    [updateUI]
  );

  // Initialize scene
  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const config = DEFAULT_ANIMATION_CONFIG;

    // Scene setup
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050505, 0.025);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.set(0, -45, 30);
    camera.up.set(0, 0, 1);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = false; // Disable zoom
    controls.enablePan = false; // Disable pan
    const lockedPolarAngle = Math.acos(30 / Math.sqrt(45 * 45 + 30 * 30));
    controls.minPolarAngle = lockedPolarAngle; // Strictly lock vertical angle
    controls.maxPolarAngle = lockedPolarAngle; // Strictly lock vertical angle
    controlsRef.current = controls;

    // Create hologram instances
    const holoA = createHologramInstance(setsRef.current[0]);
    const holoB = createHologramInstance(setsRef.current[0]);
    holoARef.current = holoA;
    holoBRef.current = holoB;

    holoA.uniforms.uState.value = 0; // Idle
    holoB.group.visible = false;

    // Rotator group
    const rotatorGroup = new THREE.Group();
    rotatorGroup.add(holoA.group);
    rotatorGroup.add(holoB.group);
    scene.add(rotatorGroup);
    rotatorGroupRef.current = rotatorGroup;

    // Active/next references
    activeHoloRef.current = holoA;
    nextHoloRef.current = holoB;

    // Backdrop
    const backdrop = createBackdrop();
    scene.add(backdrop);
    backdropRef.current = backdrop;

    // Axes helper (Disabled per user request)
    // scene.add(new THREE.AxesHelper(5));

    // Animation loop
    const animate = () => {
      animationFrameRef.current = requestAnimationFrame(animate);
      const now = performance.now();

      // Sync time
      holoA.uniforms.uTime.value = now * 0.001;
      holoB.uniforms.uTime.value = now * 0.001;

      // Rotation control
      if (isRotationActiveRef.current) {
        const rElapsed = now - rotationStartTimeRef.current;
        const rT = rElapsed / rotationTotalDurationRef.current;

        if (rT >= 1.0) {
          isRotationActiveRef.current = false;
          currentRotationSpeedRef.current = config.baseSpeed;
        } else {
          const bellCurve =
            Math.pow(rT, 2) * Math.pow(1 - rT, 4) * 45.5625;
          currentRotationSpeedRef.current =
            config.baseSpeed +
            (config.maxSpeed - config.baseSpeed) * bellCurve;
        }
      } else {
        currentRotationSpeedRef.current = THREE.MathUtils.lerp(
          currentRotationSpeedRef.current,
          config.baseSpeed,
          0.05
        );
      }

      if (animationStateRef.current === 'SWITCHING') {
        const exitElapsed =
          (now - exitStartTimeRef.current) / 1000;
        let exitProgress = Math.min(exitElapsed / config.durationExit, 1.1);

        // Active holo exiting
        const activeHolo = activeHoloRef.current!;
        if (activeHolo.group.visible) {
          const bounds = activeHolo.currentBounds;
          const val = THREE.MathUtils.lerp(
            bounds.minY - 5,
            bounds.maxY + 20,
            Math.min(exitProgress, 1.0)
          );
          activeHolo.uniforms.uScanY.value = val;
          activeHolo.uniforms.uFillY.value = val;

          if (exitProgress >= 1) {
            activeHolo.group.visible = false;
          }
        }

        // Trigger enter
        const nextHolo = nextHoloRef.current!;
        if (!isEnteringRef.current && exitProgress > config.overlapTriggerRatio) {
          isEnteringRef.current = true;
          enterStartTimeRef.current = now;
          nextHolo.group.visible = true;
          nextHolo.uniforms.uState.value = 2;
          updateUI(currentModelIndexRef.current, 'RECONSTRUCTING');
        }

        // Next holo entering
        if (isEnteringRef.current) {
          const enterElapsed =
            (now - enterStartTimeRef.current) / 1000;
          let enterProgress = enterElapsed / config.durationEnter;

          const bounds = nextHolo.currentBounds;
          nextHolo.uniforms.uScanY.value = THREE.MathUtils.lerp(
            bounds.minY - 5,
            bounds.maxY + 20,
            Math.min(enterProgress, 1.0)
          );

          if (enterProgress >= 1) {
            // Switch to filling
            animationStateRef.current = 'FILLING';
            fillStartTimeRef.current = now;
            nextHolo.uniforms.uState.value = 3;
            nextHolo.uniforms.uFillY.value = bounds.minY - 5;
            nextHolo.uniforms.uScanY.value = bounds.maxY + 20;

            activeHolo.group.visible = false;

            updateUI(currentModelIndexRef.current, 'SOLIDIFYING');
          }
        }
      } else if (animationStateRef.current === 'FILLING') {
        const elapsed =
          (now - fillStartTimeRef.current) / 1000;
        let progress = elapsed / config.durationFill;

        const nextHolo = nextHoloRef.current!;
        const bounds = nextHolo.currentBounds;
        nextHolo.uniforms.uFillY.value = THREE.MathUtils.lerp(
          bounds.minY - 5,
          bounds.maxY + 5,
          progress
        );

        if (progress >= 1) {
          // Finish
          animationStateRef.current = 'IDLE';
          nextHolo.uniforms.uState.value = 0;
          nextHolo.uniforms.uFillY.value = bounds.maxY + 20;

          activeHoloRef.current = nextHolo;
          nextHoloRef.current =
            activeHoloRef.current === holoA ? holoB : holoA;

          updateUI(currentModelIndexRef.current, 'STABLE');
        }
      }

      // Rotation
      rotatorGroup.rotation.z += currentRotationSpeedRef.current;
      backdrop.rotation.z += currentRotationSpeedRef.current;

      // Report speed
      onSpeedChange?.(currentRotationSpeedRef.current * 100);

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    // Keyboard events
    const handleKeyDown = (e: KeyboardEvent) => {
      const current = currentModelIndexRef.current;
      const total = setsRef.current.length;
      if (e.key === 'ArrowLeft') switchModel((current - 1 + total) % total);
      if (e.key === 'ArrowRight') switchModel((current + 1) % total);
    };
    window.addEventListener('keydown', handleKeyDown);

    // Resize handler
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameRef.current);
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, [onSpeedChange, switchModel, updateUI]);

  // Reset camera function
  const resetCamera = useCallback(() => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (controls && camera) {
      controls.reset();
      camera.position.set(0, -45, 30);
      camera.lookAt(0, 0, 0);
    }
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        className="w-screen h-screen fixed inset-0"
      />
      <ControlButtons
        onPrev={() => {
          const current = currentModelIndexRef.current;
          switchModel((current - 1 + numModels) % numModels);
        }}
        onNext={() => {
          const current = currentModelIndexRef.current;
          switchModel((current + 1) % numModels);
        }}
        onSwitch={(idx) => switchModel(idx)}
        onReset={resetCamera}
        currentIndex={currentModelIndex}
        numModels={numModels}
      />
    </>
  );
}

// Control buttons component
interface ControlButtonsProps {
  onPrev: () => void;
  onNext: () => void;
  onReset: () => void;
  onSwitch: (idx: number) => void;
  currentIndex: number;
  numModels: number;
}

function ControlButtons({
  onPrev,
  onNext,
  onReset,
  onSwitch,
  currentIndex,
  numModels,
}: ControlButtonsProps) {
  return (
    <>
      {/* Top controls */}
      <div className="absolute top-5 right-5 z-10">
        <button
          onClick={onReset}
          className="bg-transparent border-none text-gray-500 text-xs cursor-pointer uppercase tracking-wider transition-colors hover:text-holo-cyan"
        >
          RESET CAMERA
        </button>
      </div>

      {/* Bottom switcher */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-10 z-10">
        <button
          onClick={onPrev}
          className="w-[50px] h-[50px] rounded-full bg-black/50 border border-holo-cyan/30 text-holo-cyan flex items-center justify-center cursor-pointer text-xl transition-all hover:bg-holo-cyan/10 hover:border-holo-cyan hover:shadow-[0_0_15px_rgba(0,255,204,0.3)] hover:scale-110 active:scale-95"
        >
          ❮
        </button>

        <div className="flex gap-2">
          {Array.from({ length: numModels }).map((_, i) => (
            <div
              key={i}
              onClick={() => onSwitch(i)}
              className={`w-[30px] h-1 transition-all cursor-pointer ${
                currentIndex === i
                  ? 'bg-holo-cyan shadow-[0_0_8px_#00ffcc]'
                  : 'bg-gray-700 hover:bg-gray-600'
              }`}
            />
          ))}
        </div>

        <button
          onClick={onNext}
          className="w-[50px] h-[50px] rounded-full bg-black/50 border border-holo-cyan/30 text-holo-cyan flex items-center justify-center cursor-pointer text-xl transition-all hover:bg-holo-cyan/10 hover:border-holo-cyan hover:shadow-[0_0_15px_rgba(0,255,204,0.3)] hover:scale-110 active:scale-95"
        >
          ❯
        </button>
      </div>
    </>
  );
}
