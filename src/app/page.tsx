'use client';

import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { StatusPanel } from '@/components';
import { UIStatus } from '@/types/hologram';

// Dynamic import to avoid SSR issues with Three.js
const PointCloudViewer = dynamic(
  () => import('@/components/PointCloudViewer'),
  { ssr: false }
);

export default function Home() {
  const [status, setStatus] = useState<UIStatus>('STABLE');
  const [speed, setSpeed] = useState(0.5);

  const handleStatusChange = useCallback((newStatus: UIStatus) => {
    setStatus(newStatus);
  }, []);

  const handleSpeedChange = useCallback((newSpeed: number) => {
    setSpeed(newSpeed);
  }, []);

  return (
    <main className="relative w-screen h-screen">
      <StatusPanel status={status} speed={speed} />
      <PointCloudViewer
        onStatusChange={handleStatusChange}
        onSpeedChange={handleSpeedChange}
      />
    </main>
  );
}
