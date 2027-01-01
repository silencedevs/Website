// The same springs as in SilenceUI: `response` is the time of one swing in seconds, a `damping` of 1 never overshoots.
const active = new Set<Spring>();
const STEP = 1 / 240;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let last = 0;

function tick(now: number) {
  const passed = Math.min((now - last) / 1000, 1 / 20);
  last = now;
  active.forEach((spring) => spring.step(passed));
  if (active.size) requestAnimationFrame(tick);
}

export class Spring {
  target: number;
  velocity = 0;
  private done?: () => void;

  constructor(public value: number, private response: number, private damping: number, private update: () => void, private epsilon = 0.001) {
    this.target = value;
  }

  get moving() {
    return active.has(this);
  }

  to(target: number, response = this.response, damping = this.damping, done?: () => void) {
    Object.assign(this, { target, response, damping, done });
    if (reduced.matches) {
      this.snap(target);
      return done?.();
    }
    if (!active.size) {
      last = performance.now();
      requestAnimationFrame(tick);
    }
    active.add(this);
  }

  snap(value: number) {
    this.value = this.target = value;
    this.velocity = 0;
    active.delete(this);
    this.update();
  }

  step(passed: number) {
    const speed = (2 * Math.PI) / this.response;
    for (let left = passed; left > 0; left -= STEP) {
      const time = Math.min(left, STEP);
      this.velocity += ((this.target - this.value) * speed * speed - 2 * this.damping * speed * this.velocity) * time;
      this.value += this.velocity * time;
    }
    if (Math.abs(this.target - this.value) > this.epsilon || Math.abs(this.velocity) > this.epsilon * 10) return this.update();
    const { done } = this;
    this.snap(this.target);
    done?.();
  }
}

/** Calls `move` with the distance until the finger or the mouse button is lifted. */
export function follow(event: PointerEvent, move: (x: number, y: number, event: PointerEvent) => void, end: () => void) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const finish = ({ pointerId }: PointerEvent) => {
    if (pointerId !== event.pointerId) return;
    controller.abort();
    end();
  };
  addEventListener('pointermove', (moved) => {
    if (moved.pointerId === event.pointerId) move(moved.clientX - event.clientX, moved.clientY - event.clientY, moved);
  }, options);
  addEventListener('pointerup', finish, options);
  addEventListener('pointercancel', finish, options);
}
