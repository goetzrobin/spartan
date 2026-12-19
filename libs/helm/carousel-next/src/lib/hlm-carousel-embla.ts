import type { BrnOrientation, BrnTextDirection } from '@spartan-ng/brain/core';
import type { EmblaCarouselType, EmblaOptionsType, EmblaPluginType } from 'embla-carousel';

export type HlmCarouselApi = EmblaCarouselType;
export type HlmCarouselOptions = EmblaOptionsType;
export type HlmCarouselPlugin = EmblaPluginType;

/** What Embla reports about the carousel, read after every `select` and `reInit`. */
export interface HlmCarouselSnapshot {
	readonly canScrollPrev: boolean;
	readonly canScrollNext: boolean;
	readonly selectedSnap: number;
	readonly snapCount: number;
}

export const HLM_CAROUSEL_NOT_STARTED: HlmCarouselSnapshot = {
	canScrollPrev: false,
	canScrollNext: false,
	selectedSnap: 0,
	snapCount: 0,
};

export function hlmCarouselSnapshotOf(api: HlmCarouselApi): HlmCarouselSnapshot {
	return {
		canScrollPrev: api.canScrollPrev(),
		canScrollNext: api.canScrollNext(),
		selectedSnap: api.selectedScrollSnap(),
		snapCount: api.scrollSnapList().length,
	};
}

export function hlmCarouselSnapshotEqual(a: HlmCarouselSnapshot, b: HlmCarouselSnapshot): boolean {
	return (
		a.canScrollPrev === b.canScrollPrev &&
		a.canScrollNext === b.canScrollNext &&
		a.selectedSnap === b.selectedSnap &&
		a.snapCount === b.snapCount
	);
}

/**
 * The options Embla starts with: the layout direction unless `opts` names one, then `opts`, then the
 * axis of the orientation, which wins over `opts.axis` as in shadcn.
 */
export function hlmCarouselEmblaOptions(
	opts: HlmCarouselOptions | undefined,
	orientation: BrnOrientation,
	direction: BrnTextDirection,
): HlmCarouselOptions {
	return { direction, ...opts, axis: orientation === 'horizontal' ? 'x' : 'y' };
}
