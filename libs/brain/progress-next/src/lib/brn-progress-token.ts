import { inject, InjectionToken, type Signal } from '@angular/core';
import type { BrnProgressLabelEvent } from './model/brn-progress-label-model';
import type { BrnProgressAttributes, BrnProgressLegacyState, BrnProgressStatus } from './model/brn-progress-model';
import type { BrnIndicatorStyle } from './model/brn-progress-range';

export interface BrnProgressRef {
	readonly progressId: Signal<string>;
	readonly status: Signal<BrnProgressStatus>;
	readonly attributes: Signal<BrnProgressAttributes>;
	readonly state: Signal<BrnProgressLegacyState>;
	readonly percentage: Signal<number | null>;
	readonly indicatorStyle: Signal<BrnIndicatorStyle>;
	readonly valueNow: Signal<number | null>;
	readonly max: Signal<number>;
	readonly formattedValue: Signal<string>;
	send(event: BrnProgressLabelEvent): void;
}

export const BRN_PROGRESS = new InjectionToken<BrnProgressRef>('BrnProgress');

export const BRN_PROGRESS_MISSING =
	'BrnProgress is missing. Progress parts must be placed within brn-progress. Fix: wrap the part in `<brn-progress>`.';

export function injectBrnProgress(): BrnProgressRef {
	const progress = inject(BRN_PROGRESS, { optional: true });
	if (progress === null) throw new Error(BRN_PROGRESS_MISSING);
	return progress;
}
