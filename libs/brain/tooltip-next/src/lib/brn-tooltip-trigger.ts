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
import {
	type BrnHoverVia,
	brnMilliseconds,
	BrnPopover,
	type BrnPopoverHandle,
	BrnPopoverIds,
	brnPressInput,
	type BrnPressInput,
	brnRegisteredId,
	brnRegisteredOwner,
	type BrnTriggerPress,
	type BrnTriggerRegistration,
	brnUnregister,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { brnTooltipOf } from './brn-tooltip';
import { BrnTooltipFocusOrigin, injectBrnTooltipConfig } from './brn-tooltip.token';

const TRIGGERS = new WeakMap<Element, BrnTooltipTrigger>();

@Directive({
	selector: '[brnTooltipTrigger]',
	exportAs: 'brnTooltipTrigger',
	host: {
		'[id]': 'triggerId()',
		'[attr.aria-describedby]': '_active() ? _describedBy() : null',
		'[attr.data-popup-open]': '_active() ? "" : null',
		'[attr.data-trigger-disabled]': '_disabled() ? "" : null',
		'(pointerover)': 'onPointerOver($event)',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
		'(pointerdown)': 'onPointerDown($event)',
		'(click)': 'onClick($event)',
		'(focus)': 'onFocus()',
		'(blur)': 'onBlur($event)',
	},
})
export class BrnTooltipTrigger<Payload = unknown> implements OnChanges, OnInit, OnDestroy {
	private readonly _config = injectBrnTooltipConfig();

	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly delay = input<number | undefined, unknown>(undefined, {
		transform: (value: unknown) => (value === undefined ? undefined : brnMilliseconds('delay', 600)(value)),
	});
	public readonly closeDelay = input<number | undefined, unknown>(undefined, {
		transform: (value: unknown) => (value === undefined ? undefined : brnMilliseconds('closeDelay', 0)(value)),
	});
	public readonly closeOnClick = input<boolean, unknown>(true, { transform: booleanAttribute });
	public readonly handle = input<BrnPopoverHandle<Payload> | undefined>(undefined);
	public readonly payload = input<Payload | undefined>(undefined);

	private readonly _parent = inject(BrnPopover, { optional: true });
	private readonly _origin = inject(BrnTooltipFocusOrigin);
	private readonly _registration = signal<BrnTriggerRegistration<Payload>>({ kind: 'unregistered' });
	private readonly _owner = computed(() => brnRegisteredOwner(this._registration()));
	private readonly _registered = computed(() => brnRegisteredId(this._registration()));
	private readonly _popover = computed(() => this._owner()?.target() ?? null);
	private readonly _tooltip = computed(() => brnTooltipOf(this._popover()));
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('trigger');
	private _hovering = false;
	private _covered = false;
	private _focusShows = false;
	private _blockFocus = false;
	private _leftTo: EventTarget | null = null;
	private readonly _entry = {
		element: this._element,
		disabled: () => this._disabled(),
		payload: () => this.payload(),
		closeDelay: () => this.closeDelay() ?? this._config.closeDelay,
		press: (): BrnTriggerPress => (this.closeOnClick() ? 'closes' : 'ignored'),
		enabled: () => {
			this._enabled();
		},
	};

	public readonly triggerId = computed(() => this._registered() ?? this.id() ?? this._generatedId);
	protected readonly _disabled = computed(() => this.disabled() || this._tooltip()?.disabled() === true);
	protected readonly _describedBy = computed(() => this._popover()?.contentId() ?? null);
	protected readonly _active = computed(() => {
		const active = this._tooltip()?.activeTrigger() ?? null;
		return active !== null && active === this._registered();
	});

	constructor() {
		TRIGGERS.set(this._element, this as BrnTooltipTrigger);
	}

	ngOnChanges(changes: SimpleChanges<BrnTooltipTrigger<Payload>>): void {
		if (changes.handle !== undefined && !changes.handle.firstChange) {
			throw new Error("BrnTooltip: a trigger's handle cannot change once it is set.");
		}
		const registration = this._registration();
		switch (registration.kind) {
			case 'unregistered': {
				return;
			}
			case 'registered': {
				if (changes.payload !== undefined && !changes.payload.firstChange)
					registration.handleRegistration.payloadChanged();
				if (changes.disabled !== undefined && !changes.disabled.firstChange) {
					if (!this.disabled()) this._enabled();
					else this._popover()?.hover.triggerDisabled(registration.id);
				}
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
			throw new Error(
				'BrnTooltip: brnTooltipTrigger must be placed inside an element with brnTooltip, or given a handle.',
			);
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
		TRIGGERS.delete(this._element);
		const trigger = this._registered();
		const tooltip = this._tooltip();
		if (trigger !== null && tooltip !== null) tooltip.releaseFocus(trigger);
		brnUnregister(this._registration());
	}

	protected onPointerOver(event: PointerEvent): void {
		if (event.pointerType !== 'mouse') return;
		const covered = this._innermost(event.target) !== this;
		if (covered === this._covered) return;
		this._covered = covered;
		if (!covered) {
			if (this._hovering) this._hoverEnter();
			return;
		}
		const trigger = this._registered();
		const tooltip = this._tooltip();
		if (trigger === null || tooltip === null) return;
		tooltip.cancelPending(trigger);
		if (this._active() && tooltip.openedByHover()) this._popover()?.hover.triggerLeftNow(trigger, 'none');
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType !== 'mouse') return;
		this._hovering = true;
		if (!this._covered) this._hoverEnter();
	}

	protected onPointerMove(event: PointerEvent): void {
		const trigger = this._registered();
		if (trigger === null || event.pointerType !== 'mouse' || this._covered || this._disabled()) return;
		this._popover()?.hover.triggerMoved(trigger, this.delay() ?? this._config.delay);
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType !== 'mouse') return;
		this._hovering = false;
		this._covered = false;
		const tooltip = this._tooltip();
		if (tooltip === null || this._disabled()) return;
		if (this._active() && tooltip.keptByFocus()) return;
		const trigger = this._registered();
		if (trigger === null) return;
		tooltip.leaveTrigger(trigger, this._element, event);
	}

	protected onPointerDown(event: PointerEvent): void {
		if (event.button === 0) this._press(brnPressInput(event));
	}

	protected onClick(event: MouseEvent): void {
		if (event.detail === 0) this._press(brnPressInput(event));
	}

	private _press(input: BrnPressInput): void {
		const trigger = this._registered();
		if (trigger !== null) this._popover()?.send({ type: 'trigger-press', trigger, input });
	}

	protected onFocus(): void {
		const leftTo = this._leftTo;
		this._leftTo = null;
		if (this._blockFocus) {
			this._blockFocus = false;
			return;
		}
		if (!this._element.matches(':focus-visible') || this._origin.handedBack(leftTo)) return;
		this._focusShows = true;
		this._enter(0, 'focus');
	}

	protected onBlur(event: FocusEvent): void {
		this._focusShows = false;
		this._leftTo = event.relatedTarget;
		this._blockFocus = this._element.ownerDocument.activeElement === this._element;
		const trigger = this._registered();
		const tooltip = this._tooltip();
		if (trigger === null || tooltip === null) return;
		tooltip.releaseFocus(trigger);
		if (this._disabled() || !this._active()) return;
		this._popover()?.hover.triggerBlurred(trigger, 'none', event.relatedTarget);
	}

	private _innermost(target: EventTarget | null): BrnTooltipTrigger | null {
		let node = target instanceof Element ? target : null;
		while (node !== null) {
			const trigger = TRIGGERS.get(node);
			if (trigger === this || trigger?._disabled() === false) return trigger;
			if (node === this._element) return null;
			node = node.parentElement;
		}
		return null;
	}

	private _enabled(): void {
		if (this._focusShows) this._enter(0, 'focus');
		else if (this._hovering && !this._covered) this._hoverEnter();
	}

	private _hoverEnter(): void {
		this._enter(this.delay() ?? this._config.delay, 'hover');
	}

	private _enter(delay: number, via: BrnHoverVia): void {
		const trigger = this._registered();
		const tooltip = this._tooltip();
		if (trigger === null || tooltip === null || this._disabled()) return;
		if (via === 'focus') tooltip.keepByFocus(trigger);
		tooltip.enter(trigger, delay, via);
	}
}
