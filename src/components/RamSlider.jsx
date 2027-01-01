import React from 'react';

const RAM_OPTIONS = [4, 6, 8, 10, 12, 16];

export default function RamSlider({ ram, onChange }) {
  return (
    <div className="ram">
      <div className="ram-label">
        <span>Mémoire (Go)</span>
        {ram < 6 && <span className="warn">6 Go conseillés</span>}
      </div>
      <div className="segment" role="group" aria-label="Mémoire allouée en Go">
        {RAM_OPTIONS.map((value) => (
          <button key={value} onClick={() => onChange(value)} aria-pressed={ram === value}>
            {value}
          </button>
        ))}
      </div>
    </div>
  );
}
