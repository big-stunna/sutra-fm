export interface MilestoneCardRenderOptions {
  title: string;
  description: string;
  learnerName: string;
  unlocked: boolean;
  includePrivateStats: boolean;
  streakDays: number;
  xp: number;
}

export function buildMilestoneCaption(params: {
  title: string;
  description: string;
  includePrivateStats: boolean;
  streakDays?: number;
  xp?: number;
}): string {
  const base = `Milestone on Sutra.fm: ${params.title} — ${params.description}`;
  if (!params.includePrivateStats) return base;
  const parts: string[] = [];
  if (typeof params.streakDays === 'number') parts.push(`${params.streakDays}-day learning streak`);
  if (typeof params.xp === 'number') parts.push(`${params.xp} XP`);
  return parts.length > 0 ? `${base} (${parts.join(' · ')})` : base;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 3 ? `${last.slice(0, -1)}…` : last;
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderMilestoneCanvas(
  canvas: HTMLCanvasElement,
  options: MilestoneCardRenderOptions,
): void {
  const width = 1200;
  const height = 630;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep editorial navy backdrop
  ctx.fillStyle = '#17345F';
  ctx.fillRect(0, 0, width, height);

  // Subtle radial sky glow
  const glow = ctx.createRadialGradient(width * 0.85, height * 0.15, 20, width * 0.85, height * 0.15, 520);
  glow.addColorStop(0, 'rgba(105, 184, 232, 0.28)');
  glow.addColorStop(1, 'rgba(23, 52, 95, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Paper grid pattern
  ctx.strokeStyle = 'rgba(216, 231, 255, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Outer subtle border
  ctx.strokeStyle = 'rgba(181, 213, 255, 0.22)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 28);
  ctx.stroke();

  const padX = 84;

  // Brand mark (book + wave bars) + Sutra.fm wordmark
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  drawRoundedRect(ctx, padX, 74, 18, 28, 4);
  ctx.stroke();

  ctx.lineCap = 'round';
  const bars: [number, number, number, string][] = [
    [padX + 26, 82, 94, '#8CC7F2'],
    [padX + 34, 76, 100, '#6EA6FF'],
    [padX + 42, 84, 92, '#D8E7FF'],
  ];
  for (const [bx, y1, y2, color] of bars) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(bx, y1);
    ctx.lineTo(bx, y2);
    ctx.stroke();
  }

  ctx.font = '600 30px "Playfair Display", Georgia, serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Sutra', padX + 58, 98);
  const sutraWidth = ctx.measureText('Sutra').width;
  ctx.fillStyle = '#8CC7F2';
  ctx.fillText('.fm', padX + 58 + sutraWidth, 98);

  // Status badge on top right
  const statusLabel = options.unlocked ? 'MILESTONE ACHIEVED' : 'IN PROGRESS';
  ctx.font = '600 16px "JetBrains Mono", ui-monospace, monospace';
  const statusW = ctx.measureText(statusLabel).width + 36;
  const statusX = width - padX - statusW;
  ctx.fillStyle = options.unlocked ? 'rgba(78, 201, 154, 0.18)' : 'rgba(140, 199, 242, 0.16)';
  drawRoundedRect(ctx, statusX, 68, statusW, 40, 20);
  ctx.fill();
  ctx.strokeStyle = options.unlocked ? 'rgba(78, 201, 154, 0.55)' : 'rgba(140, 199, 242, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = options.unlocked ? '#8CE7C2' : '#D8E7FF';
  ctx.fillText(statusLabel, statusX + 18, 94);

  // Decorative acoustic arc emblem
  ctx.strokeStyle = 'rgba(140, 199, 242, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(width - 170, 320, 120, Math.PI * 0.65, Math.PI * 1.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(width - 170, 320, 84, Math.PI * 0.72, Math.PI * 1.38);
  ctx.stroke();

  // Milestone title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 58px "Playfair Display", Georgia, serif';
  const titleLines = wrapText(ctx, options.title, width - padX * 2 - 40, 2);
  let cursorY = 235;
  for (const line of titleLines) {
    ctx.fillText(line, padX, cursorY);
    cursorY += 70;
  }

  // Description
  ctx.fillStyle = '#D8E7FF';
  ctx.font = '400 26px "DM Sans", system-ui, sans-serif';
  const descLines = wrapText(ctx, options.description, width - padX * 2 - 80, 3);
  cursorY += 16;
  for (const line of descLines) {
    ctx.fillText(line, padX, cursorY);
    cursorY += 38;
  }

  // Footer divider
  const footerY = height - 110;
  ctx.strokeStyle = 'rgba(216, 231, 255, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, footerY);
  ctx.lineTo(width - padX, footerY);
  ctx.stroke();

  // Learner name on bottom left
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 24px "DM Sans", system-ui, sans-serif';
  ctx.fillText(options.learnerName || 'Sutra.fm Learner', padX, footerY + 46);

  // Right footer: ONLY include private stats when user explicitly opted in
  ctx.font = '500 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = '#B5D5FF';
  const rightText = options.includePrivateStats
    ? `${options.streakDays}d streak · ${options.xp} XP`
    : 'Sutra.fm · Lifelong learning';
  const rightW = ctx.measureText(rightText).width;
  ctx.fillText(rightText, width - padX - rightW, footerY + 46);
}

export function downloadCanvasAsPng(canvas: HTMLCanvasElement, filename: string): void {
  const trigger = (url: string, revoke: boolean) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (revoke) {
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  if (typeof canvas.toBlob === 'function') {
    canvas.toBlob((blob) => {
      if (blob) {
        trigger(URL.createObjectURL(blob), true);
      } else {
        trigger(canvas.toDataURL('image/png'), false);
      }
    }, 'image/png');
  } else {
    trigger(canvas.toDataURL('image/png'), false);
  }
}
