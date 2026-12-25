import React, { useEffect, useRef, useState } from 'react';

const SIZE = 96;

// Dessine la tête (visage + deuxième couche) à partir de l'image complète d'un skin, HD compris.
function drawHead(canvas, img) {
  const unit = img.naturalWidth / 64; // 1 pour un skin classique, 16 pour un skin HD 1024x1024
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, SIZE, SIZE);
  ctx.imageSmoothingEnabled = unit * 8 > SIZE; // pixels nets, sauf si on réduit un skin HD
  ctx.imageSmoothingQuality = 'high';

  const part = (x, y) => ctx.drawImage(img, x * unit, y * unit, 8 * unit, 8 * unit, 0, 0, SIZE, SIZE);
  part(8, 8);

  // Anciens skins 64x32 : une deuxième couche entièrement opaque n'est pas un chapeau, le jeu l'ignore
  if (img.naturalHeight * 2 === img.naturalWidth) {
    const probe = document.createElement('canvas');
    probe.width = probe.height = 8;
    const p = probe.getContext('2d');
    p.imageSmoothingEnabled = false;
    p.drawImage(img, 40 * unit, 8 * unit, 8 * unit, 8 * unit, 0, 0, 8, 8);
    const { data } = p.getImageData(0, 0, 8, 8);
    let opaque = true;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 255) opaque = false;
    if (opaque) return;
  }
  part(40, 8);
}

// skin : image Quick Skin (data URL) ou null, auquel cas on affiche le skin officiel du compte.
export default function SkinHead({ skin, username }) {
  const canvasRef = useRef(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    setDrawn(false);
    if (!skin) return undefined;
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled || !canvasRef.current) return;
      const { naturalWidth: w, naturalHeight: h } = img;
      if (w < 64 || (h !== w && h * 2 !== w)) return; // pas un format de skin
      drawHead(canvasRef.current, img);
      setDrawn(true);
    };
    img.src = skin;
    return () => { cancelled = true; };
  }, [skin]);

  return (
    <>
      <canvas ref={canvasRef} width={SIZE} height={SIZE} className={`w-full h-full ${drawn ? 'block' : 'hidden'}`} />
      {!drawn && (
        <img
          src={`https://mc-heads.net/avatar/${username}/100`}
          alt={username}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = 'https://mc-heads.net/avatar/MHF_Steve/100';
          }}
        />
      )}
    </>
  );
}
