import { DestroyRef, type Injector, type NgZone, afterNextRender } from '@angular/core';
import { BrnTimeExecutor, type BrnTimeOutcome } from './brn-popover-time-executor';
import type { BrnPopoverEvent, BrnPopoverState } from './model/brn-popover-model';

export interface BrnAnimationHost {
	readonly injector: Injector;
	readonly zone: NgZone;
	content(): HTMLElement | null;
	send(event: BrnPopoverEvent): void;
}

type BrnAnimationWait = 'enter-painted' | 'enter-finished' | 'exit-finished';

const fillModeBeforeExit = new WeakMap<HTMLElement, string>();

function holdExitEndState(content: HTMLElement | null): void {
	if (content === null || fillModeBeforeExit.has(content)) return;
	fillModeBeforeExit.set(content, content.style.animationFillMode);
	content.style.animationFillMode = 'forwards';
}

function releaseExitEndState(content: HTMLElement | null): void {
	if (content === null || !fillModeBeforeExit.has(content)) return;
	content.style.animationFillMode = fillModeBeforeExit.get(content) ?? '';
	fillModeBeforeExit.delete(content);
}

export class BrnPopoverAnimations {
	private readonly _destroyRef: DestroyRef;
	private readonly _time: BrnTimeExecutor<BrnAnimationWait>;

	constructor(private readonly _host: BrnAnimationHost) {
		this._destroyRef = _host.injector.get(DestroyRef);
		this._time = new BrnTimeExecutor<BrnAnimationWait>({
			destroyRef: this._destroyRef,
			zone: _host.zone,
			finished: (wait, outcome) => {
				this._finished(wait, outcome);
			},
		});
	}

	public watch(before: BrnPopoverState, after: BrnPopoverState): void {
		const opened = before.kind !== 'open' && after.kind === 'open';
		const closing = before.kind === 'open' && after.kind === 'closing';
		if ((!opened && !closing) || this._destroyRef.destroyed) return;
		afterNextRender(
			{
				write: () => {
					if (closing) {
						holdExitEndState(this._host.content());
						this._awaitOwnAnimations('exit-finished');
					} else {
						releaseExitEndState(this._host.content());
						this._time.run({ type: 'after-frame', token: 'enter-painted' });
					}
				},
			},
			{ injector: this._host.injector },
		);
	}

	private _awaitOwnAnimations(token: 'enter-finished' | 'exit-finished'): void {
		this._time.run({ type: 'after-animations', element: this._host.content(), token });
	}

	private _finished(wait: BrnAnimationWait, outcome: BrnTimeOutcome): void {
		switch (wait) {
			case 'enter-painted': {
				this._host.send({ type: 'enter-started' });
				afterNextRender(
					{
						read: () => {
							this._awaitOwnAnimations('enter-finished');
						},
					},
					{ injector: this._host.injector },
				);
				return;
			}
			case 'enter-finished':
			case 'exit-finished': {
				if (outcome === 'interrupted') {
					this._awaitOwnAnimations(wait);
					return;
				}
				this._host.send({ type: wait });
				return;
			}
		}
	}
}
