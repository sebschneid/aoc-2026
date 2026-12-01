/** Draws a w×h cell grid onto a canvas, sized to the canvas' CSS width (crisp on HiDPI). */
export class GridCanvas {
  private ctx: CanvasRenderingContext2D;
  cell = 1;

  constructor(
    private canvas: HTMLCanvasElement,
    public w: number,
    public h: number,
  ) {
    this.ctx = canvas.getContext("2d")!;
    this.resize();
  }

  resize(): void {
    const cssWidth = this.canvas.parentElement!.clientWidth;
    this.cell = Math.max(1, Math.min(28, cssWidth / this.w));
    const dpr = window.devicePixelRatio || 1;
    this.canvas.style.width = `${this.cell * this.w}px`;
    this.canvas.style.height = `${this.cell * this.h}px`;
    this.canvas.width = Math.round(this.cell * this.w * dpr);
    this.canvas.height = Math.round(this.cell * this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  fill(index: number, color: string, inset = 0): void {
    const x = (index % this.w) * this.cell;
    const y = Math.floor(index / this.w) * this.cell;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x + inset, y + inset, this.cell - 2 * inset, this.cell - 2 * inset);
  }

  clear(color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.w * this.cell, this.h * this.cell);
  }

  text(index: number, label: string, color: string): void {
    if (this.cell < 10) return;
    this.ctx.fillStyle = color;
    this.ctx.font = `bold ${Math.round(this.cell * 0.7)}px ui-monospace, monospace`;
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";
    this.ctx.fillText(label, ((index % this.w) + 0.5) * this.cell, (Math.floor(index / this.w) + 0.5) * this.cell);
  }

  /** Cell index under a mouse event, or -1. */
  cellAt(ev: MouseEvent): number {
    const r = this.canvas.getBoundingClientRect();
    const x = Math.floor((ev.clientX - r.left) / this.cell);
    const y = Math.floor((ev.clientY - r.top) / this.cell);
    return x >= 0 && x < this.w && y >= 0 && y < this.h ? y * this.w + x : -1;
  }
}

/** Reads a CSS custom property from :root (so the viz follows light/dark theme). */
export const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
