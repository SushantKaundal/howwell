import { BRAND } from '../config/brand.js';
import { feedbackFor } from './feedback.js';

const W = 1080;
const H = 1350;

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draw a shareable score card (PNG) entirely on the client. No external images or fonts. */
export async function renderScoreCard({ score, total, percentage, creatorName, nickname, host }) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const font = (weight, size) => `${weight} ${size}px system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif`;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#6d28d9');
  bg.addColorStop(1, '#e11d48');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.arc(W - 80, 140, 260, 0, Math.PI * 2);
  ctx.arc(60, H - 120, 220, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff8f1';
  ctx.beginPath();
  ctx.roundRect(90, 230, W - 180, 860, 56);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = font(800, 64);
  ctx.fillText(BRAND.name, W / 2, 150);

  ctx.fillStyle = '#4b4462';
  ctx.font = font(600, 44);
  const heading = wrapText(ctx, `${nickname} took ${creatorName}'s quiz`, W - 300);
  heading.slice(0, 2).forEach((l, i) => ctx.fillText(l, W / 2, 340 + i * 56));

  ctx.fillStyle = '#6d28d9';
  ctx.font = font(900, 260);
  ctx.fillText(`${score}/${total}`, W / 2, 680);

  ctx.fillStyle = '#e11d48';
  ctx.font = font(700, 56);
  ctx.fillText(`${percentage}%`, W / 2, 770);

  const fb = feedbackFor(score, total);
  ctx.fillStyle = '#1d1730';
  ctx.font = font(800, 68);
  ctx.fillText(fb.title, W / 2, 900);

  ctx.fillStyle = '#4b4462';
  ctx.font = font(500, 40);
  ctx.fillText('How well do YOU know them?', W / 2, 1000);

  ctx.fillStyle = '#ffffff';
  ctx.font = font(700, 46);
  ctx.fillText('Make your own quiz', W / 2, 1200);
  ctx.font = font(500, 38);
  ctx.fillText(host, W / 2, 1260);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
