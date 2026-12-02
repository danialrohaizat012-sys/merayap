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
    ctx.fillStyle = '#FFF7E5';
    ctx.fillRect(0, 0, 128, 128);
    function hand(angle, length, width, start = 0) {
      const x = Math.sin(angle), y = -Math.cos(angle);
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(64 + x * start, 64 + y * start);
      ctx.lineTo(64 + x * length, 64 + y * length);
      ctx.stroke();
    }
    ctx.strokeStyle = '#292437';
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) hand(i * Math.PI / 6, 55, 4, 48);
    hand(minutes * Math.PI / 360, 34, 8);
    hand(minutes * Math.PI / 30, 47, 5);
    texture.needsUpdate = true;
  }
  return { texture, update };
}
