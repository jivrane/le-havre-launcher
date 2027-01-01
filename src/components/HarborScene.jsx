import React from 'react';

// Le port au crépuscule. Purement décoratif ; `paused` fige le phare pendant que le jeu tourne.
export default function HarborScene({ paused }) {
  return (
    <div className="scene" aria-hidden="true">
      <div className="scene-frame">
        <svg viewBox="0 0 1100 564">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#12363b" />
              <stop offset=".45" stopColor="#2f6a69" />
              <stop offset=".8" stopColor="#a9a67c" />
              <stop offset="1" stopColor="#f1bd72" />
            </linearGradient>
            <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#a79a70" />
              <stop offset=".25" stopColor="#3f7370" />
              <stop offset="1" stopColor="#12363b" />
            </linearGradient>
            <radialGradient id="glow">
              <stop offset="0" stopColor="#ffe3a6" stopOpacity=".85" />
              <stop offset="1" stopColor="#ffcf82" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="hull" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#a4502e" />
              <stop offset="1" stopColor="#5f2c21" />
            </linearGradient>
            <clipPath id="tower"><path d="M574 186h42l14 276h-70z" /></clipPath>
          </defs>

          <rect width="1100" height="372" fill="url(#sky)" />
          <circle cx="630" cy="350" r="190" fill="url(#glow)" />
          <circle cx="630" cy="346" r="34" fill="#ffe9ba" />

          {/* Nuages bas */}
          <path d="M0 236c70-22 120 6 190-8s110-18 170-4 90 4 130 12c-90 14-150 4-220 14S90 262 0 262z" fill="#d9b67d" opacity=".32" />
          <path d="M330 292c80-16 130 4 200-6s160-14 260 2 200-6 310 2v20c-120 8-200-6-310 2s-190-2-270-4-130-4-190-16z" fill="#f4cd8d" opacity=".35" />
          <path d="M560 132c90-20 150 8 240-6s200-8 300 4v34c-120 8-170-10-280-2s-180-4-260-30z" fill="#0f3035" opacity=".35" />

          <rect y="370" width="1100" height="194" fill="url(#sea)" />
          <g fill="#ffe0a0" transform="translate(230 0)">
            <path d="M352 376h96v3h-96zM366 388h74v3h-74z" opacity=".85" />
            <path d="M340 401h104v3H340zM378 416h62v3h-62z" opacity=".55" />
            <path d="M350 434h84v3h-84zM384 454h50v3h-50z" opacity=".3" />
          </g>
          {/* Cargo échoué, couché sur le flanc */}
          <g transform="translate(230 0) rotate(-6 330 410)">
            <path d="M206 330h34v34h-34zM244 340h34v24h-34z" fill="#2c6563" />
            <path d="M282 332h34v32h-34zM320 342h34v22h-34z" fill="#c07a35" />
            <path d="M206 330h6v34h-6zM282 332h6v32h-6z" fill="#fff" opacity=".18" />
            <path d="M376 300h54v64h-54zM368 294h68v9h-68zM392 272h18v22h-18z" fill="#cfc6a6" />
            <path d="M412 303h18v61h-18zM402 272h8v22h-8z" fill="#8d8a72" />
            <path d="M382 310h26v8h-26zM382 326h26v6h-26z" fill="#27494a" />
            <path d="M176 352c60 14 180 14 274 6l-16 62c-60 8-150 8-218 2-20-20-32-44-40-70z" fill="url(#hull)" />
            <path d="M176 352c60 14 180 14 274 6l-2 8c-94 8-210 8-270-6z" fill="#e0a262" />
            <path d="M300 378l20-2 8 14-10 16-22-6z" fill="#2a1b19" />
          </g>
          <path transform="translate(230 0)" d="M170 436c60-12 90 4 140-4s90-6 140 2l10 14H160z" fill="#2c5f5f" />

          {/* Phare et sa jetée */}
          <g transform="translate(230 0)">
          <path d="M486 480c20-22 40-14 56-26 20-12 74-10 92 0 20 8 30 4 54 22l412 10v78H470z" fill="#173c40" />
          <path d="M486 480c20-22 40-14 56-26 20-12 74-10 92 0-40-2-70 2-88 12s-36 8-60 14z" fill="#6f7d66" />
          <g clipPath="url(#tower)">
            <path d="M550 180h90v290h-90z" fill="#e9dfc2" />
            <path d="M550 232h90v50h-90zM550 334h90v54h-90z" fill="#b8472a" />
            <path d="M598 180h50v290h-34z" fill="#12363b" opacity=".42" />
            <path d="M574 186h6l-14 276h-6z" fill="#fff3cf" opacity=".7" />
          </g>
          <path d="M586 300h12v20h-12zM587 204h10v16h-10z" fill="#173c40" />
          <path d="M583 462v-28a11 11 0 0 1 22 0v28z" fill="#173c40" />
          <path d="M564 178h62v9h-62z" fill="#27494a" />
          <path d="M566 166h3v12h-3zM578 166h2v12h-2zM610 166h2v12h-2zM621 166h3v12h-3zM566 165h58v2h-58z" fill="#27494a" />
          <path d="M580 146h30v32h-30z" fill="#ffd980" />
          <path d="M580 146h3v32h-3zM593 146h3v32h-3zM607 146h3v32h-3z" fill="#27494a" />
          <path d="M574 146c4-16 12-22 21-22s17 6 21 22z" fill="#b8472a" />
          <path d="M595 124c9 0 17 6 21 22h-16c0-12-2-18-5-22z" fill="#6d2c20" />
          <path d="M593 108h4v17h-4z" fill="#27494a" />
          </g>

        </svg>

        <svg className={`beam ${paused ? 'beam-paused' : ''}`} viewBox="0 0 1100 564">
          <defs>
            <linearGradient id="ray" x1="825" x2="0" y1="0" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#ffe9b0" stopOpacity=".55" />
              <stop offset="1" stopColor="#ffe9b0" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M825 156 0 76v180L825 168z" fill="url(#ray)" />
        </svg>
      </div>
    </div>
  );
}
