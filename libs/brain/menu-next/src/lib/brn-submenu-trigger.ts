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
	signal,
} from '@angular/core';
import type { BrnPointerType } from '@spartan-ng/brain/core';
import { brnBooleanOrTrue } from '@spartan-ng/brain/core';
import { BrnPopoverIds, type BrnPressAction, type BrnTriggerId, brnMilliseconds } from '@spartan-ng/brain/popover-next';
import { BRN_MENU_ITEM_LIST, BrnMenuItem } from './brn-menu-item';
import {
	type BrnMenuTriggerRegistration,
	brnMenuTriggerRegisteredId,
	brnPointerInput,
	brnRegisterMenuTrigger,
	brnRenameMenuTrigger,
	brnUnregisterMenuTrigger,
} from './brn-menu-registration';
import { BrnMenuState } from './brn-menu-state';

function parentMenu(): BrnMenuState {
	const parent = inject(BrnMenuState).parent;
	if (parent === null) {
		throw new Error(
			'BrnMenu: brnSubmenuTrigger must be placed inside an element with brnSubmenu. ' +
				'It opens the submenu it is placed in. ' +
				'Fix: wrap it in an element with `brnSubmenu`.',
		);
	}
	return parent;
}

@Directive({
	selector: '[brnSubmenuTrigger]',
	exportAs: 'brnSubmenuTrigger',
	providers: [{ provide: BRN_MENU_ITEM_LIST, useFactory: parentMenu }],
	hostDirectives: [{ directive: BrnMenuItem, inputs: ['disabled', 'label', 'aria-describedby', 'aria-keyshortcuts'] }],
	host: {
		'[id]': 'triggerId()',
		'aria-haspopup': 'menu',
		'[attr.aria-expanded]': '_open()',
		'[attr.aria-controls]': '_open() ? _submenu.popover.contentId() : null',
		'[attr.data-popup-open]': '_open() ? "" : null',
		'(pointerdown)': 'onPointerDown($event)',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointerleave)': 'onPointerLeave($event)',
		'(click)': 'onClick($event)',
	},
})
export class BrnSubmenuTrigger implements OnChanges, OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly openOnHover = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly delay = input<number, unknown>(100, { transform: brnMilliseconds('delay', 100) });
	public readonly closeDelay = input<number, unknown>(0, { transform: brnMilliseconds('closeDelay', 0) });

	protected readonly _submenu = inject(BrnMenuState);
	private readonly _item = inject(BrnMenuItem);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _injector = inject(Injector);
	private readonly _generatedId = inject(BrnPopoverIds).next('submenu-trigger');
	private readonly _registration = signal<BrnMenuTriggerRegistration>({ kind: 'unregistered' });
	private readonly _registered = computed<BrnTriggerId | null>(() => brnMenuTriggerRegisteredId(this._registration()));
	private _lastPointer: BrnPointerType = 'mouse';

	public readonly triggerId = computed(() => this._registered() ?? this.id() ?? this._generatedId);
	protected readonly _open = computed(() => this._submenu.popover.isOpen());
	private readonly _pressOpened = computed(() => {
		const state = this._submenu.popover.api.state();
		return state.kind === 'open' && state.owner.kind === 'trigger' && state.owner.gesture.kind !== 'hover';
	});

	constructor() {
		this._item.closesByDefault = false;
		this._item.submenu = {
			state: this._submenu,
			open: (highlight, cause) => {
				this._openWithKeyboard(highlight, 'list-navigation', cause);
			},
			pointerRested: () => {
				this._hover();
			},
		};
		this._submenu.closeDelay = () => this.closeDelay();
		this._submenu.directionSource = () => this._element;
	}

	ngOnChanges(changes: SimpleChanges<BrnSubmenuTrigger>): void {
		if (changes.id === undefined || changes.id.firstChange) return;
		this._registration.set(brnRenameMenuTrigger(this._registration(), this.id() ?? this._generatedId));
	}

	ngOnInit(): void {
		this._registration.set({
			kind: 'registered',
			entry: brnRegisterMenuTrigger(this._submenu.popover, this._element, this.triggerId(), () =>
				this._item.isDisabled(),
			),
		});
	}

	ngOnDestroy(): void {
		brnUnregisterMenuTrigger(this._registration());
	}

	protected onPointerDown(event: PointerEvent): void {
		this._lastPointer = brnPointerInput(event);
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		if (this._item.menu.inGrace({ x: event.clientX, y: event.clientY }, this._item.ref)) return;
		this._hover();
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		if (!this._open()) {
			const trigger = this._registered();
			if (trigger !== null)
				this._submenu.popover.send({
					type: 'hover-leave',
					closeDelay: 0,
					from: { kind: 'trigger', trigger },
					via: 'hover',
				});
			return;
		}
		this._item.menu.startGrace({ x: event.clientX, y: event.clientY }, this._element, this._submenu);
	}

	protected onClick(event: MouseEvent): void {
		const trigger = this._registered();
		if (trigger === null || this._item.isDisabled()) return;
		const keyboard = event.detail === 0;
		if (keyboard && !this._pressOpened()) {
			this._openWithKeyboard('first', 'activate', event);
			return;
		}
		const hovers = !keyboard && this._lastPointer !== 'touch' && this.openOnHover();
		if (this._open() && hovers) return;
		if (hovers) {
			this._submenu.popover.send({ type: 'hover-enter', trigger, delay: 0, via: 'hover', warm: false }, event);
			return;
		}
		const input = keyboard ? 'keyboard' : this._lastPointer;
		this._submenu.popover.send({ type: 'trigger-press', trigger, input, action: 'activate' }, event);
	}

	private _hover(): void {
		const trigger = this._registered();
		if (trigger === null || !this.openOnHover() || this._item.isDisabled()) return;
		this._submenu.popover.send({ type: 'hover-enter', trigger, delay: this.delay(), via: 'hover', warm: false });
	}

	private _openWithKeyboard(highlight: 'first' | null, action: BrnPressAction, cause: Event): void {
		const trigger = this._registered();
		if (trigger === null || this._item.isDisabled()) return;
		if (this._open()) {
			if (highlight !== null) this._submenu.move(highlight);
			return;
		}
		this._submenu.highlightOnOpen(highlight);
		this._submenu.readDirection();
		this._submenu.popover.send({ type: 'trigger-press', trigger, input: 'keyboard', action }, cause);
		this._submenu.highlightAfterRender(this._injector);
	}
}
