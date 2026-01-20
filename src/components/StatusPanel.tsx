'use client';

import { UIStatus } from '@/types/hologram';

interface StatusPanelProps {
  status: UIStatus;
  speed: number;
}

const statusConfig: Record<
  UIStatus,
  { dotClass: string; text: string; textColor: string }
> = {
  SWITCHING: {
    dotClass: 'bg-holo-orange',
    text: 'DATA UPLOADING...',
    textColor: 'text-holo-orange',
  },
  RECONSTRUCTING: {
    dotClass: 'bg-holo-blue shadow-[0_0_5px_#00aaff]',
    text: 'POINT CLOUD SYNC',
    textColor: 'text-holo-blue',
  },
  SOLIDIFYING: {
    dotClass: 'bg-holo-purple shadow-[0_0_5px_#aa00ff]',
    text: 'VOLUMETRIC FILL',
    textColor: 'text-holo-purple',
  },
  STABLE: {
    dotClass: 'bg-holo-cyan shadow-[0_0_5px_#00ffcc]',
    text: 'PROJECTION STABLE',
    textColor: 'text-holo-cyan',
  },
};

export default function StatusPanel({ status, speed }: StatusPanelProps) {
  const config = statusConfig[status];

  return (
    <div className="absolute top-5 left-5 text-white bg-black/60 backdrop-blur-md p-5 rounded border-l-2 border-holo-cyan pointer-events-none select-none z-10">
      <h1 className="text-sm font-semibold mb-2.5 text-holo-cyan uppercase tracking-[2px] m-0">
        Hologram System
      </h1>

      <div className="flex items-center gap-2.5 mb-1 text-xs text-gray-400">
        <div
          className={`w-1.5 h-1.5 rounded-full ${config.dotClass}`}
        />
        <span className={config.textColor}>{config.text}</span>
      </div>

      <div className="flex items-center gap-2.5 text-xs text-gray-400">
        <span className="text-gray-500">SPEED:</span>
        <span className="font-mono">{speed.toFixed(1)}x</span>
      </div>
    </div>
  );
}
