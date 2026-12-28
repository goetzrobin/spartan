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
import { brnBooleanOrTrue, brnDefaultButtonType, brnOptionalBoolean } from '@spartan-ng/brain/core';
import {
	type BrnGestureRelease,
	brnOptionalMilliseconds,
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
import { brnRunTooltipTriggerCommand, type BrnTooltipTriggerCommandHost } from './brn-tooltip-trigger-commands';
import { brnTooltipTriggerAt, type BrnTooltipTriggerRef, brnTrackTooltipTrigger } from './brn-tooltip-trigger-registry';
import { BrnTooltipFocusOrigin, injectBrnTooltipTriggerSettings } from './brn-tooltip.token';
import {
	brnTooltipTriggerKeepsFocus,
	brnTooltipTriggerLeftTo,
	brnTooltipTriggerOverflowing,
	brnTooltipTriggerText,
} from './model/brn-tooltip-trigger-derived';
import {
	type BrnTooltipTriggerContext,
	type BrnTooltipTriggerEvent,
	brnTooltipTriggerIdle,
	type BrnTooltipTriggerState,
	nextBrnTooltipTriggerState,
} from './model/brn-tooltip-trigger-model';

interface BrnTooltipTriggerCell<Payload> {
	readonly registration: BrnTriggerRegistration<Payload>;
	readonly model: BrnTooltipTriggerState<EventTarget>;
}

@Directive({
	selector: '[brnTooltipTrigger]',
	exportAs: 'brnTooltipTrigger',
	host: {
		'[id]': 'triggerId()',
		'[attr.aria-describedby]': '_active() ? _describedBy() : null',
		'[attr.data-popup-open]': '_active() ? "" : null',
		'[attr.data-trigger-disabled]': 'isDisabled() ? "" : null',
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
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly delay = input<number | undefined, unknown>(undefined, {
		transform: brnOptionalMilliseconds('delay'),
	});
	public readonly closeDelay = input<number | undefined, unknown>(undefined, {
		transform: brnOptionalMilliseconds('closeDelay'),
	});
	public readonly closeOnClick = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly showOnOverflow = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly useTextContent = input<boolean | undefined, unknown>(undefined, {
		transform: brnOptionalBoolean,
	});
	public readonly settings = injectBrnTooltipTriggerSettings(this);
	public readonly handle = input<BrnPopoverHandle<Payload> | undefined>(undefined);
	public readonly payload = input<Payload | undefined>(undefined);

	private readonly _parent = inject(BrnPopover, { optional: true });
	private readonly _origin = inject(BrnTooltipFocusOrigin);
	private readonly _cell = signal<BrnTooltipTriggerCell<Payload>>({
		registration: { kind: 'unregistered' },
		model: brnTooltipTriggerIdle<EventTarget>(),
	});
	private readonly _registration = computed(() => this._cell().registration);
	private readonly _owner = computed(() => brnRegisteredOwner(this._registration()));
	private readonly _registered = computed(() => brnRegisteredId(this._registration()));
	private readonly _popover = computed(() => this._owner()?.target() ?? null);
	private readonly _tooltip = computed(() => brnTooltipOf(this._popover()));
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('trigger');
	private readonly _state = computed(() => this._cell().model);
	private readonly _entry = {
		element: this._element,
		disabled: () => this.isDisabled(),
		payload: () => this.payload(),
		closeDelay: () => this.settings.closeDelay(),
		press: (): BrnTriggerPress => (this.closeOnClick() ? 'closes' : 'ignored'),
		ownerRenamed: () => undefined,
		registeredAs: () => this._registered(),
	};

	public readonly triggerId = computed(() => this._registered() ?? this.id() ?? this._generatedId);
	public readonly isDisabled = computed(() => this.disabled() || this._tooltip()?.disabled() === true);
	protected readonly _describedBy = computed(() => this._popover()?.contentId() ?? null);
	protected readonly _active = computed(() => {
		const active = this._tooltip()?.activeTrigger() ?? null;
		return active !== null && active === this._registered();
	});
	public readonly hasOverflow = computed(() => this.showOnOverflow() && brnTooltipTriggerOverflowing(this._state()));
	public readonly text = computed(() =>
		this.settings.useTextContent() ? brnTooltipTriggerText(this._state()) : undefined,
	);
	public readonly keepsFocus = computed(() => brnTooltipTriggerKeepsFocus(this._state()));
	private readonly _untrack = brnTrackTooltipTrigger(this._element, this);

	constructor() {
		brnDefaultButtonType();
	}

	ngOnChanges(changes: SimpleChanges<BrnTooltipTrigger<Payload>>): void {
		if (changes.handle !== undefined && !changes.handle.firstChange) {
			throw new Error(
				"BrnTooltip: a trigger's handle cannot change once it is set. " +
					'The trigger stays registered with the tooltip of its first handle. ' +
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
				if (changes.disabled !== undefined && !changes.disabled.firstChange) {
					if (!this.disabled()) this._send({ type: 'trigger-enabled' });
					else this._popover()?.hover.triggerDisabled(registration.id);
				}
				if (changes.id === undefined || changes.id.firstChange) return;
				const to = toBrnTriggerId(this.id() ?? this._generatedId);
				this._setRegistration({
					...registration,
					id: to,
					handleRegistration: registration.handleRegistration.rename(to, 'trigger'),
				});
				return;
			}
		}
	}

	ngOnInit(): void {
		const owner = this.handle() ?? this._parent?.owner();
		if (owner === undefined) {
			throw new Error(
				'BrnTooltip: brnTooltipTrigger must be placed inside an element with brnTooltip, or given a handle. ' +
					'A trigger opens the tooltip of its parent or of its handle. ' +
					'Fix: wrap it in an element with `brnTooltip`, or set its `handle`.',
			);
		}
		const id = toBrnTriggerId(this.id() ?? this._generatedId);
		this._setRegistration({
			kind: 'registered',
			owner,
			id,
			handleRegistration: owner.registerTrigger(id, this._entry),
		});
	}

	ngOnDestroy(): void {
		this._untrack();
		brnUnregister(this._registration());
		this._setRegistration({ kind: 'unregistered' });
	}

	public show(): void {
		this._send({ type: 'show-requested' });
	}

	public tooltipEnabled(): void {
		this._send({ type: 'tooltip-enabled' });
	}

	public tooltipClosed(): void {
		this._send({ type: 'tooltip-closed' });
	}

	protected onPointerOver(event: PointerEvent): void {
		if (event.pointerType === 'mouse')
			this._send({ type: 'pointer-over', covered: this._innermost(event.target) !== this });
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType === 'mouse') this._send({ type: 'pointer-entered', pointer: event });
	}

	protected onPointerMove(event: PointerEvent): void {
		if (event.pointerType === 'mouse') this._send({ type: 'pointer-moved', pointer: event });
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType === 'mouse') this._send({ type: 'pointer-left', pointer: event });
	}

	protected onPointerDown(event: PointerEvent): void {
		if (event.button === 0) this._press(brnPressInput(event), 'pending', event);
	}

	protected onClick(event: MouseEvent): void {
		if (event.detail === 0) this._press(brnPressInput(event), 'consumed', event);
	}

	private _press(input: BrnPressInput, release: BrnGestureRelease, cause: Event): void {
		const trigger = this._registered();
		if (trigger !== null)
			this._popover()?.send({ type: 'trigger-press', trigger, input, action: 'activate', release }, cause);
	}

	protected onFocus(): void {
		const visible = this._element.matches(':focus-visible');
		const handedBack = this._origin.handedBack(brnTooltipTriggerLeftTo(this._state()));
		this._send({ type: 'focused', visible, handedBack });
	}

	protected onBlur(event: FocusEvent): void {
		const stillActive = this._element.ownerDocument.activeElement === this._element;
		this._send({ type: 'blurred', to: event.relatedTarget, stillActive });
	}

	private _setRegistration(registration: BrnTriggerRegistration<Payload>): void {
		this._cell.update((cell) => ({ ...cell, registration }));
	}

	private _context(): BrnTooltipTriggerContext {
		return {
			disabled: this.isDisabled(),
			showOnOverflow: this.showOnOverflow(),
			textContent: this.settings.useTextContent() && this.payload() === undefined,
			active: this._active(),
			openedByHover: this._tooltip()?.openedByHover() === true,
			tooltipOpen: this._tooltip()?.isOpen() === true,
		};
	}

	private _send(event: BrnTooltipTriggerEvent<EventTarget, PointerEvent>): void {
		const step = nextBrnTooltipTriggerState(this._state(), event, this._context());
		this._cell.update((cell) => ({ ...cell, model: step.state }));
		const results = step.commands.map((command) => brnRunTooltipTriggerCommand(command, this._commandHost()));
		for (const result of results) if (result !== null) this._send(result);
	}

	private _commandHost(): BrnTooltipTriggerCommandHost {
		return {
			element: this._element,
			trigger: this._registered(),
			tooltip: this._tooltip(),
			popover: this._popover(),
			delay: () => this.settings.delay(),
			open: (trigger) => {
				this._owner()?.open(trigger);
			},
		};
	}

	private _innermost(target: EventTarget | null): BrnTooltipTriggerRef | null {
		let node = target instanceof Element ? target : null;
		while (node !== null) {
			const trigger = brnTooltipTriggerAt(node);
			if (trigger === this || trigger?.isDisabled() === false) return trigger;
			if (node === this._element) return null;
			node = node.parentElement;
		}
		return null;
	}
}
