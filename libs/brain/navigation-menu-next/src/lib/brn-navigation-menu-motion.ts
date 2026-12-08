import { DOCUMENT } from '@angular/common';
import { DestroyRef, type Injector, NgZone, afterNextRender } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { brnMs } from '@spartan-ng/brain/core';
import { brnAfterAnimations, brnAfterDelay, brnAfterFrame } from '@spartan-ng/brain/popover-next';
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

export class BrnNavigationMenuMotion<P> {
	private readonly _zone: NgZone;
	private readonly _destroyRef: DestroyRef;
	private readonly _listening = new Subject<boolean>();

	constructor(
		private readonly _injector: Injector,
		private readonly _host: BrnNavigationMenuMotionHost<P>,
	) {
		this._zone = _injector.get(NgZone);
		this._destroyRef = _injector.get(DestroyRef);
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
					brnAfterFrame(this._destroyRef, this._zone, () => {
						this._host.send({ type: 'first-frame-painted', change: command.change });
					});
				});
				return;
			}
			case 'await-leave': {
				this._afterRender(() => {
					brnAfterFrame(this._destroyRef, this._zone, () => {
						brnAfterAnimations(
							() => this._host.contentElement(command.panel),
							this._zone,
							() => {
								this._host.send({ type: 'leave-finished', change: command.change });
							},
						);
					});
				});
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
				brnAfterDelay(this._destroyRef, this._zone, BRN_NAVIGATION_MENU_MOUNT_SETTLE, () => {
					this._host.send({ type: 'mount-settled', step: command.step });
				});
				return;
			}
			case 'await-resize-settled': {
				brnAfterDelay(this._destroyRef, this._zone, BRN_NAVIGATION_MENU_RESIZE_SETTLE, () => {
					this._host.send({ type: 'resize-settled', step: command.step });
				});
				return;
			}
		}
	}

	private _afterRender(write: () => void): void {
		if (this._destroyRef.destroyed) return;
		afterNextRender({ write }, { injector: this._injector });
	}
}
