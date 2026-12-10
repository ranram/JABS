import type { EntranceCue } from './overlayEntrance';

type Impact = { targets: readonly string[]; strength: number; flash: number };

export function overlayImpactCues(
  entrances: readonly EntranceCue[],
  stageTarget: string,
  flashTarget: string,
  impacts: readonly Impact[]
): EntranceCue[] {
  const timed = impacts.flatMap((impact) => {
    const entrance = entrances.find(({ target }) => impact.targets.includes(target));
    if (!entrance) return [];
    const duration = entrance.duration ?? 480;
    return [{ ...impact, at: (entrance.delay ?? 0) + Math.min(entrance.movementDuration ?? duration, duration) }];
  }).sort((a, b) => a.at - b.at);
  if (!timed.length) return [];
  const duration = timed[timed.length - 1].at + 280;
  const rest = 'translate3d(0px, 0px, 0)';

  function activeImpacts(root: HTMLElement | SVGSVGElement) {
    const active = timed.filter(({ targets }) =>
      targets.some((target) => root.querySelector(`[data-entrance="${target}"]`))
    );
    return active.map((impact, index) => ({
      ...impact,
      // Complete each recoil before another subject lands.
      speed: Math.min(1, ((active[index + 1]?.at ?? duration) - impact.at) / 210)
    }));
  }

  return [
    {
      target: stageTarget,
      from: {},
      duration,
      keyframes: (root) => [
        { offset: 0, transform: rest },
        ...activeImpacts(root).flatMap(({ strength, at, speed }): Keyframe[] => [
          { offset: at / duration, transform: rest },
          { offset: (at + 35 * speed) / duration, transform: `translate3d(${-strength}px, 1px, 0)` },
          { offset: (at + 80 * speed) / duration, transform: `translate3d(${strength * 0.65}px, -1px, 0)` },
          { offset: (at + 130 * speed) / duration, transform: `translate3d(${-strength * 0.35}px, 0.5px, 0)` },
          { offset: (at + 210 * speed) / duration, transform: rest }
        ]),
        { offset: 1, transform: rest }
      ]
    },
    {
      target: flashTarget,
      from: {},
      duration,
      keyframes: (root) => [
        { offset: 0, opacity: 0 },
        ...activeImpacts(root).flatMap(({ flash, at, speed }): Keyframe[] =>
          flash
            ? [
                { offset: at / duration, opacity: 0 },
                { offset: (at + 12 * speed) / duration, opacity: flash },
                { offset: (at + 180 * speed) / duration, opacity: 0 }
              ]
            : []
        ),
        { offset: 1, opacity: 0 }
      ]
    }
  ];
}
