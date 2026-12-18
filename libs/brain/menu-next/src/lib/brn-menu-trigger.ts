import {
	Directive,
	ElementRef,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { type BrnNativeButtonType, brnTextDirectionOf } from '@spartan-ng/brain/core';
import {
	BrnPopover,
	BrnPopoverIds,
	BrnPopoverTriggerCell,
	type BrnPressAction,
	type BrnPressInput,
	type BrnTriggerPress,
	brnPhysicalSide,
	brnPressInput,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnMenuStore } from './brn-menu-store';
import type { BrnMenuPending } from './model/brn-menu-model';
import { brnMenuTriggerOpenEdge, brnMenuVirtualPress } from './model/brn-menu-navigation';

export function brnMenuPressInput(event: PointerEvent): BrnPressInput {
	return brnMenuVirtualPress(event) ? 'keyboard' : brnPressInput(event);
}

@Directive({
	selector: '[brnMenuTrigger]',
	exportAs: 'brnMenuTrigger',
	host: {
		'[id]': 'triggerId()',
		'aria-haspopup': 'menu',
		'[attr.aria-expanded]': '_active()',
		'[attr.aria-controls]': '_active() ? _popover.contentId() : null',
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

	private readonly _menu = inject(BrnMenuStore);
	protected readonly _popover = inject(BrnPopover);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('menu-trigger');
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this._element,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'toggles',
	});

	protected readonly _native = this._element instanceof HTMLButtonElement;
	protected readonly _disabled = computed(() => this.disabled() || this._menu.disabled());
	public readonly triggerId = computed(() => this._cell.id() ?? this.id() ?? this._generatedId);
	protected readonly _active = computed(() => {
		const state = this._popover.api.state();
		return state.kind === 'open' && state.owner.trigger === this._cell.id();
	});

	ngOnChanges(changes: SimpleChanges<BrnMenuTrigger>): void {
		if (changes.id === undefined || changes.id.firstChange) return;
		this._cell.rename(toBrnTriggerId(this.id() ?? this._generatedId));
	}

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), toBrnTriggerId(this.id() ?? this._generatedId));
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	protected onPointerDown(event: PointerEvent): void {
		this._cell.pressedWith(brnMenuPressInput(event));
	}

	protected onClick(event: MouseEvent): void {
		const input = event.detail === 0 ? 'keyboard' : this._cell.lastInput();
		this._press(input, input === 'keyboard' ? 'first' : 'none', 'activate', event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (this._disabled()) return;
		const rtl = brnTextDirectionOf(this._element) === 'rtl';
		const edge = brnMenuTriggerOpenEdge(event.key, {
			orientation: this._menu.orientation(),
			side: brnPhysicalSide(this._popover.api.settings.side(), rtl),
			rtl,
		});
		if (edge !== null) {
			event.preventDefault();
			if (this._popover.isOpen()) this._menu.send({ type: 'key-moved', move: edge, entries: this._menu.entries() });
			else this._press('keyboard', edge, 'list-navigation', event);
			return;
		}
		if (this._native || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		this._press('keyboard', 'first', 'activate', event);
	}

	private _press(input: BrnPressInput, highlight: BrnMenuPending, action: BrnPressAction, cause: Event): void {
		const trigger = this._cell.id();
		if (trigger === null || this._disabled()) return;
		const wasOpen = this._popover.isOpen();
		const decision = this._popover.send({ type: 'trigger-press', trigger, input, action }, cause);
		if (wasOpen || decision.kind !== 'granted' || !decision.change.open) return;
		this._menu.send({ type: 'opening', highlight, direction: brnTextDirectionOf(this._element) });
	}
}
