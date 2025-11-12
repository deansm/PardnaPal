export function JamaicanPattern() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-5">
      <svg
        className="absolute top-0 left-0 w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="jamaican-stripes"
            x="0"
            y="0"
            width="120"
            height="120"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-45)"
          >
            <rect x="0" y="0" width="40" height="120" fill="hsl(180, 100%, 50%)" />
            <rect x="40" y="0" width="40" height="120" fill="hsl(211, 54%, 20%)" />
            <rect x="80" y="0" width="40" height="120" fill="hsl(322, 100%, 50%)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#jamaican-stripes)" />
      </svg>
    </div>
  );
}

export function JamaicanWave() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-10">
      <svg
        className="absolute bottom-0 left-0 w-full"
        viewBox="0 0 1440 320"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          fill="hsl(180, 100%, 50%)"
          fillOpacity="0.3"
          d="M0,96L48,112C96,128,192,160,288,160C384,160,480,128,576,122.7C672,117,768,139,864,138.7C960,139,1056,117,1152,101.3C1248,85,1344,75,1392,69.3L1440,64L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
        />
      </svg>
    </div>
  );
}

export function JamaicanCircle({ className = "" }: { className?: string }) {
  return (
    <div className={`absolute pointer-events-none ${className}`}>
      <div className="relative w-32 h-32">
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/20 to-destructive/20 blur-2xl" />
        <svg className="w-full h-full" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="hsl(180, 100%, 50%)"
            strokeWidth="0.5"
            opacity="0.3"
          />
          <circle
            cx="50"
            cy="50"
            r="30"
            fill="none"
            stroke="hsl(322, 100%, 50%)"
            strokeWidth="0.5"
            opacity="0.3"
          />
          <circle
            cx="50"
            cy="50"
            r="20"
            fill="none"
            stroke="hsl(211, 54%, 20%)"
            strokeWidth="0.5"
            opacity="0.3"
          />
        </svg>
      </div>
    </div>
  );
}
