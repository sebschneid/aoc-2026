/** Frame-based playback (play/pause/step/seek/speed) driven by requestAnimationFrame. */
export class Player {
  frame = 0;
  playing = false;
  /** Frames per second. */
  speed = 60;
  private last = 0;
  private carry = 0;

  constructor(
    public total: number,
    private render: (frame: number) => void,
    private onChange: () => void = () => {},
  ) {}

  seek(frame: number): void {
    this.frame = Math.max(0, Math.min(this.total, Math.round(frame)));
    if (this.frame === this.total) this.playing = false;
    this.render(this.frame);
    this.onChange();
  }

  step(delta: number): void {
    this.pause();
    this.seek(this.frame + delta);
  }

  play(): void {
    if (this.playing) return;
    if (this.frame >= this.total) this.frame = 0;
    this.playing = true;
    this.last = performance.now();
    this.carry = 0;
    requestAnimationFrame(this.tick);
    this.onChange();
  }

  pause(): void {
    this.playing = false;
    this.onChange();
  }

  toggle(): void {
    this.playing ? this.pause() : this.play();
  }

  /** Replace the animation (e.g. new input) and jump to `frame`. */
  reset(total: number, frame = 0): void {
    this.total = total;
    this.pause();
    this.seek(frame);
  }

  private tick = (now: number): void => {
    if (!this.playing) return;
    this.carry += ((now - this.last) / 1000) * this.speed;
    this.last = now;
    const advance = Math.floor(this.carry);
    if (advance > 0) {
      this.carry -= advance;
      this.seek(this.frame + advance);
    }
    if (this.playing) requestAnimationFrame(this.tick);
  };
}

/** Wires a standard controls bar (see components/PlayerControls.astro) to a player. */
export function bindControls(root: HTMLElement, player: Player): () => void {
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const playBtn = q<HTMLButtonElement>("[data-play]");
  const scrub = q<HTMLInputElement>("[data-scrub]");
  const speed = q<HTMLInputElement>("[data-speed]");
  const speedLabel = q<HTMLElement>("[data-speed-label]");

  playBtn.onclick = () => player.toggle();
  q<HTMLButtonElement>("[data-back]").onclick = () => player.step(-1);
  q<HTMLButtonElement>("[data-fwd]").onclick = () => player.step(1);
  q<HTMLButtonElement>("[data-start]").onclick = () => player.step(-player.total);
  q<HTMLButtonElement>("[data-end]").onclick = () => player.step(player.total);
  scrub.oninput = () => {
    player.pause();
    player.seek(Number(scrub.value));
  };
  // Logarithmic speed slider: 1 … 3000 frames/s.
  const applySpeed = () => {
    player.speed = Math.round(10 ** Number(speed.value));
    speedLabel.textContent = `${player.speed}/s`;
  };
  speed.oninput = applySpeed;
  applySpeed();

  return () => {
    playBtn.textContent = player.playing ? "❚❚" : "▶";
    scrub.max = String(player.total);
    scrub.value = String(player.frame);
  };
}
