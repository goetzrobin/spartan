import {
	Directive,
	ElementRef,
	Injector,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
	booleanAttribute,
	computed,
	inject,
	input,
	signal,
} from '@angular/core';
import type { BrnNativeButtonType, BrnPointerType } from '@spartan-ng/brain/core';
import { BrnPopoverIds, type BrnPressAction, type BrnTriggerId, brnPhysicalSide } from '@spartan-ng/brain/popover-next';
import {
	type BrnMenuTriggerRegistration,
	brnMenuPressInput,
	brnMenuTriggerRegisteredId,
	brnRegisterMenuTrigger,
	brnRenameMenuTrigger,
	brnUnregisterMenuTrigger,
} from './brn-menu-registration';
import { BrnMenuState } from './brn-menu-state';
import { type BrnMenuEdge, brnMenuTriggerOpenEdge } from './model/brn-menu-navigation';

@Directive({
	selector: '[brnMenuTrigger]',
	exportAs: 'brnMenuTrigger',
	host: {
		'[id]': 'triggerId()',
		'aria-haspopup': 'menu',
		'[attr.aria-expanded]': '_active()',
		'[attr.aria-controls]': '_active() ? _menu.popover.contentId() : null',
		'[attr.data-popup-open]': '_active() ? "" : null',
		'[attr.data-pressed]': '_active() ? "" : null',
		'[attr.aria-disabled]': '_disabled() && !_native ? "true" : null',
		'[attr.disabled]': '_disabled() && _native ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.role]': '_native ? null : "button"',
		'[attr.type]': '_native ? type() : null',
		'[attr.tabindex]': '_native ? null : _disabled() ? "-1" : "0"',
		'(pointerdown)': 'onPointerDown($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnMenuTrigger implements OnChanges, OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly type = input<BrnNativeButtonType>('button');

	protected readonly _menu = inject(BrnMenuState);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _injector = inject(Injector);
	private readonly _generatedId = inject(BrnPopoverIds).next('menu-trigger');
	private readonly _registration = signal<BrnMenuTriggerRegistration>({ kind: 'unregistered' });
	private readonly _registered = computed<BrnTriggerId | null>(() => brnMenuTriggerRegisteredId(this._registration()));
	private _lastPointer: BrnPointerType | 'keyboard' = 'mouse';

	protected readonly _native = this._element instanceof HTMLButtonElement;
	protected readonly _disabled = computed(() => this.disabled() || this._menu.disabled());
	public readonly triggerId = computed(() => this._registered() ?? this.id() ?? this._generatedId);
	protected readonly _active = computed(() => {
		const state = this._menu.popover.api.state();
		return state.kind === 'open' && state.owner.trigger === this._registered();
	});

	ngOnChanges(changes: SimpleChanges<BrnMenuTrigger>): void {
		if (changes.id === undefined || changes.id.firstChange) return;
		this._registration.set(brnRenameMenuTrigger(this._registration(), this.id() ?? this._generatedId));
	}

	ngOnInit(): void {
		this._registration.set({
			kind: 'registered',
			entry: brnRegisterMenuTrigger(this._menu.popover, this._element, this.triggerId(), () => this._disabled()),
		});
	}

	ngOnDestroy(): void {
		brnUnregisterMenuTrigger(this._registration());
	}

	protected onPointerDown(event: PointerEvent): void {
		this._lastPointer = brnMenuPressInput(event);
	}

	protected onClick(event: MouseEvent): void {
		if (event.detail === 0 || this._lastPointer === 'keyboard') this._press('keyboard', 'first', 'activate', event);
		else this._press(this._lastPointer, null, 'activate', event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (this._disabled()) return;
		if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') this._menu.readDirection();
		const edge = brnMenuTriggerOpenEdge(event.key, {
			orientation: this._menu.orientation(),
			side: brnPhysicalSide(this._menu.popover.api.settings.side(), this._menu.direction() === 'rtl'),
			rtl: this._menu.direction() === 'rtl',
		});
		if (edge !== null) {
			event.preventDefault();
			if (this._menu.popover.isOpen()) this._menu.move(edge);
			else this._press('keyboard', edge, 'list-navigation', event);
			return;
		}
		if (this._native || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		this._press('keyboard', 'first', 'activate', event);
	}

	private _press(
		input: BrnPointerType | 'keyboard',
		highlight: BrnMenuEdge | null,
		action: BrnPressAction,
		cause: Event,
	): void {
		const trigger = this._registered();
		if (trigger === null || this._disabled()) return;
		const opening = !this._menu.popover.isOpen();
		if (opening) this._menu.highlightOnOpen(highlight);
		this._menu.readDirection();
		this._menu.popover.send({ type: 'trigger-press', trigger, input, action }, cause);
		if (opening) this._menu.highlightAfterRender(this._injector);
	}
}
