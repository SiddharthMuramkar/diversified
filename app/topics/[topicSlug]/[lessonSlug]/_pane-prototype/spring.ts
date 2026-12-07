// Throwaway prototype (#42). A damped spring sampled into a CSS linear() easing,
// so the maintainer can tune one "bounce" number and read the curve off the screen.
// bounce 0 = critically damped (no overshoot); 0.3 = a lively overshoot.

const SAMPLES = 32;
const SETTLE = Math.log(1000); // the envelope has decayed to 0.1% at t = 1

export function springValue(bounce: number, t: number): number {
  const zeta = Math.min(1, Math.max(0.2, 1 - bounce));
  const omega = SETTLE / zeta;
  if (zeta >= 1) return 1 - Math.exp(-omega * t) * (1 + omega * t);
  const damped = omega * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * omega * t) * (Math.cos(damped * t) + ((zeta * omega) / damped) * Math.sin(damped * t));
}

/** CSS easing for a spring with the given bounce, evenly sampled over the duration. */
export function springLinear(bounce: number): string {
  const stops: string[] = [];
  for (let index = 0; index <= SAMPLES; index += 1) {
    const value = index === SAMPLES ? 1 : springValue(bounce, index / SAMPLES);
    stops.push(String(Math.round(value * 1000) / 1000));
  }
  return `linear(${stops.join(", ")})`;
}

export const springPresets = [
  { label: "Smooth", bounce: 0 },
  { label: "Gentle", bounce: 0.15 },
  { label: "Lively", bounce: 0.3 },
] as const;
