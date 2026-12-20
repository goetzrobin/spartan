import { DestroyRef, type Injector, NgZone } from '@angular/core';
import { type BrnTimeCommand, BrnTimeExecutor } from '@spartan-ng/brain/core';
import type { BrnHoverTimer, BrnPopoverEvent } from './model/brn-popover-model';

type BrnHoverTimeout = Extract<BrnPopoverEvent, { type: 'timer-elapsed' }>;

export type BrnHoverDelay = Extract<BrnTimeCommand<BrnHoverTimeout>, { type: 'after-delay' }>;

export type BrnPopoverTimers = Readonly<Record<BrnHoverTimer, BrnTimeExecutor<BrnHoverDelay>>>;

export function brnPopoverTimers(injector: Injector, elapsed: (event: BrnHoverTimeout) => void): BrnPopoverTimers {
	const destroyRef = injector.get(DestroyRef);
	const zone = injector.get(NgZone);
	const timer = () =>
		new BrnTimeExecutor<BrnHoverDelay>({
			destroyRef,
			zone,
			finished: (ended) => {
				elapsed(ended.token);
			},
		});
	return {
		'hover-open': timer(),
		'hover-close': timer(),
		'patient-click': timer(),
		'hover-intent': timer(),
		'area-release': timer(),
	};
}
