import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Cake, Heart, Compass, Smile } from 'lucide-react';

interface GestureHUDProps {
  currentGesture: string;
  isSimulated: boolean;
  isHandDetected: boolean;
}

export default function GestureHUD({ currentGesture, isSimulated, isHandDetected }: GestureHUDProps) {
  // Map gestures to human-friendly display titles and descriptive taglines
  const getGestureInfo = (gest: string) => {
    switch (gest) {
      case 'disperse':
        return {
          title: '粒子星云 (Dispersed Nebula)',
          desc: '五指全部张开，粉色能量粒子如星光般散落四溢',
          color: 'text-pink-300',
          bgGlow: 'bg-pink-500/10 border-pink-500/30',
          icon: Compass
        };
      case 'heart':
        return {
          title: '3D 浪漫爱心 (Glowing Heart)',
          desc: '拇指与食指捏合，粒子瞬间凝聚成厚重立体的发光爱心',
          color: 'text-rose-400 font-bold',
          bgGlow: 'bg-rose-500/10 border-rose-500/30',
          icon: Heart
        };
      case 'digit1':
        return {
          title: '数字 "1" (Digit One)',
          desc: '食指立起，粒子流迅速重组为挺拔的发光竖线',
          color: 'text-cyan-400 font-semibold',
          bgGlow: 'bg-cyan-500/10 border-cyan-500/30',
          icon: Smile
        };
      case 'digit2':
        return {
          title: '数字 "2" (Digit Two)',
          desc: '食指与中指比 V，粒子流畅偏转组成双翼形态',
          color: 'text-purple-400 font-semibold',
          bgGlow: 'bg-purple-500/10 border-purple-500/30',
          icon: Smile
        };
      case 'digit3':
        return {
          title: '数字 "3" (Digit Three)',
          desc: '伸出三指，粒子沿优美的正弦双螺旋轨迹合围成3',
          color: 'text-amber-400 font-semibold',
          bgGlow: 'bg-amber-500/10 border-amber-500/30',
          icon: Smile
        };
      case 'planet':
      default:
        return {
          title: '丰富多彩的粒子蛋糕 (Colorful Cake)',
          desc: '默认加载状态，粒子交织缠绕，组成一个丰富多彩的 3D 双层发光蜡烛蛋糕',
          color: 'text-pink-400',
          bgGlow: 'bg-pink-500/5 border-pink-500/20',
          icon: Cake
        };
    }
  };

  const info = getGestureInfo(currentGesture);
  const Icon = info.icon;

  return (
    <div className="absolute inset-x-0 top-12 pointer-events-none flex flex-col items-center justify-center text-center z-30 px-6">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentGesture}
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className={`flex flex-col items-center p-5 md:p-6 rounded-2xl backdrop-blur-md border shadow-2xl max-w-lg ${info.bgGlow}`}
        >
          {/* Badge */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/60 border border-slate-800/40 text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-2.5">
            <span className={`w-1.5 h-1.5 rounded-full ${isHandDetected && !isSimulated ? 'bg-pink-500 animate-pulse' : 'bg-slate-600'}`} />
            <span>
              {isSimulated 
                ? '💻 模拟姿态驱动 (Simulation Mode)' 
                : isHandDetected 
                  ? '👋 实时姿态驱动 (Webcam Live)' 
                  : '🤖 自动呼吸演化 (Auto Resting)'
              }
            </span>
          </div>

          {/* Title */}
          <div className="flex items-center gap-2.5">
            <Icon className={`w-5 h-5 ${info.color}`} />
            <h2 className={`text-base md:text-xl font-bold font-sans tracking-tight ${info.color}`}>
              {info.title}
            </h2>
          </div>

          {/* Description */}
          <p className="text-xs md:text-sm text-slate-300 mt-2 font-mono leading-relaxed max-w-sm">
            {info.desc}
          </p>
        </motion.div>
      </AnimatePresence>

      {/* Helper guide hint at the bottom */}
      {!isSimulated && !isHandDetected && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.7 }}
          className="fixed bottom-6 inset-x-0 text-center pointer-events-none z-30"
        >
          <span className="bg-slate-950/80 border border-slate-800/40 backdrop-blur-md px-4 py-2 rounded-full text-[11px] text-slate-400 font-mono tracking-wide">
            💡 提示: 点击右上角 “开启手势追踪” 并授权摄像头，即可隔空手势控球！
          </span>
        </motion.div>
      )}
    </div>
  );
}
