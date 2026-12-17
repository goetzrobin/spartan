import { inject, InjectionToken, type Signal } from '@angular/core';
import type { BrnProgressLabelEvent } from './model/brn-progress-label-model';
import type { BrnIndicatorStyle } from './model/brn-progress-range';

export interface BrnMeterRef {
	readonly meterId: Signal<string>;
	readonly percentage: Signal<number>;
	readonly indicatorStyle: Signal<BrnIndicatorStyle>;
	readonly valueNow: Signal<number>;
	readonly formattedValue: Signal<string>;
	send(event: BrnProgressLabelEvent): void;
}

export const BRN_METER = new InjectionToken<BrnMeterRef>('BrnMeter');

export const BRN_METER_MISSING =
	'BrnMeter is missing. Meter parts must be placed within brn-meter. Fix: wrap the part in `<brn-meter>`.';

export function injectBrnMeter(): BrnMeterRef {
	const meter = inject(BRN_METER, { optional: true });
	if (meter === null) throw new Error(BRN_METER_MISSING);
	return meter;
}
