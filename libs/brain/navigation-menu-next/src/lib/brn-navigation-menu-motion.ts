import { DOCUMENT } from '@angular/common';
import { DestroyRef, type Injector, NgZone, afterNextRender } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type BrnMs, brnMs } from '@spartan-ng/brain/core';
import { type BrnTimeEnded, BrnTimeExecutor } from '@spartan-ng/brain/popover-next';
import { EMPTY, Subject, fromEvent } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import type { BrnNavigationMenuInstantCommand } from './model/brn-navigation-menu-instant';
import type { BrnNavigationMenuPanelsCommand } from './model/brn-navigation-menu-panels';
import type { BrnNavigationMenuEvent } from './model/brn-navigation-menu-state';

export const BRN_NAVIGATION_MENU_MOUNT_SETTLE = brnMs(0);
export const BRN_NAVIGATION_MENU_RESIZE_SETTLE = brnMs(100);

export interface BrnNavigationMenuMotionHost<P> {
	send(event: BrnNavigationMenuEvent<P>): void;
	contentElement(panel: P): HTMLElement | null;
}

type BrnNavigationMenuFrameToken<P> =
	| { readonly type: 'first-frame-painted'; readonly change: number }
	| { readonly type: 'leave-painted'; readonly panel: P; readonly change: number };

type BrnNavigationMenuDelayToken =
	| { readonly type: 'mount-settled'; readonly step: number }
	| { readonly type: 'resize-settled'; readonly step: number };

type BrnNavigationMenuWait<P> =
	| { readonly type: 'after-frame'; readonly token: BrnNavigationMenuFrameToken<P> }
	| { readonly type: 'after-delay'; readonly delay: BrnMs; readonly token: BrnNavigationMenuDelayToken }
	| {
			readonly type: 'after-animations';
			readonly element: HTMLElement | null;
			readonly token: { readonly type: 'leave-animations'; readonly change: number };
	  };

type BrnNavigationMenuWaitNext<P> =
	BrnNavigationMenuEvent<P> | Extract<BrnNavigationMenuPanelsCommand<P>, { readonly type: 'await-leave-animations' }>;

function brnNavigationMenuFramePainted<P>(token: BrnNavigationMenuFrameToken<P>): BrnNavigationMenuWaitNext<P> {
	switch (token.type) {
		case 'first-frame-painted': {
			return token;
		}
		case 'leave-painted': {
			return { type: 'await-leave-animations', panel: token.panel, change: token.change };
		}
	}
}

function brnNavigationMenuWaitEnded<P>(ended: BrnTimeEnded<BrnNavigationMenuWait<P>>): BrnNavigationMenuWaitNext<P> {
	switch (ended.command) {
		case 'after-frame': {
			return brnNavigationMenuFramePainted(ended.token);
		}
		case 'after-delay': {
			return ended.token;
		}
		case 'after-animations': {
			const type = ended.outcome === 'completed' ? 'leave-finished' : 'leave-interrupted';
			return { type, change: ended.token.change };
		}
	}
}

export class BrnNavigationMenuMotion<P> {
	private readonly _destroyRef: DestroyRef;
	private readonly _time: BrnTimeExecutor<BrnNavigationMenuWait<P>>;
	private readonly _listening = new Subject<boolean>();

	constructor(
		private readonly _injector: Injector,
		private readonly _host: BrnNavigationMenuMotionHost<P>,
	) {
		this._destroyRef = _injector.get(DestroyRef);
		this._time = new BrnTimeExecutor<BrnNavigationMenuWait<P>>({
			destroyRef: this._destroyRef,
			zone: _injector.get(NgZone),
			finished: (ended) => {
				this._finished(ended);
			},
		});
		const view = _injector.get(DOCUMENT).defaultView;
		this._listening
			.pipe(
				switchMap((listening) => (listening && view !== null ? fromEvent(view, 'resize') : EMPTY)),
				takeUntilDestroyed(this._destroyRef),
			)
			.subscribe(() => {
				this._host.send({ type: 'window-resized' });
			});
	}

	public run(command: BrnNavigationMenuPanelsCommand<P> | BrnNavigationMenuInstantCommand): void {
		switch (command.type) {
			case 'await-render': {
				this._afterRender(() => {
					this._host.send({ type: 'menu-rendered' });
				});
				return;
			}
			case 'await-first-frame': {
				this._afterRender(() => {
					this._time.run({
						type: 'after-frame',
						token: { type: 'first-frame-painted', change: command.change },
					});
				});
				return;
			}
			case 'await-leave': {
				this._afterRender(() => {
					this._time.run({
						type: 'after-frame',
						token: { type: 'leave-painted', panel: command.panel, change: command.change },
					});
				});
				return;
			}
			case 'await-leave-animations': {
				this._awaitLeaveAnimations(command.panel, command.change);
				return;
			}
			case 'listen-resize': {
				this._listening.next(true);
				return;
			}
			case 'unlisten-resize': {
				this._listening.next(false);
				return;
			}
			case 'await-mount-settled': {
				this._time.run({
					type: 'after-delay',
					delay: BRN_NAVIGATION_MENU_MOUNT_SETTLE,
					token: { type: 'mount-settled', step: command.step },
				});
				return;
			}
			case 'await-resize-settled': {
				this._time.run({
					type: 'after-delay',
					delay: BRN_NAVIGATION_MENU_RESIZE_SETTLE,
					token: { type: 'resize-settled', step: command.step },
				});
				return;
			}
		}
	}

	private _finished(ended: BrnTimeEnded<BrnNavigationMenuWait<P>>): void {
		const next = brnNavigationMenuWaitEnded(ended);
		if (next.type === 'await-leave-animations') {
			this._awaitLeaveAnimations(next.panel, next.change);
			return;
		}
		this._host.send(next);
	}

	private _awaitLeaveAnimations(panel: P, change: number): void {
		this._time.run({
			type: 'after-animations',
			element: this._host.contentElement(panel),
			token: { type: 'leave-animations', change },
		});
	}

	private _afterRender(write: () => void): void {
		if (this._destroyRef.destroyed) return;
		afterNextRender({ write }, { injector: this._injector });
	}
}
