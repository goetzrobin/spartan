import {
	Directive,
	ElementRef,
	HostAttributeToken,
	Injector,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
	computed,
	inject,
	input,
} from '@angular/core';
import {
	type BrnMs,
	type BrnUnhighlightCause,
	brnBooleanOrTrue,
	brnMs,
	brnOptionalBoolean,
} from '@spartan-ng/brain/core';
import {
	BrnPopover,
	BrnPopoverIds,
	BrnPopoverTriggerCell,
	type BrnPressAction,
	type BrnTriggerPress,
	brnDecisionOpens,
	brnMsInput,
	brnPressInput,
	brnReleaseTimingOf,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { injectBrnMenuSettings } from './brn-menu-config';
import { brnMenuPopupFocused, brnMenuPopupHolds } from './brn-menu-dom';
import { BrnMenuItem } from './brn-menu-item';
import { brnMenuApple } from './brn-menu-item-dom';
import {
	BRN_MENU_ITEM_KIND,
	BRN_MENU_ITEM_LIST,
	BRN_MENU_PLAIN_ITEM,
	type BrnMenuItemKind,
} from './brn-menu-item-kind';
import { BrnMenuStore } from './brn-menu-store';
import { brnSubmenuParent } from './brn-submenu-parent';
import type { BrnMenuFocusOffInput } from './model/brn-menu-context';
import { brnMenuHoverTiming } from './model/brn-menu-derived';
import { brnMenuVirtualPress, brnSubmenuTriggerKey } from './model/brn-menu-navigation';

function submenuTriggerKind(): BrnMenuItemKind {
	const injector = inject(Injector);
	return {
		...BRN_MENU_PLAIN_ITEM,
		closesByDefault: false,
		submenu: inject(BrnMenuStore),
		rested: () => {
			injector.get(BrnSubmenuTrigger).pointerRested();
		},
		unhighlighted: (cause) => {
			injector.get(BrnSubmenuTrigger).highlightLost(cause);
		},
		abandoned: () => {
			injector.get(BrnSubmenuTrigger).pointerGone();
		},
		submenuKeyPressed: (cause) => injector.get(BrnSubmenuTrigger).keyPressedInInput(cause),
	};
}

@Directive({
	selector: '[brnSubmenuTrigger]',
	exportAs: 'brnSubmenuTrigger',
	providers: [
		{ provide: BRN_MENU_ITEM_LIST, useFactory: brnSubmenuParent },
		{ provide: BRN_MENU_ITEM_KIND, useFactory: submenuTriggerKind },
	],
	hostDirectives: [
		{ directive: BrnMenuItem, inputs: ['hidden', 'disabled', 'label', 'aria-describedby', 'aria-keyshortcuts'] },
	],
	host: {
		'[id]': 'triggerId()',
		'[attr.aria-haspopup]': '_hasPopup',
		'[attr.aria-expanded]': '_expanded()',
		'[attr.aria-controls]': '_open() ? _submenu.controlledId() : null',
		'[attr.data-popup-open]': '_open() ? "" : null',
		'(pointerdown)': 'onPointerDown($event)',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointerleave)': 'onPointerLeave($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnSubmenuTrigger implements OnChanges, OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly openOnHover = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly delay = input<BrnMs, unknown>(brnMs(100), { transform: brnMsInput('delay', 100) });
	public readonly closeDelay = input<BrnMs, unknown>(brnMs(0), { transform: brnMsInput('closeDelay', 0) });
	public readonly closeOnPointerReversal = input<boolean | undefined, unknown>(undefined, {
		transform: brnOptionalBoolean,
	});
	private readonly _settings = injectBrnMenuSettings(this);

	protected readonly _submenu = inject(BrnMenuStore);
	protected readonly _popover = inject(BrnPopover);
	private readonly _item = inject(BrnMenuItem);
	private readonly _parent = this._item.menu;
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('submenu-trigger');
	private readonly _requestedId = computed(() => toBrnTriggerId(this.id() ?? this._generatedId));
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this._element,
		disabled: () => this._item.isDisabled(),
		payload: () => undefined,
		closeDelay: () => this.closeDelay(),
		press: (): BrnTriggerPress => 'toggles',
	});

	public readonly triggerId = computed(() => this._cell.id() ?? this._requestedId());
	protected readonly _open = computed(() => this._popover.isOpen());
	protected readonly _expanded = computed(() => (this._keptQuiet() ? null : this._open()));
	private readonly _keptQuiet = computed(
		() => this._submenu.openedWith() === 'keyboard' && brnMenuApple(this._element),
	);
	protected readonly _hasPopup =
		inject(new HostAttributeToken('aria-haspopup'), { optional: true }) ??
		(this._submenu.filter === null ? 'menu' : 'dialog');

	constructor() {
		this._element.addEventListener(
			'keydown',
			() => {
				this._cell.keyDown();
			},
			true,
		);
	}

	ngOnChanges(changes: SimpleChanges<BrnSubmenuTrigger>): void {
		if (changes.id === undefined || changes.id.firstChange) return;
		this._cell.rename(this._requestedId());
	}

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), this._requestedId());
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	public highlightLost(cause: BrnUnhighlightCause): void {
		const trigger = this._cell.id();
		if (trigger === null) return;
		const timing = brnReleaseTimingOf(this.closeDelay());
		this._popover.send({ type: 'trigger-unhighlighted', trigger, timing, cause });
	}

	public pointerGone(): void {
		const trigger = this._cell.id();
		if (trigger === null) return;
		this._popover.send({ type: 'trigger-abandoned', trigger, closeDelay: this.closeDelay() });
	}

	public pointerRested(): void {
		const trigger = this._cell.id();
		if (trigger === null || !this.openOnHover() || this._item.isDisabled()) return;
		this._popover.send({ type: 'hover-enter', trigger, delay: this.delay(), via: 'hover', warm: false });
	}

	protected onPointerDown(event: PointerEvent): void {
		if (!brnMenuVirtualPress(event)) {
			this._cell.pressedWith(brnPressInput(event));
			return;
		}
		if (this._item.isDisabled()) return;
		this._cell.virtualPressed();
		if (!this._open() && !event.defaultPrevented) this._element.focus({ preventScroll: true });
		this._activateWithKeyboard(event);
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		this._parent.send(
			{
				type: 'pointer-entered',
				point: { x: event.clientX, y: event.clientY },
				item: this._item.ref,
				hover: brnMenuHoverTiming(this.delay()),
			},
			event,
		);
		if (this._parent.filter === null || event.pointerType !== 'mouse') return;
		if (!brnMenuPopupFocused(this._submenu.content())) return;
		this._parent.send({ type: 'focused-submenu-trigger-pointed', item: this._item.ref }, event);
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		if (!this._open()) {
			const trigger = this._cell.id();
			if (trigger !== null) {
				this._popover.send({
					type: 'hover-leave',
					closeDelay: brnMs(0),
					from: { kind: 'trigger', trigger },
					via: 'hover',
				});
			}
			return;
		}
		this._parent.send(
			{
				type: 'trigger-pointer-left',
				item: this._item.ref,
				toSubmenu: brnMenuPopupHolds(this._submenu.content(), event.relatedTarget),
				exit: { x: event.clientX, y: event.clientY },
				from: this._element.getBoundingClientRect(),
				to: this._submenu.content()?.getBoundingClientRect() ?? null,
				pointerReversal: this._settings.pointerReversal(),
			},
			event,
		);
	}

	protected onClick(event: MouseEvent): void {
		if (this._cell.clicked() === 'consumed') return;
		const trigger = this._cell.id();
		if (trigger === null || this._item.isDisabled()) return;
		const keyboard = event.detail === 0;
		if (keyboard) {
			this._activateWithKeyboard(event);
			return;
		}
		const input = this._cell.lastInput();
		if (input !== 'touch' && input !== 'keyboard' && this.openOnHover()) return;
		this._popover.send({ type: 'trigger-press', trigger, input, action: 'activate', release: 'consumed' }, event);
	}

	public keyPressedInInput(cause: KeyboardEvent): boolean {
		this._cell.keyDown();
		return this._keyed(cause);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.defaultPrevented || event.target !== this._element) return;
		if (this._keyed(event)) event.preventDefault();
	}

	private _keyed(event: KeyboardEvent): boolean {
		if (this._item.isDisabled()) return false;
		const parent = this._parent;
		const key = brnSubmenuTriggerKey(event.key, {
			orientation: parent.orientation(),
			parentOrientation: parent.parent?.orientation() ?? null,
			rtl: parent.direction() === 'rtl',
			closesFilteredSubmenu: this._open() && this._submenu.filter !== null ? this._submenu.orientation() : null,
		});
		if (key === 'close') this._popover.send({ type: 'close-press', reason: 'list-navigation' }, event);
		if (key === 'open') this._openWithKeyboard('list-navigation', event);
		return key !== null;
	}

	private _activateWithKeyboard(cause: Event): void {
		const trigger = this._cell.id();
		if (trigger === null || this._item.isDisabled()) return;
		if (!this._popover.pressOpened()) {
			this._openWithKeyboard('activate', cause);
			return;
		}
		this._popover.send(
			{ type: 'trigger-press', trigger, input: 'keyboard', action: 'activate', release: 'consumed' },
			cause,
		);
	}

	private _keyFrom(cause: Event): BrnMenuFocusOffInput {
		return cause.target === this._element ? 'trigger-key' : 'parent-input-key';
	}

	private _openWithKeyboard(action: BrnPressAction, cause: Event): void {
		const trigger = this._cell.id();
		if (trigger === null || this._item.isDisabled()) return;
		if (this._open()) {
			this._entered(action, cause);
			if (this._submenu.filter !== null) this._submenu.send({ type: 'focus-off-input', via: this._keyFrom(cause) });
			else this._submenu.send({ type: 'key-moved', move: 'first', entries: this._submenu.entries() });
			return;
		}
		const before = this._popover.api.state();
		const decision = this._popover.send(
			{ type: 'trigger-press', trigger, input: 'keyboard', action, release: 'consumed' },
			cause,
		);
		if (!brnDecisionOpens(before, decision)) return;
		this._entered(action, cause);
		this._submenu.send({ type: 'opening', highlight: 'first' });
	}

	private _entered(action: BrnPressAction, cause: Event): void {
		const reason = action === 'list-navigation' ? 'keyboard' : 'none';
		this._parent.send({ type: 'submenu-activated', item: this._item.ref, reason }, cause);
	}
}
