import {
	booleanAttribute,
	computed,
	Directive,
	ElementRef,
	inject,
	input,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	signal,
	type SimpleChanges,
} from '@angular/core';
import { BrnPopover } from './brn-popover';
import type { BrnHandleRegistration, BrnPopoverHandle } from './brn-popover-handle';
import { BrnPopoverIds } from './brn-popover-ids';
import { brnMilliseconds, brnPressInput } from './brn-popover-inputs';
import { brnPopoverFamilyMessage } from './brn-popover-parent';
import { brnPopoverTriggerStatus } from './model/brn-popover-derived';
import { type BrnPressInput, type BrnTriggerId, type BrnTriggerPress, toBrnTriggerId } from './model/brn-popover-model';

export type BrnTriggerRegistration<Payload> =
	| { readonly kind: 'unregistered' }
	| {
			readonly kind: 'registered';
			readonly owner: BrnPopoverHandle<Payload> | BrnPopoverHandle;
			readonly id: BrnTriggerId;
			readonly handleRegistration: BrnHandleRegistration;
	  };

export function brnRegisteredOwner<Payload>(
	registration: BrnTriggerRegistration<Payload>,
): BrnPopoverHandle<Payload> | BrnPopoverHandle | null {
	switch (registration.kind) {
		case 'unregistered': {
			return null;
		}
		case 'registered': {
			return registration.owner;
		}
	}
}

export function brnUnregister(registration: BrnTriggerRegistration<unknown>): void {
	switch (registration.kind) {
		case 'unregistered': {
			return;
		}
		case 'registered': {
			registration.handleRegistration.unregister();
			return;
		}
	}
}

export function brnRegisteredId(registration: BrnTriggerRegistration<unknown>): BrnTriggerId | null {
	switch (registration.kind) {
		case 'unregistered': {
			return null;
		}
		case 'registered': {
			return registration.id;
		}
	}
}

@Directive({
	selector: '[brnPopoverTrigger]',
	exportAs: 'brnPopoverTrigger',
	host: {
		'[id]': 'triggerId()',
		'aria-haspopup': 'dialog',
		'data-brn-click-trigger': '',
		'[attr.aria-expanded]': '_active()',
		'[attr.data-pressed]': '_status() === "pressed" ? "" : null',
		'[attr.aria-controls]': '_active() ? _controls() : null',
		'[attr.data-popup-open]': '_active() ? "" : null',
		'[attr.disabled]': '_native && disabled() ? "" : null',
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
export class BrnPopoverTrigger<Payload = unknown> implements OnChanges, OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly openOnHover = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly delay = input<number, unknown>(300, { transform: brnMilliseconds('delay', 300) });
	public readonly closeDelay = input<number, unknown>(0, { transform: brnMilliseconds('closeDelay', 0) });
	public readonly handle = input<BrnPopoverHandle<Payload> | undefined>(undefined);
	public readonly payload = input<Payload | undefined>(undefined);

	private readonly _parent = inject(BrnPopover, { optional: true });
	private readonly _orphanMessage = brnPopoverFamilyMessage(
		'BrnPopover: brnPopoverTrigger must be placed inside an element with brnPopover, or given a handle. ' +
			'A trigger opens the popover of its parent or of its handle. ' +
			'Fix: wrap it in an element with `brnPopover`, or set its `handle`.',
	);
	private readonly _registration = signal<BrnTriggerRegistration<Payload>>({ kind: 'unregistered' });
	private readonly _owner = computed(() => brnRegisteredOwner(this._registration()));
	private readonly _registered = computed(() => brnRegisteredId(this._registration()));
	private readonly _popover = computed(() => this._owner()?.target() ?? null);
	protected readonly _controls = computed(() => this._popover()?.contentId() ?? null);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('trigger');
	private _lastPointer: BrnPressInput = 'mouse';
	private readonly _entry = {
		element: this._element,
		disabled: () => this.disabled(),
		payload: () => this.payload(),
		closeDelay: () => this.closeDelay(),
		press: (): BrnTriggerPress => 'toggles',
	};

	protected readonly _native = this._element instanceof HTMLButtonElement;
	private readonly _ownTabIndex = this._element.getAttribute('tabindex');
	protected readonly _tabIndex = computed(() => {
		if (this.disabled() && !this._native) return '-1';
		return this._ownTabIndex ?? (this._native ? null : '0');
	});
	public readonly triggerId = computed(() => this._registered() ?? this.id() ?? this._generatedId);
	protected readonly _status = computed(() => {
		const id = this._registered();
		const popover = this._popover();
		return id === null || popover === null ? 'inactive' : brnPopoverTriggerStatus(popover.api.state(), id);
	});
	protected readonly _active = computed(() => this._status() !== 'inactive');

	ngOnChanges(changes: SimpleChanges<BrnPopoverTrigger<Payload>>): void {
		if (changes.handle !== undefined && !changes.handle.firstChange) {
			throw new Error(
				"BrnPopover: a trigger's handle cannot change once it is set. " +
					'The trigger stays registered with the popover of its first handle. ' +
					'Fix: set `handle` once, and render a new trigger for another handle.',
			);
		}
		const registration = this._registration();
		switch (registration.kind) {
			case 'unregistered': {
				return;
			}
			case 'registered': {
				if (changes.payload !== undefined && !changes.payload.firstChange)
					registration.handleRegistration.payloadChanged();
				if (changes.id === undefined || changes.id.firstChange) return;
				const to = toBrnTriggerId(this.id() ?? this._generatedId);
				this._registration.set({
					...registration,
					id: to,
					handleRegistration: registration.handleRegistration.rename(to),
				});
				return;
			}
		}
	}

	ngOnInit(): void {
		const owner = this.handle() ?? this._parent?.owner();
		if (owner === undefined) {
			throw new Error(this._orphanMessage);
		}
		const id = toBrnTriggerId(this.id() ?? this._generatedId);
		this._registration.set({
			kind: 'registered',
			owner,
			id,
			handleRegistration: owner.registerTrigger(id, this._entry),
		});
	}

	ngOnDestroy(): void {
		brnUnregister(this._registration());
	}

	protected onPointerDown(event: PointerEvent): void {
		this._lastPointer = brnPressInput(event);
	}

	protected onClick(event: MouseEvent): void {
		this._press(event.detail === 0 ? 'keyboard' : this._lastPointer, event);
	}

	protected onPointerEnter(event: PointerEvent): void {
		const trigger = this._registered();
		if (trigger === null || !this.openOnHover() || event.pointerType !== 'mouse') return;
		this._popover()?.hover.triggerEntered(trigger, this.delay(), 'hover', false);
	}

	protected onPointerMove(event: PointerEvent): void {
		const trigger = this._registered();
		if (trigger === null || !this.openOnHover() || event.pointerType !== 'mouse') return;
		this._popover()?.hover.triggerMoved(trigger, this.delay());
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (!this.openOnHover() || event.pointerType !== 'mouse') return;
		const trigger = this._registered();
		if (trigger !== null) this._popover()?.hover.triggerLeft(trigger, this._element, event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.key === 'Tab') {
			this._tab(event);
			return;
		}
		if (this._native || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		this._press('keyboard', event);
	}

	private _tab(event: KeyboardEvent): void {
		if (!this._active() || this._status() === 'hovered') return;
		event.preventDefault();
		this._popover()?.send({ type: 'focus-guard', guard: event.shiftKey ? 'before-trigger' : 'after-trigger' }, event);
	}

	private _press(input: BrnPressInput, cause: Event): void {
		const trigger = this._registered();
		if (trigger === null || this.disabled()) return;
		this._popover()?.send({ type: 'trigger-press', trigger, input, action: 'activate' }, cause);
	}
}
