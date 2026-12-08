import { DestroyRef, type Injector, NgZone, afterNextRender } from '@angular/core';
import { brnMs } from '@spartan-ng/brain/core';
import { brnAfterAnimations, brnAfterDelay, brnAfterFrame } from '@spartan-ng/brain/popover-next';
import type { BrnNavigationMenuInstantCommand } from './model/brn-navigation-menu-instant';
import type { BrnNavigationMenuPanelsCommand } from './model/brn-navigation-menu-panels';
import type { BrnNavigationMenuEvent } from './model/brn-navigation-menu-state';

export const BRN_NAVIGATION_MENU_RESIZE_SETTLE = brnMs(100);

export interface BrnNavigationMenuMotionHost<P> {
	send(event: BrnNavigationMenuEvent<P>): void;
	contentElement(panel: P): HTMLElement | null;
}

export class BrnNavigationMenuMotion<P> {
	private readonly _zone: NgZone;
	private readonly _destroyRef: DestroyRef;

	constructor(
		private readonly _injector: Injector,
		private readonly _host: BrnNavigationMenuMotionHost<P>,
	) {
		this._zone = _injector.get(NgZone);
		this._destroyRef = _injector.get(DestroyRef);
	}

	public run(command: BrnNavigationMenuPanelsCommand<P> | BrnNavigationMenuInstantCommand): void {
		switch (command.type) {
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
					brnAfterAnimations(
						() => this._host.contentElement(command.panel),
						this._zone,
						() => {
							this._host.send({ type: 'leave-finished', change: command.change });
						},
					);
				});
				return;
			}
			case 'await-frame': {
				this._afterRender(() => {
					brnAfterFrame(this._destroyRef, this._zone, () => {
						this._host.send({ type: 'frame-painted', step: command.step });
					});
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
