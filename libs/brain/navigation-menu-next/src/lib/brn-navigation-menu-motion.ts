import { DestroyRef, type Injector, NgZone, type WritableSignal, afterNextRender, computed } from '@angular/core';
import { brnMs } from '@spartan-ng/brain/core';
import { brnAfterAnimations, brnAfterDelay, brnAfterFrame } from '@spartan-ng/brain/popover-next';
import type { BrnNavigationMenuItemRef } from './brn-navigation-menu';
import {
	type BrnNavigationMenuContentRef,
	type BrnNavigationMenuParts,
	brnNavigationMenuContentElement,
	brnNavigationMenuInstantStep,
	brnNavigationMenuPanelsStep,
} from './brn-navigation-menu-parts';
import {
	type BrnNavigationMenuInstantCommand,
	type BrnNavigationMenuInstantEvent,
	brnNavigationMenuIsInstant,
} from './model/brn-navigation-menu-instant';
import type { BrnNavigationMenuPanelsCommand, BrnNavigationMenuPanelsEvent } from './model/brn-navigation-menu-panels';

export const BRN_NAVIGATION_MENU_RESIZE_SETTLE = brnMs(100);

type Panel = BrnNavigationMenuItemRef;

export class BrnNavigationMenuMotion {
	private readonly _zone: NgZone;
	private readonly _destroyRef: DestroyRef;
	public readonly panels = computed(() => this._parts().panels);
	public readonly instant = computed(() => brnNavigationMenuIsInstant(this._parts().instant));

	constructor(
		private readonly _injector: Injector,
		private readonly _parts: WritableSignal<BrnNavigationMenuParts>,
	) {
		this._zone = _injector.get(NgZone);
		this._destroyRef = _injector.get(DestroyRef);
	}

	public registerContent(content: BrnNavigationMenuContentRef): () => void {
		this._parts.update((parts) => ({ ...parts, contents: [...parts.contents, content] }));
		return () => {
			this._parts.update((parts) => ({ ...parts, contents: parts.contents.filter((other) => other !== content) }));
		};
	}

	public ownerChanged(from: Panel | null, to: Panel | null): void {
		this._instant({ type: 'shown-changed', to });
		this._panels({ type: 'shown-changed', from, to });
	}

	public popupMounted(): void {
		this._instant({ type: 'popup-mounted' });
	}

	public windowResized(): void {
		this._instant({ type: 'window-resized' });
	}

	public contentFocused(panel: Panel): void {
		this._panels({ type: 'focus-entered', panel });
	}

	public contentBlurred(panel: Panel): void {
		this._panels({ type: 'focus-left', panel });
	}

	public viewportDetached(): void {
		this._panels({ type: 'viewport-detached' });
	}

	private _panels(event: BrnNavigationMenuPanelsEvent<Panel>): void {
		const step = brnNavigationMenuPanelsStep(this._parts(), event);
		this._parts.set(step.parts);
		for (const command of step.commands) this._runPanels(command);
	}

	private _instant(event: BrnNavigationMenuInstantEvent): void {
		const step = brnNavigationMenuInstantStep(this._parts(), event);
		this._parts.set(step.parts);
		for (const command of step.commands) this._runInstant(command);
	}

	private _runPanels(command: BrnNavigationMenuPanelsCommand<Panel>): void {
		switch (command.type) {
			case 'await-first-frame': {
				this._afterRender(() => {
					brnAfterFrame(this._destroyRef, this._zone, () => {
						this._panels({ type: 'first-frame-painted', change: command.change });
					});
				});
				return;
			}
			case 'await-leave': {
				this._afterRender(() => {
					brnAfterAnimations(
						() => brnNavigationMenuContentElement(this._parts(), command.panel),
						this._zone,
						() => {
							this._panels({ type: 'leave-finished', change: command.change });
						},
					);
				});
				return;
			}
		}
	}

	private _runInstant(command: BrnNavigationMenuInstantCommand): void {
		switch (command.type) {
			case 'await-frame': {
				this._afterRender(() => {
					brnAfterFrame(this._destroyRef, this._zone, () => {
						this._instant({ type: 'frame-painted', step: command.step });
					});
				});
				return;
			}
			case 'await-resize-settled': {
				brnAfterDelay(this._destroyRef, this._zone, BRN_NAVIGATION_MENU_RESIZE_SETTLE, () => {
					this._instant({ type: 'resize-settled', step: command.step });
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
