import { useState } from 'react';
import { Dumbbell } from 'lucide-react';

interface ResilientImageProps {
  src?: string;
  alt: string;
  titleFallback: string;
  className?: string;
}

export function ResilientImage({ src, alt, titleFallback, className = '' }: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center mb-3">
          <Dumbbell className="w-6 h-6 text-orange-400" />
        </div>
        <p className="font-display font-semibold text-sm tracking-tight text-slate-100">
          {titleFallback}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
