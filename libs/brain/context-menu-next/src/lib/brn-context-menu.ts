import { DestroyRef, Directive, NgZone, booleanAttribute, inject, input } from '@angular/core';
import {
	type BrnDecision,
	type BrnTimeCommand,
	BrnTimeExecutor,
	brnBooleanOrTrue,
	brnMs,
	brnProgram,
} from '@spartan-ng/brain/core';
import { type BrnMenuOptions, provideBrnMenuStore } from '@spartan-ng/brain/menu-next';
import {
	BRN_POPOVER_MODAL,
	BrnPopover,
	type BrnPopoverAnnouncement,
	injectBrnPopoverWithPosition,
	provideBrnPopoverInstantRule,
} from '@spartan-ng/brain/popover-next';
import {
	BRN_OUTSIDE_PRESS_GUARD_MS,
	BRN_OUTSIDE_PRESS_GUARD_START,
	type BrnContextMenuEvent,
	type BrnOutsidePressGuard,
	type BrnOutsidePressGuardCommand,
	type BrnOutsidePressGuardEvent,
	brnClosesOnOutsidePress,
	nextBrnOutsidePressGuard,
} from './model/brn-context-menu-guard';

const GUARD = brnMs(BRN_OUTSIDE_PRESS_GUARD_MS);

export type BrnContextMenuPointerFocus = 'menu' | 'first-item';

function pointerFocusInput(value: unknown): BrnContextMenuPointerFocus {
	if (value === 'menu' || value === 'first-item') return value;
	throw new Error(
		`BrnContextMenu: pointerInitialFocus must be one of menu, first-item, got "${String(value)}". ` +
			'A right click or a long press focuses the menu itself or its first item. ' +
			'Fix: set `pointerInitialFocus` to `menu` or `first-item`.',
	);
}

function brnContextMenuOptions(): BrnMenuOptions {
	const menu = inject(BrnContextMenu);
	return {
		loopFocus: menu.loopFocus,
		highlightItemOnHover: menu.highlightItemOnHover,
		orientation: () => 'vertical',
		disabled: () => false,
		skipDisabled: menu.skipDisabled,
	};
}

@Directive({
	selector: '[brnContextMenu],brn-context-menu',
	exportAs: 'brnContextMenu',
	providers: [
		provideBrnPopoverInstantRule('press-popup'),
		provideBrnMenuStore(brnContextMenuOptions),
		{ provide: BRN_POPOVER_MODAL, useValue: true },
	],
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: [
				'open',
				'side',
				'align',
				'sideOffset',
				'alignOffset',
				'collisionPadding',
				'modal',
				'keepMounted',
				'finalFocus',
			],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
})
export class BrnContextMenu {
	public readonly loopFocus = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly highlightItemOnHover = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly skipDisabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly pointerInitialFocus = input<BrnContextMenuPointerFocus, unknown>('menu', {
		transform: pointerFocusInput,
	});

	private readonly _popover = inject(BrnPopover);
	private readonly _time = new BrnTimeExecutor<BrnTimeCommand<number>>({
		destroyRef: inject(DestroyRef),
		zone: inject(NgZone),
		finished: (ended) => {
			if (ended.outcome === 'completed') this._guard.send({ type: 'window-elapsed', opens: ended.token });
		},
	});
	private readonly _guard = brnProgram<
		BrnOutsidePressGuard,
		BrnOutsidePressGuardEvent,
		BrnOutsidePressGuardCommand,
		BrnDecision
	>({
		initial: BRN_OUTSIDE_PRESS_GUARD_START,
		update: (state, event) => ({ ...nextBrnOutsidePressGuard(state, event, GUARD), result: 'accepted' }),
		run: (command) => {
			this._time.run({ type: 'after-delay', delay: command.ms, token: command.opens });
		},
	});
	public readonly api = this._popover.api;
	public readonly isOpen = this._popover.isOpen;

	constructor() {
		this._popover.behavior.use({
			closeOnOutsidePress: () => brnClosesOnOutsidePress(this._guard.state()),
			announces: () => true,
			announced: (announcement) => {
				this._announced(announcement);
			},
		});
		injectBrnPopoverWithPosition(
			{
				side: () => 'bottom',
				align: () => 'start',
				sideOffset: () => -5,
				alignOffset: () => 2,
				fallbackAxisSide: () => 'none',
			},
			'brnContextMenu',
		);
	}

	public send(event: BrnContextMenuEvent): void {
		this._guard.send(event);
	}

	private _announced(announcement: BrnPopoverAnnouncement): void {
		switch (announcement.type) {
			case 'announce-opened': {
				this._guard.send({ type: 'popup-opened' });
				return;
			}
			case 'announce-closed': {
				this._guard.send({ type: 'popup-closed' });
				return;
			}
			case 'announce-hidden':
			case 'announce-positioned': {
				return;
			}
		}
	}
}
