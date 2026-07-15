/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import CameraFeed from './components/CameraFeed';
import ControlPanel from './components/ControlPanel';
import GestureHUD from './components/GestureHUD';
import { detectGesture } from './utils/gestureDetector';
import {
  generateCake,
  generateHeart,
  generateDigit1,
  generateDigit2,
  generateDigit3
} from './utils/particleGenerators';

// Helper to convert hex to RGB
function hexToRgb(hex: string) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16) / 255,
    g: parseInt(result[2], 16) / 255,
    b: parseInt(result[3], 16) / 255
  } : { r: 0.95, g: 0.45, b: 0.71 }; // Soft pink fallback
}

// Generate a programmatical glowing particle texture (radial gradient)
function createGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Soft radial feather glow
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.9)');
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.35)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

export default function App() {
  // --- UI Configurations ---
  const [color, setColor] = useState('#f472b6'); // Default soft pink
  const [particleSize, setParticleSize] = useState(0.025);
  const [particleCount, setParticleCount] = useState(4000);
  const [speed, setSpeed] = useState(1.0);
  const [floatStrength, setFloatStrength] = useState(0.6);

  // --- Hand Gesture Tracking States ---
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [detectedGesture, setDetectedGesture] = useState<'planet' | 'disperse' | 'heart' | 'digit1' | 'digit2' | 'digit3'>('planet');
  const [isHandDetected, setIsHandDetected] = useState(false);
  
  // --- Simulator Override ---
  const [simulatedGesture, setSimulatedGesture] = useState<string | null>(null);

  // --- Refs for Animation Loop (Prevents Stale Closures) ---
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const colorRef = useRef(color);
  const sizeRef = useRef(particleSize);
  const speedRef = useRef(speed);
  const floatRef = useRef(floatStrength);
  const countRef = useRef(particleCount);

  // Hand tracking parameter refs for Three.js interpolation
  const handRollRef = useRef(0);
  const handOpennessRef = useRef(0);
  const handCenterRef = useRef({ x: 0.5, y: 0.5 });
  const handDetectedRef = useRef(false);

  // --- Sync React state to refs for high-frequency rendering loop ---
  useEffect(() => { colorRef.current = color; }, [color]);
  useEffect(() => { sizeRef.current = particleSize; }, [particleSize]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { floatRef.current = floatStrength; }, [floatStrength]);
  useEffect(() => { countRef.current = particleCount; }, [particleCount]);

  // --- Three.js Refs ---
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const pointsRef = useRef<THREE.Points | null>(null);
  const geometryRef = useRef<THREE.BufferGeometry | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);

  // Shape Target Buffers (coordinates stored flat [x, y, z, ...])
  const sphereBufferRef = useRef<Float32Array>(new Float32Array());
  const heartBufferRef = useRef<Float32Array>(new Float32Array());
  const digit1BufferRef = useRef<Float32Array>(new Float32Array());
  const digit2BufferRef = useRef<Float32Array>(new Float32Array());
  const digit3BufferRef = useRef<Float32Array>(new Float32Array());

  // Animation states
  const basePositionsRef = useRef<Float32Array>(new Float32Array()); // Morphed clean coordinates
  const randomOffsetsRef = useRef<Float32Array>(new Float32Array()); // Noise offsets for float waves

  // Active morph target pointer
  const activeGestureRef = useRef<'planet' | 'disperse' | 'heart' | 'digit1' | 'digit2' | 'digit3'>('planet');
  const activeStateRef = useRef<string>('planet');

  // --- Trigger Regeneration of Buffers on Count/Color changes ---
  useEffect(() => {
    const count = particleCount;
    
    // Generate high-fidelity coordinate buffers
    sphereBufferRef.current = generateCake(count);
    heartBufferRef.current = generateHeart(count, 0.16);
    digit1BufferRef.current = generateDigit1(count);
    digit2BufferRef.current = generateDigit2(count);
    digit3BufferRef.current = generateDigit3(count);

    // Initialize or adapt current positions
    const newBase = new Float32Array(count * 3);
    // If we already have coordinates, let's copy what we can to prevent flashing
    if (basePositionsRef.current.length > 0) {
      const minLength = Math.min(basePositionsRef.current.length, newBase.length);
      newBase.set(basePositionsRef.current.subarray(0, minLength));
      if (newBase.length > basePositionsRef.current.length) {
        newBase.set(sphereBufferRef.current.subarray(minLength), minLength);
      }
    } else {
      newBase.set(sphereBufferRef.current);
    }
    basePositionsRef.current = newBase;

    // Generate random offsets for floating waves [x_amp, y_amp, z_amp, phase_offset]
    const offsets = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const idx = i * 4;
      offsets[idx] = (Math.random() * 2 - 1);     // X scaling
      offsets[idx + 1] = (Math.random() * 2 - 1); // Y scaling
      offsets[idx + 2] = (Math.random() * 2 - 1); // Z scaling
      offsets[idx + 3] = Math.random() * Math.PI * 2; // phase offset
    }
    randomOffsetsRef.current = offsets;

    // Generate sparkling vertex colors
    updateVertexColors();

    // Reconfigure BufferGeometry
    if (geometryRef.current) {
      geometryRef.current.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      updateVertexColors();
    }
  }, [particleCount]);

  // Generate and apply sparkling vertex colors from active color choice
  const updateVertexColors = () => {
    const count = countRef.current;
    const colors = new Float32Array(count * 3);
    const active = activeStateRef.current;

    // Standard non-cake color settings: If heart is active, override to a beautiful hot pink, otherwise use user chosen color
    const activeColorHex = active === 'heart' ? '#ff4b91' : colorRef.current;
    const baseRGB = hexToRgb(activeColorHex);

    // Cake partition boundaries for custom styling
    const bottomBound = Math.floor(count * 0.35);
    const topBound = bottomBound + Math.floor(count * 0.25);
    const creamBound = topBound + Math.floor(count * 0.22);
    const toppingsBound = creamBound + Math.floor(count * 0.12);
    const candleStickBound = toppingsBound + Math.floor((count - toppingsBound) * 0.55);

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      
      if (active === 'planet') {
        // --- 1. Colorful Cake State coloring ---
        if (i < bottomBound) {
          // Bottom tier: Soft chocolate brown/lavender pastel
          colors[idx] = 0.85;     // Soft pinkish lavender base
          colors[idx + 1] = 0.55;
          colors[idx + 2] = 0.75;
        } else if (i < topBound) {
          // Top tier: Soft lemon custard yellow / pastel orange
          colors[idx] = 0.98;
          colors[idx + 1] = 0.85;
          colors[idx + 2] = 0.45;
        } else if (i < creamBound) {
          // Cream swirls: Creamy pristine white/light blue glow
          colors[idx] = 0.98;
          colors[idx + 1] = 0.98;
          colors[idx + 2] = 1.0;
        } else if (i < toppingsBound) {
          // Strawberries/Cherries: Vibrant red/strawberry pink
          colors[idx] = 1.0;
          colors[idx + 1] = 0.15;
          colors[idx + 2] = 0.35;
        } else if (i < candleStickBound) {
          // Candle stick: Magical cyan/teal
          colors[idx] = 0.05;
          colors[idx + 1] = 0.85;
          colors[idx + 2] = 0.95;
        } else {
          // Candle flame: Warm bright yellow-orange-red fire flame color
          const randFlame = Math.random();
          colors[idx] = 1.0;
          colors[idx + 1] = 0.35 + randFlame * 0.5;
          colors[idx + 2] = 0.05;
        }

        // Add some high-intensity glittering stars to the cake
        if (Math.random() < 0.08) {
          colors[idx] = 1.0;
          colors[idx + 1] = 1.0;
          colors[idx + 2] = 1.0;
        }
      } else {
        // --- 2. Normal Gesture adaptation (respects Color Picker or hot pink) ---
        const rand = Math.random();
        if (rand < 0.15) {
          colors[idx] = 1.0;
          colors[idx + 1] = 1.0;
          colors[idx + 2] = 1.0;
        } else if (rand < 0.3) {
          colors[idx] = Math.min(baseRGB.r + 0.3, 1.0);
          colors[idx + 1] = Math.min(baseRGB.g + 0.3, 1.0);
          colors[idx + 2] = Math.min(baseRGB.b + 0.3, 1.0);
        } else {
          const factor = 0.75 + Math.random() * 0.35; // Slight color flickering variation
          colors[idx] = Math.min(baseRGB.r * factor, 1.0);
          colors[idx + 1] = Math.min(baseRGB.g * factor, 1.0);
          colors[idx + 2] = Math.min(baseRGB.b * factor, 1.0);
        }
      }
    }

    if (geometryRef.current) {
      geometryRef.current.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometryRef.current.attributes.color.needsUpdate = true;
    }
  };

  // Re-trigger color update when color changes
  useEffect(() => {
    updateVertexColors();
  }, [color]);

  // Adjust material parameters on sliders changes
  useEffect(() => {
    if (pointsRef.current) {
      const material = pointsRef.current.material as THREE.PointsMaterial;
      material.size = particleSize;
    }
  }, [particleSize]);

  // --- Initialize Three.js Scene ---
  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;

    // 1. Scene & Setup
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#020617', 0.08); // Sleek slate-950 backdrop fog
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.z = 6;
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Lock ratio for performance
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor('#020617', 1); // Matches slate-950
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Interactive Group & Particles Mesh
    const group = new THREE.Group();
    scene.add(group);
    groupRef.current = group;

    const geometry = new THREE.BufferGeometry();
    geometryRef.current = geometry;

    // Initial position fill
    const initialPos = new Float32Array(countRef.current * 3);
    geometry.setAttribute('position', new THREE.BufferAttribute(initialPos, 3));
    updateVertexColors();

    const pointsMaterial = new THREE.PointsMaterial({
      size: sizeRef.current,
      vertexColors: true,
      map: createGlowTexture(),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geometry, pointsMaterial);
    pointsRef.current = points;
    group.add(points);

    // 5. Responsive ResizeObserver (Guarantees responsive canvas resize without viewport gaps)
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (rendererRef.current && cameraRef.current) {
          cameraRef.current.aspect = width / height;
          cameraRef.current.updateProjectionMatrix();
          rendererRef.current.setSize(width, height);
        }
      }
    });
    resizeObserver.observe(container);

    // 6. Animation Frame Loop
    let time = 0;
    const animate = () => {
      animationFrameIdRef.current = requestAnimationFrame(animate);

      if (!renderer || !scene || !camera || !points || !geometry) return;

      // Increment elapsed time based on speed setting
      time += 0.015 * speedRef.current;

      // Determine active gesture state: priority is Simulator Override, then real tracking
      let active: 'planet' | 'disperse' | 'heart' | 'digit1' | 'digit2' | 'digit3' = 'planet';
      if (simulatedGesture) {
        active = simulatedGesture as any;
      } else if (handDetectedRef.current) {
        active = activeGestureRef.current;
      }

      // Identify target coordinate buffer
      let targetBuffer = sphereBufferRef.current;
      if (active === 'heart') {
        targetBuffer = heartBufferRef.current;
      } else if (active === 'digit1') {
        targetBuffer = digit1BufferRef.current;
      } else if (active === 'digit2') {
        targetBuffer = digit2BufferRef.current;
      } else if (active === 'digit3') {
        targetBuffer = digit3BufferRef.current;
      }

      // Check sizes and safety
      const count = countRef.current;
      if (basePositionsRef.current.length < count * 3 || targetBuffer.length < count * 3) return;

      const positionAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
      const renderArray = positionAttr.array as Float32Array;
      const baseArray = basePositionsRef.current;
      const offsets = randomOffsetsRef.current;

      // Morphing Easing Factor
      // When forming a Heart, we increase the adsorption suction speed to make it snap elegantly
      const easeFactor = active === 'heart' ? 0.095 : 0.075;
      const localSpeed = easeFactor * speedRef.current;

      // Particle update loop (Calculates morph target, eases position, adds wave floating)
      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        const offIdx = i * 4;

        // Base target coordinate (from selected buffer)
        let tx = targetBuffer[idx];
        let ty = targetBuffer[idx + 1];
        let tz = targetBuffer[idx + 2];

        // If 'disperse' is active, expand particles radially outward based on openness score
        if (active === 'disperse') {
          // Openness factor (if simulated, lock to 0.8; if live hand, use tracked openness)
          const openness = simulatedGesture ? 0.8 : handOpennessRef.current;
          const expansion = 1.0 + openness * 3.5;
          tx = sphereBufferRef.current[idx] * expansion;
          ty = sphereBufferRef.current[idx + 1] * expansion;
          tz = sphereBufferRef.current[idx + 2] * expansion;
        }

        // 1. Double-buffered Morphing (linear interpolation)
        baseArray[idx]     += (tx - baseArray[idx]) * localSpeed;
        baseArray[idx + 1] += (ty - baseArray[idx + 1]) * localSpeed;
        baseArray[idx + 2] += (tz - baseArray[idx + 2]) * localSpeed;

        // 2. Add high-frequency micro-floating wave / flickering offsets
        const amp = 0.08 * floatRef.current;
        const phase = offsets[offIdx + 3] + time;
        
        // Multi-dimensional sin/cos float wave
        const fx = Math.sin(phase * 1.1) * amp * offsets[offIdx];
        const fy = Math.cos(phase * 0.9) * amp * offsets[offIdx + 1];
        const fz = Math.sin(phase * 1.3) * amp * offsets[offIdx + 2];

        // 3. Set visual coordinate inside WebGL attribute array
        renderArray[idx]     = baseArray[idx] + fx;
        renderArray[idx + 1] = baseArray[idx + 1] + fy;
        renderArray[idx + 2] = baseArray[idx + 2] + fz;
      }

      // Signal attribute modification to GPU
      positionAttr.needsUpdate = true;

      // --- Scene Macro Rotations & Tilting (Breathing / Hand sync) ---
      // 1. Constant breathing scale
      const breathe = 1.0 + Math.sin(time * 1.5) * 0.05 * floatRef.current;
      group.scale.set(breathe, breathe, breathe);

      // 2. Synchronized hand tilt and roll
      if (handDetectedRef.current && !simulatedGesture) {
        // Roll rotation matching hand wrist-pinky angle
        group.rotation.z += (handRollRef.current - group.rotation.z) * 0.12;

        // Pitch & Yaw tilting matching hand 2D center coordinates (looking inside 3D coordinate frame)
        // Normalized camera coordinates goes from 0 to 1, we center at -0.5
        const targetRotY = (handCenterRef.current.x - 0.5) * 1.5;
        const targetRotX = -(handCenterRef.current.y - 0.5) * 1.5;

        group.rotation.y += (targetRotY - group.rotation.y) * 0.1;
        group.rotation.x += (targetRotX - group.rotation.x) * 0.1;
      } else {
        // Autopilot idle space rotation (slow orbital spin)
        group.rotation.y += 0.005 * speedRef.current;
        group.rotation.x += 0.002 * speedRef.current;
        // Ease back to straight orientation
        group.rotation.z += (0 - group.rotation.z) * 0.06;
      }

      renderer.render(scene, camera);
    };

    animate();

    // Cleanup
    return () => {
      resizeObserver.disconnect();
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
      if (rendererRef.current && container.contains(rendererRef.current.domElement)) {
        container.removeChild(rendererRef.current.domElement);
      }
      scene.clear();
      renderer.dispose();
    };
  }, []);

  // --- Callback from MediaPipe Camera Feed ---
  const handleHandUpdate = (landmarks: any[] | undefined) => {
    if (!landmarks) {
      isHandDetected && setIsHandDetected(false);
      handDetectedRef.current = false;
      return;
    }

    // Process raw landmark positions
    const result = detectGesture(landmarks);
    
    // Smooth input parameters to reduce webcam jitter
    handRollRef.current = result.roll;
    handOpennessRef.current = result.openness;
    
    // Center point of palm computed using Index MCP (5)
    handCenterRef.current = {
      x: landmarks[9].x, // Middle finger MCP
      y: landmarks[9].y
    };

    handDetectedRef.current = true;
    if (!isHandDetected) setIsHandDetected(true);

    // Trigger state changes
    if (result.gesture !== detectedGesture) {
      setDetectedGesture(result.gesture);
      activeGestureRef.current = result.gesture;
    }
  };

  // Determine active displayed state
  const currentActiveState = simulatedGesture ? simulatedGesture : (isHandDetected ? detectedGesture : 'planet');

  // Dynamically update vertex colors when active gesture state changes (e.g. to/from heart)
  useEffect(() => {
    activeStateRef.current = currentActiveState;
    updateVertexColors();
  }, [currentActiveState]);

  return (
    <div className="relative w-screen h-screen bg-slate-950 overflow-hidden font-sans">
      
      {/* 3D WebGL Canvas Stage */}
      <div 
        ref={canvasContainerRef} 
        className="absolute inset-0 w-full h-full z-10"
        id="three-particles-stage"
      />

      {/* Background radial atmosphere vignetting */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/40 z-15 pointer-events-none" />

      {/* Floating Header & Gesture Indicator HUD */}
      <GestureHUD 
        currentGesture={currentActiveState}
        isSimulated={!!simulatedGesture}
        isHandDetected={isHandDetected}
      />

      {/* Glass Sidebar Control Panel */}
      <ControlPanel
        color={color}
        onColorChange={setColor}
        particleSize={particleSize}
        onParticleSizeChange={setParticleSize}
        particleCount={particleCount}
        onParticleCountChange={setParticleCount}
        speed={speed}
        onSpeedChange={setSpeed}
        floatStrength={floatStrength}
        onFloatStrengthChange={setFloatStrength}
        activeSimulatedGesture={simulatedGesture}
        onSimulateGesture={setSimulatedGesture}
        isCameraActive={isCameraActive}
      />

      {/* Floating Camera Picture-in-Picture Tracker */}
      <CameraFeed
        onHandUpdate={handleHandUpdate}
        isActive={isCameraActive}
        onActiveToggle={setIsCameraActive}
      />
    </div>
  );
}
