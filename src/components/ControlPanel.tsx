import { useState } from 'react';
import { 
  Sliders, 
  Palette, 
  Sparkles, 
  HelpCircle, 
  ChevronRight, 
  ChevronLeft, 
  RotateCcw,
  MousePointer,
  Heart,
  Cake,
  Wind,
  Smile,
  Video
} from 'lucide-react';

interface ControlPanelProps {
  // Particle Configs
  color: string;
  onColorChange: (color: string) => void;
  particleSize: number;
  onParticleSizeChange: (size: number) => void;
  particleCount: number;
  onParticleCountChange: (count: number) => void;
  speed: number;
  onSpeedChange: (speed: number) => void;
  floatStrength: number;
  onFloatStrengthChange: (strength: number) => void;

  // Simulator mode overrides
  activeSimulatedGesture: string | null;
  onSimulateGesture: (gesture: string | null) => void;

  // Camera tracking active state
  isCameraActive: boolean;
}

export default function ControlPanel({
  color,
  onColorChange,
  particleSize,
  onParticleSizeChange,
  particleCount,
  onParticleCountChange,
  speed,
  onSpeedChange,
  floatStrength,
  onFloatStrengthChange,
  activeSimulatedGesture,
  onSimulateGesture,
  isCameraActive
}: ControlPanelProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'settings' | 'simulator' | 'guide'>('settings');

  const presets = [
    { name: '淡雅粉 (Soft Pink)', hex: '#f472b6', label: 'Pink' },
    { name: '赛博紫 (Neon Violet)', hex: '#a855f7', label: 'Violet' },
    { name: '冰晶蓝 (Ice Cyan)', hex: '#22d3ee', label: 'Cyan' },
    { name: '荧光绿 (Lime Emerald)', hex: '#34d399', label: 'Emerald' },
    { name: '极光金 (Aura Gold)', hex: '#fbbf24', label: 'Gold' },
  ];

  const simulatedGestures = [
    { id: null, label: '无模拟 (Auto/Cam)', icon: Video, desc: 'Use webcam gesture tracking' },
    { id: 'planet', label: '1. 多彩蛋糕 (Cake)', icon: Cake, desc: 'Default floating 3D birthday cake' },
    { id: 'disperse', label: '2. 粒子散开 (Disperse)', icon: Wind, desc: 'Five fingers wide open' },
    { id: 'heart', label: '3. 浪漫爱心 (Heart)', icon: Heart, desc: 'Pinch thumb and index' },
    { id: 'digit1', label: '4. 数字 "1" (Line)', icon: Smile, desc: 'Extend index finger only' },
    { id: 'digit2', label: '5. 数字 "2" (V-Sign)', icon: Smile, desc: 'Extend index + middle fingers' },
    { id: 'digit3', label: '6. 数字 "3" (Three)', icon: Smile, desc: 'Extend three fingers' },
  ];

  return (
    <div 
      className={`fixed top-4 left-4 z-40 transition-all duration-300 max-h-[92vh] flex ${
        isOpen ? 'w-80 md:w-96' : 'w-12'
      }`}
    >
      {/* Sidebar toggle tab */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="absolute top-2 -right-10 flex items-center justify-center w-8 h-10 rounded-r-xl bg-slate-950/85 backdrop-blur-lg border border-l-0 border-slate-800/60 shadow-xl text-slate-400 hover:text-pink-400 transition-colors cursor-pointer"
      >
        {isOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
      </button>

      {/* Main glass card container */}
      <div 
        className={`w-full bg-slate-950/85 border border-slate-800/60 backdrop-blur-xl rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-800/40 bg-slate-900/40 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-pink-500/20 flex items-center justify-center border border-pink-500/40">
            <Sparkles className="w-4.5 h-4.5 text-pink-400 animate-pulse" />
          </div>
          <div>
            <h1 className="text-sm font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-400 to-indigo-400">
              粒子姿态实验室
            </h1>
            <p className="text-[10px] text-slate-400 font-mono">PARTICLE GESTURE LAB</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800/30 text-xs text-slate-400">
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-2.5 flex items-center justify-center gap-2 border-b-2 font-medium transition-all ${
              activeTab === 'settings' 
                ? 'border-pink-500 text-pink-400 bg-pink-500/5' 
                : 'border-transparent hover:text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            调色/参数
          </button>
          <button
            onClick={() => setActiveTab('simulator')}
            className={`flex-1 py-2.5 flex items-center justify-center gap-2 border-b-2 font-medium transition-all ${
              activeTab === 'simulator' 
                ? 'border-pink-500 text-pink-400 bg-pink-500/5' 
                : 'border-transparent hover:text-slate-200'
            }`}
          >
            <MousePointer className="w-3.5 h-3.5" />
            姿态模拟
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`flex-1 py-2.5 flex items-center justify-center gap-2 border-b-2 font-medium transition-all ${
              activeTab === 'guide' 
                ? 'border-pink-500 text-pink-400 bg-pink-500/5' 
                : 'border-transparent hover:text-slate-200'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            手势指南
          </button>
        </div>

        {/* Content Area with custom scrollbar */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5 max-h-[65vh] text-sm text-slate-300">
          {activeTab === 'settings' && (
            <>
              {/* Color Preset Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  <Palette className="w-3.5 h-3.5 text-pink-400" />
                  <span>核心粒子色调 (Color Palettes)</span>
                </div>
                
                {/* Palette button grid */}
                <div className="grid grid-cols-2 gap-2">
                  {presets.map((p) => (
                    <button
                      key={p.hex}
                      onClick={() => onColorChange(p.hex)}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border text-left text-xs transition-all ${
                        color.toLowerCase() === p.hex.toLowerCase()
                          ? 'border-pink-500 bg-pink-500/10 text-pink-200 font-semibold'
                          : 'border-slate-800 bg-slate-900/30 hover:border-slate-700 hover:bg-slate-900/50 text-slate-300'
                      }`}
                    >
                      <span 
                        className="w-3 h-3 rounded-full shrink-0 border border-white/20 shadow"
                        style={{ backgroundColor: p.hex }}
                      />
                      <span className="truncate">{p.name}</span>
                    </button>
                  ))}
                </div>

                {/* Custom Color Selector */}
                <div className="flex items-center justify-between gap-3 p-2 bg-slate-900/40 rounded-xl border border-slate-800/40">
                  <span className="text-xs text-slate-400 font-medium">自定义颜色 Custom Hex:</span>
                  <div className="flex items-center gap-2">
                    <input 
                      type="color" 
                      value={color}
                      onChange={(e) => onColorChange(e.target.value)}
                      className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer"
                    />
                    <input 
                      type="text" 
                      value={color.toUpperCase()}
                      onChange={(e) => onColorChange(e.target.value)}
                      className="w-20 bg-slate-950 border border-slate-800 text-[11px] px-1.5 py-1 rounded text-center font-mono text-pink-400 focus:outline-none focus:border-pink-500"
                    />
                  </div>
                </div>
              </div>

              {/* Sliders Area */}
              <div className="space-y-4 pt-2 border-t border-slate-900">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  <Sliders className="w-3.5 h-3.5 text-pink-400" />
                  <span>高级渲染参数 (Parameters)</span>
                </div>

                {/* Particle Count Slider */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>粒子数量 (Density)</span>
                    <span className="font-mono text-pink-400 font-semibold">{particleCount} P</span>
                  </div>
                  <input
                    type="range"
                    min="2000"
                    max="8000"
                    step="500"
                    value={particleCount}
                    onChange={(e) => onParticleCountChange(parseInt(e.target.value))}
                    className="w-full accent-pink-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-500 italic">提升数量会增强视觉厚度，减少数量提升性能</p>
                </div>

                {/* Particle Size Slider */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>粒子尺寸 (Glow Size)</span>
                    <span className="font-mono text-pink-400 font-semibold">{(particleSize * 100).toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.01"
                    max="0.08"
                    step="0.005"
                    value={particleSize}
                    onChange={(e) => onParticleSizeChange(parseFloat(e.target.value))}
                    className="w-full accent-pink-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                {/* Speed Slider */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>形变与呼吸速率 (Morph Speed)</span>
                    <span className="font-mono text-pink-400 font-semibold">{speed.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="2.5"
                    step="0.1"
                    value={speed}
                    onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
                    className="w-full accent-pink-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                {/* Float Strength Slider */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>漂浮抖动幅度 (Float Noise)</span>
                    <span className="font-mono text-pink-400 font-semibold">{floatStrength.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.0"
                    max="2.0"
                    step="0.1"
                    value={floatStrength}
                    onChange={(e) => onFloatStrengthChange(parseFloat(e.target.value))}
                    className="w-full accent-pink-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>

              {/* Reset to defaults */}
              <button
                onClick={() => {
                  onColorChange('#f472b6');
                  onParticleSizeChange(0.025);
                  onParticleCountChange(4000);
                  onSpeedChange(1.0);
                  onFloatStrengthChange(0.6);
                }}
                className="w-full py-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-4"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                重置渲染默认 (Restore Defaults)
              </button>
            </>
          )}

          {activeTab === 'simulator' && (
            <div className="space-y-4">
              <div className="p-3 bg-indigo-950/20 border border-indigo-900/30 rounded-xl text-xs text-indigo-300 leading-relaxed">
                <strong>💡 模拟模式 (Simulator Mode):</strong> 无需开启摄像头！您可以直接点击下方按钮触发粒子系统的各种高保真3D形变与手势效果，方便调试与展示。
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  选择测试手势 Choose State:
                </div>

                <div className="flex flex-col gap-1.5">
                  {simulatedGestures.map((item) => {
                    const Icon = item.icon;
                    const isSelected = activeSimulatedGesture === item.id;
                    return (
                      <button
                        key={item.id ?? 'none'}
                        onClick={() => onSimulateGesture(item.id)}
                        className={`w-full p-2.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                          isSelected
                            ? 'border-pink-500 bg-pink-500/10 text-white shadow-md'
                            : 'border-slate-800/60 bg-slate-900/30 hover:bg-slate-900/60 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                            isSelected ? 'bg-pink-500/20 text-pink-400' : 'bg-slate-800 text-slate-400'
                          }`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold font-mono">{item.label}</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">{item.desc}</div>
                          </div>
                        </div>
                        {isSelected && (
                          <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-ping mr-2" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'guide' && (
            <div className="space-y-4 font-mono text-xs text-slate-400">
              <div className="p-2.5 bg-pink-950/20 border border-pink-900/30 rounded-xl text-pink-200 font-semibold leading-normal">
                👋 物理手势与交互说明 (Instructions)
              </div>
              
              <div className="space-y-3.5">
                <div className="p-3 bg-slate-900/30 rounded-xl border border-slate-800/40">
                  <div className="font-bold text-pink-300 flex items-center gap-1.5 mb-1 text-xs">
                    <span className="text-[10px] bg-pink-950 text-pink-400 px-1.5 py-0.5 rounded border border-pink-900/40">姿态 1</span>
                    多彩蛋糕 (Colorful Cake)
                  </div>
                  <p className="leading-relaxed text-[11px]">
                    <strong>手姿:</strong> 默认未检测到手部，或手势处于自然放置状态。<br />
                    <strong>效果:</strong> 粒子带有轻微漂浮、呼吸、闪烁效果，交织重组成一个丰富多彩的 3D 发光双层生日蛋糕。
                  </p>
                </div>

                <div className="p-3 bg-slate-900/30 rounded-xl border border-slate-800/40">
                  <div className="font-bold text-pink-300 flex items-center gap-1.5 mb-1 text-xs">
                    <span className="text-[10px] bg-pink-950 text-pink-400 px-1.5 py-0.5 rounded border border-pink-900/40">姿态 2</span>
                    星云散开 (Nebula Disperse)
                  </div>
                  <p className="leading-relaxed text-[11px]">
                    <strong>手姿:</strong> 伸出整个手掌，并且<strong>五指完全张开</strong>。<br />
                    <strong>效果:</strong> 粒子从核心向四周爆开！散开的范围跟随您手指张开的幅度实时反馈。
                  </p>
                </div>

                <div className="p-3 bg-slate-900/30 rounded-xl border border-slate-800/40">
                  <div className="font-bold text-pink-300 flex items-center gap-1.5 mb-1 text-xs">
                    <span className="text-[10px] bg-pink-950 text-pink-400 px-1.5 py-0.5 rounded border border-pink-900/40">姿态 3</span>
                    浪漫3D爱心 (Glowing Heart)
                  </div>
                  <p className="leading-relaxed text-[11px]">
                    <strong>手姿:</strong> 将<strong>拇指和食指捏合</strong>在一起，或五指攥成拳头。<br />
                    <strong>效果:</strong> 粒子带有瞬间的星云吸附感，汇集成饱满、清透的 3D 发光立体爱心。
                  </p>
                </div>

                <div className="p-3 bg-slate-900/30 rounded-xl border border-slate-800/40">
                  <div className="font-bold text-pink-300 flex items-center gap-1.5 mb-1 text-xs">
                    <span className="text-[10px] bg-pink-950 text-pink-400 px-1.5 py-0.5 rounded border border-pink-900/40">姿态 4</span>
                    手掌旋转 (Synchronized Roll)
                  </div>
                  <p className="leading-relaxed text-[11px]">
                    <strong>手姿:</strong> 倾斜或旋转手掌（顺时针/逆时针）。<br />
                    <strong>效果:</strong> 发光爱心或能量星球会以您的手腕为轴心进行<strong>完全同步的物理旋转</strong>！
                  </p>
                </div>

                <div className="p-3 bg-slate-900/30 rounded-xl border border-slate-800/40">
                  <div className="font-bold text-pink-300 flex items-center gap-1.5 mb-1 text-xs">
                    <span className="text-[10px] bg-pink-950 text-pink-400 px-1.5 py-0.5 rounded border border-pink-900/40">数字 1/2/3</span>
                    数字发光线 (Number Morphing)
                  </div>
                  <p className="leading-relaxed text-[11px]">
                    <strong>比1:</strong> 仅伸出食指。粒子会瞬间聚合成一根挺拔的3D发光线或数字“1”。<br />
                    <strong>比2:</strong> 伸出食指和中指。粒子重构成优雅弧度的3D数字“2”。<br />
                    <strong>比3:</strong> 伸出食指、中指和无名指。重组为双圆弧环绕的3D数字“3”。
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer info banner */}
        <div className="p-3 bg-slate-950 border-t border-slate-900 text-[10px] text-slate-500 font-mono flex items-center justify-between">
          <span>Camera Access: {isCameraActive ? 'Enabled ●' : 'Disabled ○'}</span>
          <span>FPS: ~60 (WebGL)</span>
        </div>
      </div>
    </div>
  );
}
