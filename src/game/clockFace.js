import { CanvasTexture, SRGBColorSpace } from 'three';

export function createClockFace() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  let previous = -1;

  function update(minutes) {
    if (minutes === previous) return;
    previous = minutes;
    ctx.fillStyle = '#FDFBF4';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#2B3C5A'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(64, 64, 60, 0, 7); ctx.stroke(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(64, 64, 53, 0, 7); ctx.stroke();
    function hand(angle, length, width, start = 0) {
      const x = Math.sin(angle), y = -Math.cos(angle);
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(64 + x * start, 64 + y * start);
      ctx.lineTo(64 + x * length, 64 + y * length);
      ctx.stroke();
    }
    ctx.strokeStyle = '#1B1F2A';
    ctx.lineCap = 'round';
    const ROM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; ctx.fillStyle = '#1B1F2A'; ctx.font = '700 15px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.fillText(ROM[i], 64 + Math.sin(a) * 42, 64 - Math.cos(a) * 42); }
    hand(minutes * Math.PI / 360, 34, 8);
    hand(minutes * Math.PI / 30, 47, 5);
    texture.needsUpdate = true;
  }
  return { texture, update };
}
