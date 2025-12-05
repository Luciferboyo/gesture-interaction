
import React, { useEffect, useRef } from 'react';
import { PARTICLE_COUNT, SPHERE_RADIUS, FOCAL_LENGTH } from '../constants';
import { Particle } from '../types';
import { MotionEngine } from './MotionDetector';

export type VisualizerPhase = 'sphere' | 'pillar' | 'text-hi' | 'ring' | 'wave' | 'scatter';

interface VisualizerProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  phase: VisualizerPhase;
  onMotion?: (intensity: number) => void;
}

export const Visualizer: React.FC<VisualizerProps> = ({ videoRef, phase, onMotion }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motionCanvasRef = useRef<HTMLCanvasElement>(document.createElement('canvas'));
  
  const particlesRef = useRef<Particle[]>([]);
  const targetsRef = useRef<{x: number, y: number, z: number}[]>([]);
  const animationFrameRef = useRef<number>(0);
  const motionEngineRef = useRef<MotionEngine | null>(null);
  const rotationRef = useRef({ x: 0, y: 0 });
  const motionDataRef = useRef({ x: 0.5, y: 0.5, intensity: 0 });

  // Helper to generate text coordinates
  const generateTextTargets = (text: string): {x: number, y: number, z: number}[] => {
    const w = 400;
    const h = 200;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return [];

    ctx.fillStyle = '#000'; // bg
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = '#fff'; // text
    ctx.font = 'bold 120px "Permanent Marker", sans-serif'; // Use the handwriting font
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w/2, h/2);

    const data = ctx.getImageData(0,0,w,h).data;
    const points: {x: number, y: number, z: number}[] = [];
    
    // Sample pixels
    const gap = 3;
    for (let y = 0; y < h; y += gap) {
      for (let x = 0; x < w; x += gap) {
        if (data[(y * w + x) * 4] > 128) {
          // Map to 3D space centered at 0,0
          points.push({
            x: (x - w/2) * 2.5,
            y: -(y - h/2) * 2.5, // Flip Y for canvas
            z: 0
          });
        }
      }
    }
    return points;
  };

  // Initialize Motion Engine
  useEffect(() => {
    motionCanvasRef.current.width = 64;
    motionCanvasRef.current.height = 48;
    motionEngineRef.current = new MotionEngine(64, 48);
  }, []);

  // Initialize Particles
  useEffect(() => {
    const particles: Particle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 2) - 1);
      
      const x = SPHERE_RADIUS * Math.sin(phi) * Math.cos(theta);
      const y = SPHERE_RADIUS * Math.sin(phi) * Math.sin(theta);
      const z = SPHERE_RADIUS * Math.cos(phi);

      particles.push({
        x, y, z,
        vx: 0, vy: 0, vz: 0,
        baseX: x, baseY: y, baseZ: z, // Keep sphere as default base
        size: Math.random() * 2 + 0.5,
        color: '#ffffff',
        alpha: Math.random() * 0.5 + 0.5
      });
    }
    particlesRef.current = particles;
    // Init targets to match sphere
    targetsRef.current = particles.map(p => ({x: p.baseX, y: p.baseY, z: p.baseZ}));
  }, []);

  // Calculate Targets based on Phase
  useEffect(() => {
    const targets: {x: number, y: number, z: number}[] = [];
    const count = PARTICLE_COUNT;

    if (phase === 'text-hi') {
       const textPoints = generateTextTargets("Hi");
       // Assign text points to particles
       for (let i = 0; i < count; i++) {
         if (i < textPoints.length) {
           targets.push(textPoints[i]);
         } else {
           // Excess particles float in background
           const theta = Math.random() * Math.PI * 2;
           const r = 300 + Math.random() * 100;
           targets.push({
             x: r * Math.cos(theta),
             y: (Math.random() - 0.5) * 400,
             z: r * Math.sin(theta) + 100
           });
         }
       }
    } else if (phase === 'pillar') {
       // Cylinder / Pillar shape
       for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 20; // 10 spirals
          const h = ((i / count) - 0.5) * 600; // height spread
          const r = 80 + Math.random() * 40;
          targets.push({
             x: r * Math.cos(angle),
             y: h,
             z: r * Math.sin(angle)
          });
       }
    } else if (phase === 'ring') {
       // Flat Ring / Halo (for "I am Liang")
       for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const r = 200 + Math.random() * 50;
          targets.push({
             x: r * Math.cos(angle),
             y: (Math.random() - 0.5) * 30, // Flat
             z: r * Math.sin(angle)
          });
       }
    } else if (phase === 'wave') {
       // Wavy field (for "Interesting things")
       for (let i = 0; i < count; i++) {
         const x = (Math.random() - 0.5) * 800;
         const z = (Math.random() - 0.5) * 400;
         targets.push({
           x,
           y: Math.sin(x * 0.02) * 100 + Math.cos(z * 0.02) * 50,
           z
         });
       }
    } else if (phase === 'scatter') {
       // Explosion out
       for (let i = 0; i < count; i++) {
          targets.push({
            x: (Math.random() - 0.5) * 2000,
            y: (Math.random() - 0.5) * 2000,
            z: (Math.random() - 0.5) * 2000
          });
       }
    } else {
       // Default Sphere
       for (let i = 0; i < count; i++) {
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos((Math.random() * 2) - 1);
          targets.push({
            x: SPHERE_RADIUS * Math.sin(phi) * Math.cos(theta),
            y: SPHERE_RADIUS * Math.sin(phi) * Math.sin(theta),
            z: SPHERE_RADIUS * Math.cos(phi)
          });
       }
    }

    targetsRef.current = targets;
  }, [phase]);

  // Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionCtx = motionCanvasRef.current.getContext('2d', { willReadFrequently: true });
    
    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Process Motion
      const video = videoRef.current;
      if (video && video.readyState >= 2 && motionCtx && motionEngineRef.current) {
        motionCtx.drawImage(video, 0, 0, 64, 48);
        const frameData = motionCtx.getImageData(0, 0, 64, 48).data;
        const result = motionEngineRef.current.detect(frameData);
        
        motionDataRef.current = {
            x: motionDataRef.current.x * 0.8 + result.x * 0.2,
            y: motionDataRef.current.y * 0.8 + result.y * 0.2,
            intensity: result.intensity
        };

        if (onMotion) onMotion(result.intensity);
      }

      const { x: motionX, y: motionY, intensity: motionIntensity } = motionDataRef.current;
      const motionScreenX = (1 - motionX) * canvas.width;
      const motionScreenY = motionY * canvas.height;

      // 2. Physics & Rotation
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      
      // Auto-rotation
      if (phase === 'pillar') {
         rotationRef.current.y += 0.05; // Fast spin for pillar
      } else if (phase === 'text-hi') {
         rotationRef.current.y = 0; // Lock text facing front
         rotationRef.current.x = 0;
      } else {
         rotationRef.current.y += 0.002;
         rotationRef.current.x += 0.001;
      }

      // Add mouse/motion influence to rotation slightly
      if (phase === 'sphere' && motionIntensity > 0.05) {
        rotationRef.current.y += motionIntensity * 0.05;
      }

      const sinY = Math.sin(rotationRef.current.y);
      const cosY = Math.cos(rotationRef.current.y);
      const sinX = Math.sin(rotationRef.current.x);
      const cosX = Math.cos(rotationRef.current.x);

      // Interaction Radius
      const interactRadius = 250;
      const interactRadiusSq = interactRadius * interactRadius;

      // Determine colors based on phase
      let pColor = '#00ffff';
      if (phase === 'pillar') pColor = '#00ffff';
      if (phase === 'text-hi') pColor = '#ffffff';
      if (phase === 'ring') pColor = '#ff0055'; // Red for "Liang"
      if (phase === 'wave') pColor = '#ffff00'; // Yellow for "Fun"

      particlesRef.current.forEach((p, i) => {
        const target = targetsRef.current[i] || targetsRef.current[0];
        
        // --- Physics ---
        // Move towards target shape
        const k = (phase === 'text-hi') ? 0.15 : 0.05; // Text snaps faster
        const ax = (target.x - p.x) * k;
        const ay = (target.y - p.y) * k;
        const az = (target.z - p.z) * k;

        p.vx += ax;
        p.vy += ay;
        p.vz += az;
        
        // Damping
        p.vx *= 0.85;
        p.vy *= 0.85;
        p.vz *= 0.85;

        // Apply velocity
        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;

        // --- Projection ---
        // 3D Rotation
        let x1, y1, z1;
        
        // Don't rotate text-hi globally, only individual turbulence
        if (phase === 'text-hi') {
            x1 = p.x;
            y1 = p.y;
            z1 = p.z;
        } else {
            x1 = p.x * cosY - p.z * sinY;
            z1 = p.z * cosY + p.x * sinY;
            y1 = p.y * cosX - z1 * sinX;
        }

        const scale = FOCAL_LENGTH / (FOCAL_LENGTH + z1);
        const x2d = x1 * scale + cx;
        const y2d = y1 * scale + cy;

        // --- Interaction ---
        if (scale > 0 && motionIntensity > 0.02) {
           const dx = x2d - motionScreenX;
           const dy = y2d - motionScreenY;
           const distSq = dx*dx + dy*dy;
           
           if (distSq < interactRadiusSq) {
              const force = (interactRadius - Math.sqrt(distSq)) / interactRadius;
              const angle = Math.atan2(dy, dx);
              
              // Push hard if pillar or sphere, softer if text
              const strength = (phase === 'text-hi') ? 20 : 50; 
              
              p.vx += Math.cos(angle) * strength * force * motionIntensity;
              p.vy += Math.sin(angle) * strength * force * motionIntensity;
           }
        }

        // --- Draw ---
        if (scale > 0) {
           ctx.fillStyle = pColor;
           ctx.globalAlpha = Math.min(1, p.alpha * scale);
           
           // Highlight "Hi" particles
           if (phase === 'text-hi') {
              ctx.shadowBlur = 10;
              ctx.shadowColor = 'white';
           } else {
              ctx.shadowBlur = 0;
           }

           const size = p.size * scale;
           ctx.beginPath();
           ctx.arc(x2d, y2d, size, 0, Math.PI * 2);
           ctx.fill();
        }
      });

      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;

      // Debug / HUD
      if (phase !== 'scatter') {
          ctx.font = '10px monospace';
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.fillText(`SYS.PHASE: ${phase.toUpperCase()}`, 20, canvas.height - 20);
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [phase, onMotion, videoRef]);

  return (
    <canvas 
      ref={canvasRef} 
      className="absolute top-0 left-0 w-full h-full pointer-events-none z-10"
    />
  );
};
