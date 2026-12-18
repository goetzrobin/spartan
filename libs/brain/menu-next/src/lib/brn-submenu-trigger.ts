import {
	Directive,
	ElementRef,
	Injector,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
	computed,
	inject,
	input,
} from '@angular/core';
import { type BrnMs, brnBooleanOrTrue, brnMs } from '@spartan-ng/brain/core';
import {
	BrnPopover,
	BrnPopoverIds,
	BrnPopoverTriggerCell,
	type BrnPressAction,
	type BrnTriggerId,
	type BrnTriggerPress,
	brnDecisionOpens,
	brnMilliseconds,
	brnMsInput,
	brnPressInput,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import {
	BRN_MENU_ITEM_KIND,
	BRN_MENU_ITEM_LIST,
	BRN_MENU_PLAIN_ITEM,
	BrnMenuItem,
	type BrnMenuItemKind,
} from './brn-menu-item';
import { BRN_MENU_PARENT, BRN_SAFE_POLYGON_REST_MS, BrnMenuStore } from './brn-menu-store';
import { brnMenuKeyAction } from './model/brn-menu-navigation';

function parentMenu(): BrnMenuStore {
	const parent = inject(BRN_MENU_PARENT);
	if (parent === null) {
		throw new Error(
			'BrnMenu: brnSubmenuTrigger must be placed inside an element with brnSubmenu. ' +
				'It opens the submenu it is placed in. ' +
				'Fix: wrap it in an element with `brnSubmenu`.',
		);
	}
	return parent;
}

function submenuTriggerKind(): BrnMenuItemKind {
	const injector = inject(Injector);
	return {
		...BRN_MENU_PLAIN_ITEM,
		closesByDefault: false,
		submenu: inject(BrnMenuStore),
		unhighlighted: () => {
			injector.get(BrnSubmenuTrigger).highlightLost();
		},
		abandoned: () => {
			injector.get(BrnSubmenuTrigger).pointerGone();
		},
	};
}

@Directive({
	selector: '[brnSubmenuTrigger]',
	exportAs: 'brnSubmenuTrigger',
	providers: [
		{ provide: BRN_MENU_ITEM_LIST, useFactory: parentMenu },
		{ provide: BRN_MENU_ITEM_KIND, useFactory: submenuTriggerKind },
	],
	hostDirectives: [{ directive: BrnMenuItem, inputs: ['disabled', 'label', 'aria-describedby', 'aria-keyshortcuts'] }],
	host: {
		'[id]': 'triggerId()',
		'aria-haspopup': 'menu',
		'[attr.aria-expanded]': '_open()',
		'[attr.aria-controls]': '_open() ? _popover.contentId() : null',
		'[attr.data-popup-open]': '_open() ? "" : null',
		'(pointerdown)': 'onPointerDown($event)',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnSubmenuTrigger implements OnChanges, OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly openOnHover = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly delay = input<number, unknown>(100, { transform: brnMilliseconds('delay', 100) });
	public readonly closeDelay = input<BrnMs, unknown>(brnMs(0), { transform: brnMsInput('closeDelay', 0) });

	private readonly _submenu = inject(BrnMenuStore);
	protected readonly _popover = inject(BrnPopover);
	private readonly _item = inject(BrnMenuItem);
	private readonly _parent = this._item.menu;
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('submenu-trigger');
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this._element,
		disabled: () => this._item.isDisabled(),
		payload: () => undefined,
		closeDelay: () => this.closeDelay(),
		press: (): BrnTriggerPress => 'toggles',
	});

	public readonly triggerId = computed(() => this._cell.id() ?? this.id() ?? this._generatedId);
	protected readonly _open = computed(() => this._popover.isOpen());
	private readonly _pressOpened = computed(() => {
		const state = this._popover.api.state();
		return state.kind === 'open' && state.owner.kind === 'trigger' && state.owner.gesture.kind !== 'hover';
	});

	ngOnChanges(changes: SimpleChanges<BrnSubmenuTrigger>): void {
		if (changes.id === undefined || changes.id.firstChange) return;
		this._cell.rename(toBrnTriggerId(this.id() ?? this._generatedId));
	}

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), toBrnTriggerId(this.id() ?? this._generatedId));
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	public highlightLost(): void {
		const trigger = this._cell.id();
		if (trigger === null) return;
		this._popover.send({ type: 'trigger-unhighlighted', trigger, closeDelay: this.closeDelay() });
	}

	public pointerGone(): void {
		const trigger = this._cell.id();
		if (trigger === null) return;
		this._popover.send({ type: 'trigger-abandoned', trigger, closeDelay: this.closeDelay() });
	}

	private _inSubmenu(node: EventTarget | null): boolean {
		return node instanceof Node && this._submenu.content()?.contains(node) === true;
	}

	private _hoverable(event: PointerEvent): BrnTriggerId | null {
		if (event.pointerType === 'touch' || !this.openOnHover() || this._item.isDisabled()) return null;
		return this._cell.id();
	}

	protected onPointerDown(event: PointerEvent): void {
		this._cell.pressedWith(brnPressInput(event));
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		const moved = this._parent.send({
			type: 'pointer-entered',
			point: { x: event.clientX, y: event.clientY },
			item: this._item.ref,
		});
		const trigger = this._hoverable(event);
		if (trigger === null) return;
		const delay = moved.blocked ? this.delay() + BRN_SAFE_POLYGON_REST_MS : this.delay();
		this._popover.send({ type: 'hover-enter', trigger, delay, via: 'hover', warm: false });
	}

	protected onPointerMove(event: PointerEvent): void {
		const trigger = this._hoverable(event);
		if (trigger === null || !this._parent.graceActive()) return;
		this._popover.send({ type: 'hover-move', trigger, delay: this.delay() + BRN_SAFE_POLYGON_REST_MS });
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		if (!this._open()) {
			const trigger = this._cell.id();
			if (trigger !== null) {
				this._popover.send({ type: 'hover-leave', closeDelay: 0, from: { kind: 'trigger', trigger }, via: 'hover' });
			}
			return;
		}
		this._parent.send({
			type: 'trigger-pointer-left',
			item: this._item.ref,
			toSubmenu: this._inSubmenu(event.relatedTarget),
			exit: { x: event.clientX, y: event.clientY },
			from: this._element.getBoundingClientRect(),
			to: this._submenu.content()?.getBoundingClientRect() ?? null,
		});
	}

	protected onClick(event: MouseEvent): void {
		const trigger = this._cell.id();
		if (trigger === null || this._item.isDisabled()) return;
		const keyboard = event.detail === 0;
		if (keyboard && !this._pressOpened()) {
			this._openWithKeyboard('activate', event);
			return;
		}
		const input = keyboard ? 'keyboard' : this._cell.lastInput();
		const hovers = input !== 'touch' && input !== 'keyboard' && this.openOnHover();
		if (this._open() && hovers) return;
		if (hovers) {
			this._popover.send({ type: 'hover-enter', trigger, delay: 0, via: 'hover', warm: false }, event);
			return;
		}
		this._popover.send({ type: 'trigger-press', trigger, input, action: 'activate' }, event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.defaultPrevented || event.target !== this._element || this._item.isDisabled()) return;
		const parent = this._parent;
		const action = brnMenuKeyAction(event.key, true, {
			orientation: parent.orientation(),
			parentOrientation: parent.parent?.orientation() ?? null,
			rtl: parent.direction() === 'rtl',
		});
		if (action !== 'open-submenu') return;
		event.preventDefault();
		this._openWithKeyboard('list-navigation', event);
	}

	private _openWithKeyboard(action: BrnPressAction, cause: Event): void {
		const trigger = this._cell.id();
		if (trigger === null || this._item.isDisabled()) return;
		if (this._open()) {
			this._submenu.send({ type: 'key-moved', move: 'first', entries: this._submenu.entries() });
			return;
		}
		const before = this._popover.api.state();
		const decision = this._popover.send({ type: 'trigger-press', trigger, input: 'keyboard', action }, cause);
		if (!brnDecisionOpens(before, decision)) return;
		this._submenu.send({ type: 'opening', highlight: 'first' });
	}
}
