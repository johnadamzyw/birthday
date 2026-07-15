import { useEffect, useRef, useState } from 'react';
import { Camera, Video, VideoOff, Loader2, Sparkles, AlertCircle } from 'lucide-react';

interface CameraFeedProps {
  onHandUpdate: (landmarks: any[] | undefined) => void;
  isActive: boolean;
  onActiveToggle: (active: boolean) => void;
}

export default function CameraFeed({ onHandUpdate, isActive, onActiveToggle }: CameraFeedProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [trackingStatus, setTrackingStatus] = useState<'idle' | 'tracking' | 'error'>('idle');
  const [showFeed, setShowFeed] = useState(true);

  // References to keep track of MediaPipe instances
  const handsInstanceRef = useRef<any>(null);
  const cameraInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!isActive) {
      // Clean up camera and hands if turned off
      stopCamera();
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    // Give the CDN scripts a moment to ensure they are available
    const checkMediaPipe = () => {
      const win = window as any;
      if (win.Hands && win.Camera) {
        initializeMediaPipe();
      } else {
        // Retry
        setTimeout(checkMediaPipe, 200);
      }
    };

    checkMediaPipe();

    return () => {
      stopCamera();
    };
  }, [isActive]);

  const stopCamera = () => {
    onHandUpdate(undefined);
    setTrackingStatus('idle');

    if (cameraInstanceRef.current) {
      try {
        cameraInstanceRef.current.stop();
      } catch (e) {
        console.error("Error stopping camera: ", e);
      }
      cameraInstanceRef.current = null;
    }

    if (handsInstanceRef.current) {
      try {
        handsInstanceRef.current.close();
      } catch (e) {
        console.error("Error closing hands instance: ", e);
      }
      handsInstanceRef.current = null;
    }

    setIsLoading(false);
  };

  const initializeMediaPipe = async () => {
    const win = window as any;
    if (!videoRef.current) return;

    try {
      // Initialize Hands
      const hands = new win.Hands({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        }
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.55,
        minTrackingConfidence: 0.55
      });

      hands.onResults((results: any) => {
        const landmarks = results.multiHandLandmarks?.[0];
        onHandUpdate(landmarks);
        
        if (landmarks) {
          setTrackingStatus('tracking');
          drawHandSkeleton(landmarks);
        } else {
          setTrackingStatus('idle');
          clearSkeleton();
        }
      });

      handsInstanceRef.current = hands;

      // Start Camera
      const camera = new win.Camera(videoRef.current, {
        onFrame: async () => {
          if (videoRef.current && handsInstanceRef.current) {
            await handsInstanceRef.current.send({ image: videoRef.current });
          }
        },
        width: 320,
        height: 240
      });

      cameraInstanceRef.current = camera;
      await camera.start();
      setIsLoading(false);
    } catch (err: any) {
      console.error("MediaPipe Init Error:", err);
      setErrorMsg("Unable to access camera or load MediaPipe. Please allow camera permissions.");
      setTrackingStatus('error');
      setIsLoading(false);
      onActiveToggle(false);
    }
  };

  // Draw 2D glowing hand skeleton on top of PIP video
  const drawHandSkeleton = (landmarks: any[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Connections map
    const connections = [
      // Thumb
      [0, 1], [1, 2], [2, 3], [3, 4],
      // Index
      [0, 5], [5, 6], [6, 7], [7, 8],
      // Middle
      [0, 9], [9, 10], [10, 11], [11, 12],
      // Ring
      [0, 13], [13, 14], [14, 15], [15, 16],
      // Pinky
      [0, 17], [17, 18], [18, 19], [19, 20],
      // Palm connections
      [5, 9], [9, 13], [13, 17]
    ];

    const width = canvas.width;
    const height = canvas.height;

    // Draw glowing pink lines
    ctx.strokeStyle = '#f472b6'; // tailwind pink-400
    ctx.lineWidth = 3;
    ctx.shadowColor = '#ec4899'; // tailwind pink-500
    ctx.shadowBlur = 8;
    ctx.lineCap = 'round';

    connections.forEach(([s, e]) => {
      const start = landmarks[s];
      const end = landmarks[e];
      if (start && end) {
        ctx.beginPath();
        // MediaPipe coords are mirrored for front cameras, let's keep it direct to match video
        ctx.moveTo(start.x * width, start.y * height);
        ctx.lineTo(end.x * width, end.y * height);
        ctx.stroke();
      }
    });

    // Draw glowing keypoints
    ctx.shadowBlur = 10;
    landmarks.forEach((lm, idx) => {
      ctx.beginPath();
      ctx.arc(lm.x * width, lm.y * height, 4, 0, 2 * Math.PI);
      
      // Highlight fingertips
      if ([4, 8, 12, 16, 20].includes(idx)) {
        ctx.fillStyle = '#fdf2f8'; // very light pink core
        ctx.strokeStyle = '#db2777'; // dark pink border
        ctx.lineWidth = 1.5;
        ctx.arc(lm.x * width, lm.y * height, 6, 0, 2 * Math.PI);
      } else {
        ctx.fillStyle = '#ec4899';
      }
      ctx.fill();
    });

    // Reset shadow
    ctx.shadowBlur = 0;
  };

  const clearSkeleton = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  return (
    <div id="camera-feed-pip" className="fixed top-4 right-4 z-50 flex flex-col items-end gap-2">
      {/* Control buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => {
            if (isActive) {
              onActiveToggle(false);
            } else {
              onActiveToggle(true);
            }
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold backdrop-blur-md shadow-lg border transition-all duration-300 ${
            isActive
              ? 'bg-rose-500/80 hover:bg-rose-600/80 text-white border-rose-400/30'
              : 'bg-emerald-500/80 hover:bg-emerald-600/80 text-white border-emerald-400/30'
          }`}
        >
          {isActive ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
          {isActive ? '关闭相机 (Disable Camera)' : '开启手势追踪 (Enable Gestures)'}
        </button>

        {isActive && (
          <button
            onClick={() => setShowFeed(!showFeed)}
            className="flex items-center justify-center w-8 h-8 rounded-full text-xs font-semibold backdrop-blur-md shadow-lg border bg-slate-900/80 border-slate-700/50 hover:bg-slate-800/80 text-slate-200 transition-all duration-300"
            title={showFeed ? "Hide Preview" : "Show Preview"}
          >
            {showFeed ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Error message */}
      {errorMsg && (
        <div className="max-w-xs bg-rose-950/80 border border-rose-800/50 backdrop-blur-md text-rose-200 text-xs px-3 py-2 rounded-xl flex items-start gap-2 shadow-xl animate-bounce">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Camera PiP box */}
      {isActive && showFeed && (
        <div className="relative w-48 h-36 bg-slate-950/90 rounded-2xl overflow-hidden border border-slate-800/60 shadow-2xl backdrop-blur-md transition-all duration-300 group">
          {/* Video Stream (Mirrored for natural intuition) */}
          <video
            ref={videoRef}
            className="absolute inset-0 w-full h-full object-cover -scale-x-100 opacity-60"
            playsInline
            muted
            autoplay
          />

          {/* Skeleton Overlay Canvas (Mirrored to align with mirrored video) */}
          <canvas
            ref={canvasRef}
            width={192}
            height={144}
            className="absolute inset-0 w-full h-full -scale-x-100 z-10"
          />

          {/* Glowing edge on track */}
          {trackingStatus === 'tracking' && (
            <div className="absolute inset-0 border border-pink-500/50 rounded-2xl pointer-events-none z-20 animate-pulse" />
          )}

          {/* Overlay info / HUD */}
          <div className="absolute bottom-1.5 left-2 z-20 flex items-center gap-1.5 bg-slate-950/70 px-2 py-0.5 rounded-full text-[10px] font-mono border border-slate-800/40">
            {trackingStatus === 'tracking' ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-ping" />
                <span className="text-pink-300 flex items-center gap-1 font-semibold">
                  <Sparkles className="w-2.5 h-2.5" /> TRACKED
                </span>
              </>
            ) : isLoading ? (
              <>
                <Loader2 className="w-2.5 h-2.5 animate-spin text-indigo-400" />
                <span className="text-indigo-300">LOADING...</span>
              </>
            ) : (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                <span className="text-slate-400">WAITING FOR HAND</span>
              </>
            )}
          </div>

          {/* Performance warning / overlay description */}
          <div className="absolute top-1.5 left-2 z-20 text-[8px] bg-slate-900/60 text-slate-400 px-1.5 py-0.5 rounded border border-slate-800/40 opacity-0 group-hover:opacity-100 transition-opacity">
            Mirror Mode
          </div>
        </div>
      )}
    </div>
  );
}
