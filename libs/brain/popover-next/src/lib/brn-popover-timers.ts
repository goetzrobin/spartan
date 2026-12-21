import { DestroyRef, NgZone } from '@angular/core';
import { brnMs, type BrnTimeCommand, BrnTimeExecutor } from '@spartan-ng/brain/core';
import type { BrnPopoverRunnerHost } from './brn-popover-runner-host';
import type { BrnHoverTimer, BrnPopoverCommand, BrnPopoverEvent } from './model/brn-popover-model';

type BrnHoverTimeout = Extract<BrnPopoverEvent, { type: 'timer-elapsed' }>;
type BrnHoverDelay = Extract<BrnTimeCommand<BrnHoverTimeout>, { type: 'after-delay' }>;
type BrnStartTimer = Extract<BrnPopoverCommand, { type: 'start-timer' }>;

export class BrnPopoverTimers {
	private readonly _timers: Readonly<Record<BrnHoverTimer, BrnTimeExecutor<BrnHoverDelay>>>;

	constructor(host: BrnPopoverRunnerHost) {
		const destroyRef = host.injector.get(DestroyRef);
		const zone = host.injector.get(NgZone);
		const timer = () =>
			new BrnTimeExecutor<BrnHoverDelay>({
				destroyRef,
				zone,
				finished: (elapsed) => {
					host.emit(elapsed.token, null);
				},
			});
		this._timers = {
			'hover-open': timer(),
			'hover-close': timer(),
			'patient-click': timer(),
			'hover-intent': timer(),
			'area-release': timer(),
		};
	}

	public start(command: BrnStartTimer): void {
		this._timers[command.timer].cancelAll();
		this._timers[command.timer].run({
			type: 'after-delay',
			delay: brnMs(command.ms),
			token: { type: 'timer-elapsed', timer: command.timer, trigger: command.trigger },
		});
	}

	public cancel(timer: BrnHoverTimer): void {
		this._timers[timer].cancelAll();
	}

	public cancelAll(): void {
		for (const timer of Object.values(this._timers)) timer.cancelAll();
	}
}
