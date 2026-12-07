import {
	Directive,
	ElementRef,
	Injector,
	type OnDestroy,
	type OnInit,
	booleanAttribute,
	computed,
	inject,
	input,
	signal,
} from '@angular/core';
import type { BrnPointerType } from '@spartan-ng/brain/core';
import { BrnPopoverIds, type BrnTriggerId } from '@spartan-ng/brain/popover-next';
import { type BrnMenuTriggerEntry, brnPointerInput, brnRegisterMenuTrigger } from './brn-menu-registration';
import { BrnMenuState } from './brn-menu-state';

@Directive({
	selector: '[brnMenuTrigger]',
	exportAs: 'brnMenuTrigger',
	host: {
		'[id]': 'triggerId()',
		'aria-haspopup': 'menu',
		'[attr.aria-expanded]': '_active()',
		'[attr.aria-controls]': '_active() ? _menu.popover.contentId() : null',
		'[attr.data-popup-open]': '_active() ? "" : null',
		'[attr.aria-disabled]': 'disabled() && !_native ? "true" : null',
		'[attr.disabled]': 'disabled() && _native ? "" : null',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'[attr.role]': '_native ? null : "button"',
		'[attr.type]': '_type',
		'[attr.tabindex]': '_native ? null : disabled() ? "-1" : "0"',
		'(pointerdown)': 'onPointerDown($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnMenuTrigger implements OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _menu = inject(BrnMenuState);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _injector = inject(Injector);
	private readonly _generatedId = inject(BrnPopoverIds).next('menu-trigger');
	private readonly _registered = signal<BrnTriggerId | null>(null);
	private _entry: BrnMenuTriggerEntry | null = null;
	private _lastPointer: BrnPointerType = 'mouse';

	protected readonly _native = this._element instanceof HTMLButtonElement;
	protected readonly _type = this._native && !this._element.hasAttribute('type') ? 'button' : null;
	public readonly triggerId = computed(() => this._registered() ?? this.id() ?? this._generatedId);
	protected readonly _active = computed(() => {
		const state = this._menu.popover.api.state();
		return state.kind === 'open' && state.owner.trigger === this._registered();
	});

	ngOnInit(): void {
		this._entry = brnRegisterMenuTrigger(this._menu.popover, this._element, this.triggerId(), () => this.disabled());
		this._registered.set(this._entry.id);
	}

	ngOnDestroy(): void {
		this._entry?.unregister();
	}

	protected onPointerDown(event: PointerEvent): void {
		this._lastPointer = brnPointerInput(event);
	}

	protected onClick(event: MouseEvent): void {
		if (event.detail === 0) this._press('keyboard', 'first');
		else this._press(this._lastPointer, null);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (this.disabled()) return;
		const vertical = this._menu.orientation() === 'vertical';
		const opensFirst = event.key === (vertical ? 'ArrowDown' : this._inlineKey('next'));
		const opensLast = event.key === (vertical ? 'ArrowUp' : this._inlineKey('previous'));
		if (opensFirst || opensLast) {
			event.preventDefault();
			if (this._menu.popover.isOpen()) this._menu.move(opensFirst ? 'first' : 'last');
			else this._press('keyboard', opensFirst ? 'first' : 'last');
			return;
		}
		if (this._native || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		this._press('keyboard', 'first');
	}

	private _inlineKey(move: 'next' | 'previous'): string {
		const rtl = getComputedStyle(this._element).direction === 'rtl';
		return (move === 'next') === rtl ? 'ArrowLeft' : 'ArrowRight';
	}

	private _press(input: BrnPointerType | 'keyboard', highlight: 'first' | 'last' | null): void {
		const trigger = this._registered();
		if (trigger === null || this.disabled()) return;
		this._menu.highlightOnOpen(this._menu.popover.isOpen() ? null : highlight);
		this._menu.readDirection();
		this._menu.popover.send({ type: 'trigger-press', trigger, input });
		this._menu.highlightAfterRender(this._injector);
	}
}
