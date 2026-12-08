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
	type BrnTriggerId,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { injectBrnHoverCardConfig } from './brn-hover-card-config';

type BrnHoverCardRegistration<Payload> =
	| { readonly kind: 'unregistered'; readonly owner: null; readonly id: null }
	| {
			readonly kind: 'registered';
			readonly owner: BrnPopoverHandle<Payload> | BrnPopoverHandle;
			readonly id: BrnTriggerId;
	  };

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
	public readonly delay = input<number, unknown>(this._config.delay, {
		transform: brnMilliseconds('delay', this._config.delay),
	});
	public readonly closeDelay = input<number, unknown>(this._config.closeDelay, {
		transform: brnMilliseconds('closeDelay', this._config.closeDelay),
	});
	public readonly handle = input<BrnPopoverHandle<Payload> | undefined>(undefined);
	public readonly payload = input<Payload | undefined>(undefined);

	private readonly _parent = inject(BrnPopover, { optional: true });
	private readonly _registration = signal<BrnHoverCardRegistration<Payload>>({
		kind: 'unregistered',
		owner: null,
		id: null,
	});
	private readonly _owner = computed(() => this._registration().owner);
	private readonly _registered = computed(() => this._registration().id);
	private readonly _popover = computed(() => this._owner()?.target() ?? null);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('trigger');
	private _unregister: (() => void) | null = null;
	private _keptFocus = false;
	private readonly _entry = {
		element: this._element,
		disabled: () => this.disabled(),
		payload: () => this.payload(),
		closeDelay: () => this.closeDelay(),
		press: (): BrnTriggerPress => 'toggles',
	};

	public readonly triggerId = computed(() => this._registered() ?? this.id() ?? this._generatedId);
	protected readonly _active = computed(() => {
		const state = this._popover()?.api.state();
		return state?.kind === 'open' && state.owner.trigger === this._registered();
	});

	ngOnChanges(changes: SimpleChanges<BrnHoverCardTrigger<Payload>>): void {
		if (changes.handle !== undefined && !changes.handle.firstChange) {
			throw new Error("BrnHoverCard: a trigger's handle cannot change once it is set.");
		}
		const from = this._registered();
		const owner = this._owner();
		if (changes.disabled !== undefined && this.disabled() && from !== null) {
			this._popover()?.hover.triggerDisabled(from);
		}
		if (changes.id === undefined || changes.id.firstChange || from === null || owner === null) return;
		const to = toBrnTriggerId(this.id() ?? this._generatedId);
		this._unregister = owner.renameTrigger(from, to, this._entry);
		this._registration.set({ kind: 'registered', owner, id: to });
	}

	ngOnInit(): void {
		const owner = this.handle() ?? this._parent?.owner();
		if (owner === undefined) {
			throw new Error(
				'BrnHoverCard: brnHoverCardTrigger must be placed inside an element with brnHoverCard, or given a handle.',
			);
		}
		const id = toBrnTriggerId(this.id() ?? this._generatedId);
		this._registration.set({ kind: 'registered', owner, id });
		this._unregister = owner.registerTrigger(id, this._entry);
	}

	ngOnDestroy(): void {
		const trigger = this._registered();
		const owner = this._owner();
		if (trigger !== null && owner !== null && this._active()) {
			queueMicrotask(() => {
				if (!owner.triggers().has(trigger)) owner.target()?.send({ type: 'owner-gone', trigger });
			});
		}
		this._unregister?.();
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType === 'mouse') this._enter('hover');
	}

	protected onPointerMove(event: PointerEvent): void {
		const trigger = this._registered();
		if (trigger === null || event.pointerType !== 'mouse') return;
		this._popover()?.hover.triggerMoved(trigger, this.delay());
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
		if (event.target instanceof Element && event.target.matches(':focus-visible')) this._enter('focus');
	}

	protected onFocusOut(event: FocusEvent): void {
		const popover = this._popover();
		if (this._holds(event.relatedTarget)) return;
		this._keptFocus = this._element.contains(this._element.ownerDocument.activeElement);
		if (popover === null) return;
		const content = this._element.ownerDocument.getElementById(popover.contentId());
		if (event.relatedTarget instanceof Node && content?.contains(event.relatedTarget)) return;
		const trigger = this._registered();
		if (trigger !== null) popover.hover.triggerBlurred(trigger, 'close-delay', event.relatedTarget);
	}

	private _holds(target: EventTarget | null): boolean {
		return target instanceof Node && this._element.contains(target);
	}

	private _enter(via: BrnHoverVia): void {
		const trigger = this._registered();
		if (trigger !== null && !this.disabled()) this._popover()?.hover.triggerEntered(trigger, this.delay(), via, false);
	}
}
