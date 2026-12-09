import { afterNextRender, DestroyRef, type Injector, type NgZone } from '@angular/core';
import { type BrnTimeEnded, BrnTimeExecutor, type BrnTimeOutcomes } from '@spartan-ng/brain/core';
import type { BrnPopoverEvent, BrnPopoverState } from './model/brn-popover-model';

export interface BrnAnimationHost {
	readonly injector: Injector;
	readonly zone: NgZone;
	content(): HTMLElement | null;
	send(event: BrnPopoverEvent): void;
}

type BrnAnimationWait =
	| { readonly type: 'after-frame'; readonly token: 'enter-painted' }
	| {
			readonly type: 'after-animations';
			readonly element: HTMLElement | null;
			readonly token: 'enter-finished' | 'exit-finished';
	  };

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
			finished: (ended) => {
				this._finished(ended);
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

	private _framePainted(outcome: BrnTimeOutcomes['after-frame']): void {
		switch (outcome) {
			case 'completed':
			case 'refused': {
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
		}
	}

	private _finished(ended: BrnTimeEnded<BrnAnimationWait>): void {
		switch (ended.command) {
			case 'after-frame': {
				this._framePainted(ended.outcome);
				return;
			}
			case 'after-animations': {
				switch (ended.outcome) {
					case 'completed': {
						this._host.send({ type: ended.token });
						return;
					}
					case 'interrupted': {
						this._awaitOwnAnimations(ended.token);
						return;
					}
				}
			}
		}
	}
}
