import React from 'react';
import { Button } from '../components/UI';
import { useRouter } from 'next/router';
import { WifiOff } from 'lucide-react';

export default function Offline() {
  const router = useRouter();

  return (
    <div className="app-shell flex items-center justify-center p-4">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-lg bg-highlight/15 text-highlight">
          <WifiOff size={32} />
        </div>
        <h1 className="mb-2 text-3xl font-bold text-textwhite">You're Offline</h1>
        <p className="mb-8 text-muted">
          Some features may not work without an internet connection. We'll sync when you're back online.
        </p>
        <Button onClick={() => router.push('/')} className="w-full">
          Go Home
        </Button>
      </div>
    </div>
  );
}
