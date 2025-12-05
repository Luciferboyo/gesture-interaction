
import React, { useState, useEffect, useRef } from 'react';
import { Camera, Zap } from 'lucide-react';
import { useCamera } from './hooks/useCamera';
import { Visualizer, VisualizerPhase } from './components/Visualizer';
import { AppState } from './types';

// Updated Text Sequence to match the request
const TEXT_SEQUENCE = [
  { 
    id: 'intro',
    text: "我是\nLiang", // "I am Liang"
    sub: "I AM LIANG", 
    duration: 3500 
  },
  { 
    id: 'join',
    text: "和我一起", // "With me"
    sub: "WITH ME", 
    duration: 3500 
  },
  { 
    id: 'do',
    text: "做\n有趣的事", // "Do interesting things"
    sub: "DO INTERESTING THINGS", 
    duration: 4000 
  }
];

export default function App() {
  const { stream, error, permissionGranted, startCamera } = useCamera();
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [sequenceIndex, setSequenceIndex] = useState(-1);
  const [visualizerPhase, setVisualizerPhase] = useState<VisualizerPhase>('sphere');
  const [motionLevel, setMotionLevel] = useState(0);
  const [hasStartedInteraction, setHasStartedInteraction] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleStart = async () => {
    setAppState(AppState.REQUESTING_PERMISSION);
    await startCamera();
  };

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(e => console.error("Video play error:", e));
    }
  }, [stream]);

  // Main Interaction Controller
  useEffect(() => {
    if (permissionGranted && stream) {
      setAppState(AppState.ACTIVE);

      // Phase 0: Wait for motion to trigger Pillar (simulating "Touch Sphere")
      if (!hasStartedInteraction && motionLevel > 0.15) {
          setHasStartedInteraction(true);
          setVisualizerPhase('pillar'); // "Particles form a pillar"

          // Start the sequence timeline
          const timeline = async () => {
             // 1. Pillar lasts for 3 seconds
             await new Promise(r => setTimeout(r, 3000));
             
             // 2. Show "Hi" (Particle Text)
             setVisualizerPhase('text-hi');
             await new Promise(r => setTimeout(r, 4000));

             // 3. Show "I am Liang" (Ring particles + DOM text)
             setVisualizerPhase('ring');
             setSequenceIndex(0); // "我是 Liang"
             await new Promise(r => setTimeout(r, 3500));

             // 4. Show "With me" (Sphere/Heart particles + DOM text)
             setVisualizerPhase('sphere'); // Revert to sphere or abstract
             setSequenceIndex(1); // "和我一起"
             await new Promise(r => setTimeout(r, 3500));

             // 5. Show "Do interesting things" (Wave particles + DOM text)
             setVisualizerPhase('wave');
             setSequenceIndex(2); // "做有趣的事"
             await new Promise(r => setTimeout(r, 4000));

             // 6. End - Scatter (Hands down)
             setSequenceIndex(-1);
             setVisualizerPhase('scatter');
          };
          
          timeline();
      }
    }
  }, [permissionGranted, stream, motionLevel, hasStartedInteraction]);

  const currentText = sequenceIndex >= 0 ? TEXT_SEQUENCE[sequenceIndex] : null;

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden font-sans text-white select-none">
      
      {/* Background Video */}
      <video
        ref={videoRef}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${stream ? 'opacity-60' : 'opacity-0'}`}
        style={{ transform: 'scaleX(-1)' }}
        muted
        playsInline
        autoPlay
      />

      {/* Visualizer */}
      {stream && (
        <Visualizer 
          videoRef={videoRef}
          phase={visualizerPhase} 
          onMotion={(level) => setMotionLevel(level)} 
        />
      )}

      {/* Intro UI */}
      {appState === AppState.IDLE && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 z-50">
           <div className="max-w-md w-full p-8 text-center space-y-8 animate-fade-in-up">
              <div className="relative w-32 h-32 mx-auto">
                 <div className="absolute inset-0 bg-cyan-500 rounded-full blur-2xl opacity-40 animate-pulse"></div>
                 <div className="relative bg-black rounded-full w-full h-full flex items-center justify-center border border-cyan-500/50 shadow-[0_0_30px_rgba(0,255,255,0.3)]">
                    <Camera className="w-12 h-12 text-cyan-400" />
                 </div>
              </div>
              <h1 className="text-4xl font-black tracking-tighter text-white">YIVEN AR</h1>
              {error && <div className="text-red-400">{error}</div>}
              <button 
                onClick={handleStart}
                className="px-10 py-4 bg-white text-black rounded-full font-bold transition-transform hover:scale-105"
              >
                ENTER SYSTEM
              </button>
           </div>
        </div>
      )}

      {/* Start Prompt */}
      {appState === AppState.ACTIVE && !hasStartedInteraction && (
          <div className="absolute bottom-20 left-0 w-full text-center animate-pulse z-40">
              <p className="text-cyan-400 font-mono tracking-widest text-sm bg-black/50 inline-block px-4 py-2 rounded border border-cyan-500/30">
                  TOUCH THE SPHERE TO BEGIN
              </p>
          </div>
      )}

      {/* Text Overlay */}
      {appState === AppState.ACTIVE && currentText && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30 p-8">
           <div key={currentText.id} className="animate-fade-in-up text-center">
              <h2 className="font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-white/60 drop-shadow-[0_10px_30px_rgba(0,0,0,0.8)] glitch text-7xl md:text-9xl tracking-tighter whitespace-pre-line leading-tight" data-text={currentText.text}>
                {currentText.text}
              </h2>
              {currentText.sub && (
                <div className="mt-6 flex justify-center">
                   <p className="px-4 py-1 bg-white/10 backdrop-blur-md border border-white/20 text-xs md:text-sm text-cyan-200 font-mono tracking-[0.3em] uppercase">
                      {currentText.sub}
                   </p>
                </div>
              )}
           </div>
        </div>
      )}

    </div>
  );
}
