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
import { brnFocusStaysInside } from '@spartan-ng/brain/core';
import {
	type BrnHoverVia,
	brnInlinePopup,
	brnOptionalMilliseconds,
	BrnPopover,
	type BrnPopoverHandle,
	BrnPopoverIds,
	brnRegisteredId,
	brnRegisteredOwner,
	type BrnTriggerPress,
	type BrnTriggerRegistration,
	brnUnregister,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { injectBrnHoverCardConfig } from './brn-hover-card-config';

@Directive({
	selector: '[brnHoverCardTrigger]',
	exportAs: 'brnHoverCardTrigger',
	host: {
		'[id]': 'triggerId()',
		'[attr.data-popup-open]': '_active() ? "" : null',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
		'(focusin)': 'onFocusIn($event)',
		'(focusout)': 'onFocusOut($event)',
	},
})
export class BrnHoverCardTrigger<Payload = unknown> implements OnChanges, OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	private readonly _config = injectBrnHoverCardConfig();
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly delay = input<number | undefined, unknown>(undefined, {
		transform: brnOptionalMilliseconds('delay'),
	});
	public readonly closeDelay = input<number | undefined, unknown>(undefined, {
		transform: brnOptionalMilliseconds('closeDelay'),
	});
	public readonly settings = {
		delay: computed(() => this.delay() ?? this._config.delay),
		closeDelay: computed(() => this.closeDelay() ?? this._config.closeDelay),
	};
	public readonly handle = input<BrnPopoverHandle<Payload> | undefined>(undefined);
	public readonly payload = input<Payload | undefined>(undefined);

	private readonly _parent = inject(BrnPopover, { optional: true });
	private readonly _registration = signal<BrnTriggerRegistration<Payload>>({ kind: 'unregistered' });
	private readonly _owner = computed(() => brnRegisteredOwner(this._registration()));
	private readonly _registered = computed(() => brnRegisteredId(this._registration()));
	private readonly _popover = computed(() => this._owner()?.target() ?? null);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('trigger');
	private _keptFocus = false;
	private readonly _entry = {
		element: this._element,
		disabled: () => this.disabled(),
		payload: () => this.payload(),
		closeDelay: () => this.settings.closeDelay(),
		press: (): BrnTriggerPress => 'toggles',
	};

	public readonly triggerId = computed(() => this._registered() ?? this.id() ?? this._generatedId);
	protected readonly _active = computed(() => {
		const state = this._popover()?.api.state();
		return state?.kind === 'open' && state.owner.trigger === this._registered();
	});

	ngOnChanges(changes: SimpleChanges<BrnHoverCardTrigger<Payload>>): void {
		if (changes.handle !== undefined && !changes.handle.firstChange) {
			throw new Error(
				"BrnHoverCard: a trigger's handle cannot change once it is set. " +
					'The trigger stays registered with the hover card of its first handle. ' +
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
				if (changes.disabled !== undefined && this.disabled()) {
					this._popover()?.hover.triggerDisabled(registration.id);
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
				'BrnHoverCard: brnHoverCardTrigger must be placed inside an element with brnHoverCard, or given a handle. ' +
					'A trigger opens the hover card of its parent or of its handle. ' +
					'Fix: wrap it in an element with `brnHoverCard`, or set its `handle`.',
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
		const trigger = this._registered();
		const owner = this._owner();
		if (trigger !== null && owner !== null && this._active()) {
			queueMicrotask(() => {
				if (!owner.triggers().has(trigger)) owner.target()?.send({ type: 'owner-gone', trigger }, null);
			});
		}
		brnUnregister(this._registration());
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType !== 'mouse') return;
		this._aim(event);
		this._enter('hover');
	}

	protected onPointerMove(event: PointerEvent): void {
		const trigger = this._registered();
		if (trigger === null || event.pointerType !== 'mouse') return;
		this._aim(event);
		this._popover()?.hover.triggerMoved(trigger, this.settings.delay());
	}

	protected onPointerLeave(event: PointerEvent): void {
		const trigger = this._registered();
		if (trigger !== null && event.pointerType === 'mouse')
			this._popover()?.hover.triggerLeft(trigger, this._element, event);
	}

	protected onFocusIn(event: FocusEvent): void {
		const returned = this._keptFocus;
		this._keptFocus = false;
		if (returned || this._holds(event.relatedTarget)) return;
		this._popover()?.parts.inline.triggerFocused();
		if (event.target instanceof Element && event.target.matches(':focus-visible')) this._enter('focus');
	}

	protected onFocusOut(event: FocusEvent): void {
		const popover = this._popover();
		if (this._holds(event.relatedTarget)) return;
		this._keptFocus = this._element.contains(this._element.ownerDocument.activeElement);
		if (popover === null) return;
		const content = this._element.ownerDocument.getElementById(popover.contentId());
		if (content !== null && brnFocusStaysInside(content, event)) return;
		const trigger = this._registered();
		if (trigger !== null) popover.hover.triggerBlurred(trigger, 'close-delay', event.relatedTarget);
	}

	private _aim(event: PointerEvent): void {
		const trigger = this._registered();
		const popover = this._popover();
		if (trigger === null || popover === null) return;
		popover.parts.inline.pointerOnTrigger(
			trigger,
			this._element,
			event.clientX,
			event.clientY,
			brnInlinePopup(popover.api.state()),
		);
	}

	private _holds(target: EventTarget | null): boolean {
		return target instanceof Node && this._element.contains(target);
	}

	private _enter(via: BrnHoverVia): void {
		const trigger = this._registered();
		if (trigger !== null && !this.disabled())
			this._popover()?.hover.triggerEntered(trigger, this.settings.delay(), via, false);
	}
}
