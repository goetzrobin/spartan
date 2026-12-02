import {
	Directive,
	ElementRef,
	type OnDestroy,
	type OnInit,
	booleanAttribute,
	computed,
	inject,
	input,
	numberAttribute,
	signal,
} from '@angular/core';
import { BrnPopover } from './brn-popover';
import { BrnPopoverIds } from './brn-popover-ids';
import { brnPopoverTriggerStatus } from './model/brn-popover-derived';
import { type BrnPopoverInput, type BrnTriggerId, toBrnTriggerId } from './model/brn-popover-model';

function pointerInput(event: PointerEvent): BrnPopoverInput {
	switch (event.pointerType) {
		case 'touch': {
			return 'touch';
		}
		case 'pen': {
			return 'pen';
		}
		default: {
			return 'mouse';
		}
	}
}

@Directive({
	selector: '[brnPopoverTrigger]',
	exportAs: 'brnPopoverTrigger',
	host: {
		'[id]': 'triggerId()',
		'aria-haspopup': 'dialog',
		'[attr.aria-expanded]': '_active()',
		'[attr.data-pressed]': '_status() === "pressed" ? "" : null',
		'[attr.aria-controls]': '_active() ? _popover.contentId() : null',
		'[attr.data-popup-open]': '_active() ? "" : null',
		'[attr.aria-disabled]': 'disabled() ? "true" : null',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'[attr.role]': '_native ? null : "button"',
		'[attr.tabindex]': '_tabIndex()',
		'(pointerdown)': 'onPointerDown($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointerleave)': 'onPointerLeave($event)',
		'(pointermove)': 'onPointerMove($event)',
	},
})
export class BrnPopoverTrigger implements OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly openOnHover = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly delay = input<number, unknown>(300, { transform: numberAttribute });
	public readonly closeDelay = input<number, unknown>(0, { transform: numberAttribute });

	protected readonly _popover = inject(BrnPopover);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('trigger');
	private readonly _registered = signal<BrnTriggerId | null>(null);
	private _lastPointer: BrnPopoverInput = 'mouse';
	private _unregister: (() => void) | null = null;

	protected readonly _native = this._element instanceof HTMLButtonElement;
	private readonly _ownTabIndex = this._element.getAttribute('tabindex');
	protected readonly _tabIndex = computed(() => {
		if (this.disabled() && !this._native) return '-1';
		return this._ownTabIndex ?? (this._native ? null : '0');
	});
	public readonly triggerId = computed(() => this._registered() ?? this.id() ?? this._generatedId);
	protected readonly _status = computed(() => {
		const id = this._registered();
		return id === null ? 'inactive' : brnPopoverTriggerStatus(this._popover.api.state(), id);
	});
	protected readonly _active = computed(() => this._status() !== 'inactive');

	ngOnInit(): void {
		const id = toBrnTriggerId(this.id() ?? this._generatedId);
		this._registered.set(id);
		this._unregister = this._popover.parts.registerTrigger(id, this._element, () => this.disabled());
	}

	ngOnDestroy(): void {
		this._unregister?.();
	}

	protected onPointerDown(event: PointerEvent): void {
		this._lastPointer = pointerInput(event);
	}

	protected onClick(event: MouseEvent): void {
		this._press(event.detail === 0 ? 'keyboard' : this._lastPointer);
	}

	protected onPointerEnter(event: PointerEvent): void {
		const trigger = this._registered();
		if (trigger === null || !this.openOnHover() || event.pointerType !== 'mouse') return;
		this._popover.hover.triggerEntered(trigger, this.delay(), this.closeDelay());
	}

	protected onPointerMove(event: PointerEvent): void {
		const trigger = this._registered();
		if (trigger === null || !this.openOnHover() || event.pointerType !== 'mouse') return;
		this._popover.hover.triggerMoved(trigger, this.delay());
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (!this.openOnHover() || event.pointerType !== 'mouse') return;
		this._popover.hover.triggerLeft(this._element, event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.key === 'Tab') {
			this._tab(event);
			return;
		}
		if (this._native || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		this._press('keyboard');
	}

	private _tab(event: KeyboardEvent): void {
		if (!this._active() || this._status() === 'hovered') return;
		event.preventDefault();
		this._popover.send({ type: 'focus-guard', guard: event.shiftKey ? 'before-trigger' : 'after-trigger' });
	}

	private _press(input: BrnPopoverInput): void {
		const trigger = this._registered();
		if (trigger === null || this.disabled()) return;
		this._popover.send({ type: 'trigger-press', trigger, input });
	}
}
