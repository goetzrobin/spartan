export type BrnOverlayIgnoreUntil = 'click' | 'press-end';

export interface BrnOverlayIgnore<Overlay> {
	readonly overlay: Overlay;
	readonly until: BrnOverlayIgnoreUntil;
}

export interface BrnOverlayRelease<Overlay> {
	readonly within: readonly Overlay[];
	readonly prevented: boolean;
}

export interface BrnOverlayIgnoresConsumed<Overlay> {
	readonly ignores: readonly BrnOverlayIgnore<Overlay>[];
	readonly closes: readonly Overlay[];
}

export function brnOverlayReleaseIgnores<Overlay>(
	ignores: readonly BrnOverlayIgnore<Overlay>[],
	inside: readonly Overlay[],
	release: BrnOverlayRelease<Overlay>,
): readonly BrnOverlayIgnore<Overlay>[] {
	const until = release.prevented ? 'press-end' : 'click';
	const added = inside
		.filter((overlay) => !release.within.includes(overlay))
		.map((overlay) => ({ overlay, until }) as const);
	const kept = ignores.filter((ignore) => !added.some((next) => next.overlay === ignore.overlay));
	return [...kept, ...added];
}

export function brnOverlayIgnoresConsumed<Overlay>(
	ignores: readonly BrnOverlayIgnore<Overlay>[],
	reached: readonly Overlay[],
): BrnOverlayIgnoresConsumed<Overlay> {
	const ignored = (overlay: Overlay) => ignores.some((ignore) => ignore.overlay === overlay);
	return {
		ignores: ignores.filter((ignore) => !reached.includes(ignore.overlay)),
		closes: reached.filter((overlay) => !ignored(overlay)),
	};
}
