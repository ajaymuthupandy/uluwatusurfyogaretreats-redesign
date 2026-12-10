import gsap from "gsap";

/**
 * Genie warp, macOS-minimise style, driven by scroll.
 * p = 1 → full rectangle. p = 0 → squeezed into a thin tail at the bottom edge.
 * In between, the top stays wide while the lower part funnels toward the tail,
 * with smooth, curved sides (sampled polygon, so it stays GPU-cheap).
 */
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function geniePolygon(p: number, tailX = 0.5, tailW = 0.07, steps = 36) {
  const e = clamp(p);
  // the body slides down into the tail as it minimises
  const y0 = Math.pow(1 - e, 1.6) * 0.86;
  // S-curve pivot travels down the shape: above it = wide body, below it = thin tail
  const pivot = mix(-0.35, 1.35, smooth(e));
  const width = 0.42;
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const y = y0 + s * (1 - y0);
    const k = smooth(smooth(clamp((s - pivot) / width + 0.5)));
    const cx = mix(0.5, tailX, k);
    const hw = mix(0.5, tailW / 2, k);
    left.push(`${((cx - hw) * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`);
    right.unshift(`${((cx + hw) * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`);
  }
  return `polygon(${left.join(",")},${right.join(",")})`;
}

type GenieOpts = {
  trigger: Element | string;
  start: string | (() => string);
  end: string | (() => string);
  tailX?: number;
  reverse?: boolean; // true: plays from full → tail as you scroll (minimise)
  min?: number; // lowest p reached when reverse
  inner?: Element | null; // element that gets the vertical stretch
};

export function genie(el: HTMLElement, o: GenieOpts) {
  const tailX = o.tailX ?? 0.5;
  const inner = o.inner ?? el.querySelector("img, video");
  const state = { p: o.reverse ? 1 : 0 };
  const apply = () => {
    const p = state.p;
    el.style.clipPath = p >= 0.999 ? "" : geniePolygon(p, tailX);
    if (inner instanceof HTMLElement) {
      const e = smooth(clamp(p));
      inner.style.transformOrigin = `${tailX * 100}% 100%`;
      inner.style.transform = p >= 0.999 ? "" : `scale(${mix(1.08, 1, e)}, ${mix(1.55, 1, e)})`;
    }
  };
  apply();
  return gsap.to(state, {
    p: o.reverse ? (o.min ?? 0.2) : 1,
    ease: "none",
    onUpdate: apply,
    scrollTrigger: { trigger: o.trigger, start: o.start, end: o.end, scrub: 0.6, invalidateOnRefresh: true },
  });
}
