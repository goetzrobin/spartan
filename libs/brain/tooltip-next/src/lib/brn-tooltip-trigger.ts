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
	brnMilliseconds,
	BrnPopover,
	type BrnPopoverHandle,
	BrnPopoverIds,
	type BrnTriggerId,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnTooltip } from './brn-tooltip';
import { BrnTooltipGroup, injectBrnTooltipConfig } from './brn-tooltip.token';

@Directive({
	selector: '[brnTooltipTrigger]',
	exportAs: 'brnTooltipTrigger',
	host: {
		'[id]': 'triggerId()',
		'[attr.aria-describedby]': '_active() ? _describedBy() : null',
		'[attr.data-popup-open]': '_active() ? "" : null',
		'[attr.data-trigger-disabled]': '_disabled() ? "" : null',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
		'(pointerdown)': 'onPress()',
		'(click)': 'onPress()',
		'(focus)': 'onFocus()',
		'(blur)': 'onBlur()',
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
	private readonly _tooltip = inject(BrnTooltip, { optional: true });
	private readonly _group = inject(BrnTooltipGroup);
	private readonly _owner = signal<BrnPopoverHandle<Payload> | BrnPopoverHandle | null>(null);
	private readonly _popover = computed(() => this._owner()?.target() ?? null);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('trigger');
	private readonly _registered = signal<BrnTriggerId | null>(null);
	private _unregister: (() => void) | null = null;
	private readonly _entry = {
		element: this._element,
		disabled: () => this._disabled(),
		payload: () => this.payload(),
	};

	public readonly triggerId = computed(() => this._registered() ?? this.id() ?? this._generatedId);
	protected readonly _disabled = computed(() => this.disabled() || this._tooltip?.disabled() === true);
	protected readonly _describedBy = computed(() => this._popover()?.contentId() ?? null);
	protected readonly _active = computed(() => {
		const state = this._popover()?.api.state();
		return state?.kind === 'open' && state.owner.trigger === this._registered();
	});

	ngOnChanges(changes: SimpleChanges<BrnTooltipTrigger<Payload>>): void {
		if (changes.handle !== undefined && !changes.handle.firstChange) {
			throw new Error("BrnTooltip: a trigger's handle cannot change once it is set.");
		}
		if (changes.disabled !== undefined && this.disabled() && this._active()) this._leave(0);
		const from = this._registered();
		const owner = this._owner();
		if (changes.id === undefined || changes.id.firstChange || from === null || owner === null) return;
		const to = toBrnTriggerId(this.id() ?? this._generatedId);
		this._unregister = owner.renameTrigger(from, to, this._entry);
		this._registered.set(to);
	}

	ngOnInit(): void {
		const owner = this.handle() ?? this._parent?.owner();
		if (owner === undefined) {
			throw new Error(
				'BrnTooltip: brnTooltipTrigger must be placed inside an element with brnTooltip, or given a handle.',
			);
		}
		const id = toBrnTriggerId(this.id() ?? this._generatedId);
		this._owner.set(owner);
		this._registered.set(id);
		this._unregister = owner.registerTrigger(id, this._entry);
	}

	ngOnDestroy(): void {
		if (this._active()) this._leave(0);
		this._unregister?.();
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType !== 'mouse') return;
		const delay = this._group.warm(this._config.timeout) ? 0 : (this.delay() ?? this._config.delay);
		this._enter(delay);
	}

	protected onPointerMove(event: PointerEvent): void {
		const trigger = this._registered();
		if (trigger === null || event.pointerType !== 'mouse') return;
		this._popover()?.hover.triggerMoved(trigger, this.delay() ?? this._config.delay);
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType === 'mouse') this._popover()?.hover.triggerLeft(this._element, event);
	}

	protected onPress(): void {
		if (this.closeOnClick()) this._leave(0);
	}

	protected onFocus(): void {
		if (this._element.matches(':focus-visible')) this._enter(0, true);
	}

	protected onBlur(): void {
		this._leave(0);
	}

	private _enter(delay: number, focus = false): void {
		const trigger = this._registered();
		if (trigger === null || this._disabled()) return;
		this._popover()?.hover.triggerEntered(trigger, delay, this.closeDelay() ?? this._config.closeDelay, focus);
	}

	private _leave(closeDelay: number): void {
		this._popover()?.send({ type: 'hover-leave', closeDelay });
	}
}
