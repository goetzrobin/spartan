import {
	DestroyRef,
	Directive,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
	booleanAttribute,
	computed,
	inject,
	input,
	output,
	signal,
} from '@angular/core';
import { BrnPopover, type BrnPopoverReason, type BrnTriggerId, injectBrnPopover } from '@spartan-ng/brain/popover-next';
import {
	type BrnTooltipChangeDetails,
	type BrnTooltipInstant,
	type BrnTooltipReason,
	brnTooltipFollowsHover,
	brnTooltipInstantFor,
} from './brn-tooltip-model';
import { BrnTooltipGroup, type BrnTooltipGroupMember, injectBrnTooltipConfig } from './brn-tooltip.token';

const TOOLTIPS = new WeakMap<object, BrnTooltip>();

export function brnTooltipOf(popover: object | null | undefined): BrnTooltip | null {
	return (popover ? TOOLTIPS.get(popover) : undefined) ?? null;
}

@Directive({
	selector: '[brnTooltip],brn-tooltip',
	exportAs: 'brnTooltip',
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: [
				'open',
				'defaultOpen',
				'triggerId',
				'defaultTriggerId',
				'side',
				'align',
				'sideOffset',
				'alignOffset',
				'collisionPadding',
				'keepMounted',
				'scrollBehavior',
				'handle',
				'anchor',
			],
		},
	],
})
export class BrnTooltip implements OnChanges, OnInit, OnDestroy, BrnTooltipGroupMember {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly disableHoverablePopup = input<boolean | undefined, unknown>(undefined, {
		transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
	});

	public readonly openChange = output<boolean>();
	public readonly openChangeDetails = output<BrnTooltipChangeDetails>();
	public readonly openChangeComplete = output<boolean>();

	private readonly _popover = inject(BrnPopover);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _group = inject(BrnTooltipGroup, { optional: true });
	private readonly _config = injectBrnTooltipConfig();
	private readonly _leaveGroup = this._group?.add(this);
	private readonly _instant = signal<BrnTooltipInstant | null>(null);
	private _cause: BrnTooltipReason | null = null;
	private _entered: { reason: BrnTooltipReason; warm: boolean } | null = null;
	private _request: { reason: BrnTooltipReason; warm: boolean } | null = null;
	private _sticky: BrnTooltipReason | null = null;
	private _muted = false;
	private _closeTimer: ReturnType<typeof setTimeout> | null = null;
	private _focusKeeper: BrnTriggerId | null = null;
	private readonly _subscriptions = [
		this._popover.openChangeDetails.subscribe((details) => {
			if (details.reason === 'focus-out' && this._cause === null) {
				details.cancel();
				return;
			}
			const reason = this._reasonOf(details.open, details.reason);
			this._request = { reason, warm: details.open && this._entered?.warm === true };
			if (this._muted) return;
			this.openChangeDetails.emit({
				open: details.open,
				reason,
				trigger: details.trigger ?? this.activeTrigger(),
				cancel: () => {
					details.cancel();
				},
			});
		}),
		this._popover.openChange.subscribe((open) => {
			const request = this._request;
			this._request = null;
			if (request !== null) this._instant.set(brnTooltipInstantFor(open, request.reason, request.warm));
			if (open && (request?.reason === 'trigger-hover' || request?.reason === 'trigger-focus')) {
				this._group?.opened(this);
			}
			if (!open) {
				this._focusKeeper = null;
				this._group?.closed();
			}
			if (!this._muted) this.openChange.emit(open);
		}),
		this._popover.openChangeComplete.subscribe((open) => {
			if (!this._muted) this.openChangeComplete.emit(open);
		}),
	];

	public readonly api = injectBrnPopover({ side: () => 'top' }, { name: 'BrnTooltip' });
	public readonly isOpen = this._popover.isOpen;
	public readonly instant = this._instant.asReadonly();
	public readonly inert = computed(() => this.disableHoverablePopup() ?? this._config.disableHoverablePopup);
	public readonly activeTrigger = computed<BrnTriggerId | null>(() => {
		const state = this._popover.api.state();
		if (state.kind !== 'open') return null;
		if (state.owner.trigger !== null) return state.owner.trigger;
		if (state.owner.kind === 'program' && state.owner.removed !== null) return null;
		const [first] = this._popover.owner().triggers().keys();
		return first ?? null;
	});
	public readonly payload = computed(() => {
		const active = this.activeTrigger();
		return (active === null ? undefined : this._popover.owner().triggers().get(active)?.payload()) ?? null;
	});

	constructor() {
		TOOLTIPS.set(this._popover, this);
	}

	ngOnChanges(changes: SimpleChanges<BrnTooltip>): void {
		if (changes.disabled === undefined || changes.disabled.firstChange) return;
		if (this.disabled()) {
			this.closeNow('disabled');
			return;
		}
		for (const trigger of this._popover.owner().triggers().values()) {
			(trigger as { enabled?: () => void }).enabled?.();
		}
	}

	ngOnInit(): void {
		if (!this.disabled() || !this._popover.defaultOpen()) return;
		queueMicrotask(() => {
			this._muted = true;
			this._popover.send({ type: 'open-input', open: false });
			this._popover.send({ type: 'unmount' });
			this._muted = false;
		});
	}

	ngOnDestroy(): void {
		this._stopCloseTimer();
		for (const subscription of this._subscriptions) subscription.unsubscribe();
		this._leaveGroup?.();
	}

	public warm(timeout: number): boolean {
		return this._group?.warm(timeout) === true;
	}

	public closeForSibling(): void {
		const state = this._popover.api.state();
		if (state.kind === 'closing') this._popover.send({ type: 'unmount' });
		if (state.kind === 'open' && state.owner.kind === 'trigger') this.closeNow('none');
	}

	public keptByFocus(): boolean {
		return this._focusKeeper !== null && this._focusKeeper === this.activeTrigger();
	}

	public keepByFocus(trigger: BrnTriggerId): void {
		this._focusKeeper = trigger;
	}

	public releaseFocus(trigger: BrnTriggerId): void {
		if (this._focusKeeper === trigger) this._focusKeeper = null;
	}

	public openedByHover(): boolean {
		const state = this._popover.api.state();
		return state.kind === 'open' && brnTooltipFollowsHover(state) && !this.keptByFocus();
	}

	public enter(
		trigger: BrnTriggerId,
		delay: number,
		closeDelay: number,
		reason: 'trigger-hover' | 'trigger-focus',
		warm: boolean,
	): void {
		this._stopCloseTimer();
		const state = this._popover.api.state();
		if (state.kind === 'open' && state.owner.trigger === null && this.activeTrigger() === trigger) return;
		if (state.kind === 'closing' && (state.reason !== 'trigger-hover' || state.owner.trigger !== trigger)) {
			this._popover.send({ type: 'unmount' });
		}
		this._entered = { reason, warm };
		this._sticky = null;
		this._popover.hover.triggerEntered(trigger, delay, closeDelay, 'hover');
		if (delay === 0 && this._popover.open() === undefined)
			this._popover.send({ type: 'timer-elapsed', timer: 'hover-open', trigger });
	}

	public leaveTrigger(trigger: BrnTriggerId, element: HTMLElement, event: PointerEvent, closeDelay: number): void {
		const state = this._popover.api.state();
		if (state.kind === 'open' && !brnTooltipFollowsHover(state)) {
			if (this._towards(this._popover.parts.content(), event)) return;
			this._closeAfter(closeDelay);
			return;
		}
		if (this.inert()) this._popover.hover.triggerLeftNow(trigger, closeDelay);
		else this._popover.hover.triggerLeft(trigger, element, event);
	}

	public enterContent(): void {
		if (this.inert()) return;
		this._stopCloseTimer();
		this._popover.hover.popupEntered();
	}

	public leaveContent(event: PointerEvent): void {
		if (this.keptByFocus() || this.inert()) return;
		const trigger = this._popover.parts.triggerElement(this.activeTrigger());
		const state = this._popover.api.state();
		if (state.kind === 'open' && !brnTooltipFollowsHover(state)) {
			if (!this._towards(trigger, event)) this._closeAfter(0);
			return;
		}
		this._popover.hover.popupLeft(trigger, event);
	}

	public cancelPending(trigger: BrnTriggerId): void {
		const state = this._popover.api.state();
		if (!this._destroyRef.destroyed && state.kind === 'closed' && state.pendingOpen?.trigger === trigger) {
			this._popover.send({ type: 'hover-leave', closeDelay: 0, from: { kind: 'trigger', trigger } });
		}
	}

	public closeNow(reason: BrnTooltipReason): void {
		this._stopCloseTimer();
		const state = this._popover.api.state();
		if (state.kind === 'closed' && state.pendingOpen !== null && !this._destroyRef.destroyed) {
			this._popover.send({ type: 'hover-leave', closeDelay: 0, from: { kind: 'popup' } });
		}
		if (state.kind !== 'open' || this._destroyRef.destroyed) return;
		this._cause = reason;
		if (brnTooltipFollowsHover(state)) {
			const controlled = this._popover.open() !== undefined;
			const trigger = state.owner.trigger;
			const leaving = state.mode.kind === 'hovering' && state.mode.phase === 'leaving';
			if (leaving && trigger !== null) this._popover.send({ type: 'hover-enter', trigger, delay: 0, via: 'hover' });
			this._sticky = controlled ? reason : null;
			this._popover.send({ type: 'hover-leave', closeDelay: 0, from: { kind: 'popup' } });
			if (!controlled) this._popover.send({ type: 'timer-elapsed', timer: 'hover-close', trigger: null });
		} else {
			this._popover.send({ type: 'focus-out' });
		}
		this._cause = null;
	}

	private _reasonOf(open: boolean, reason: BrnPopoverReason): BrnTooltipReason {
		if (this._cause !== null) return this._cause;
		if (!open && reason === 'trigger-hover' && this._sticky !== null) return this._sticky;
		return open && reason === 'trigger-hover' ? (this._entered?.reason ?? reason) : reason;
	}

	private _towards(element: HTMLElement | null, event: PointerEvent): boolean {
		if (this.inert()) return false;
		return event.relatedTarget instanceof Node && element?.contains(event.relatedTarget) === true;
	}

	private _closeAfter(closeDelay: number): void {
		this._stopCloseTimer();
		if (closeDelay <= 0) {
			this.closeNow('trigger-hover');
			return;
		}
		this._closeTimer = setTimeout(() => {
			this._closeTimer = null;
			this.closeNow('trigger-hover');
		}, closeDelay);
	}

	private _stopCloseTimer(): void {
		if (this._closeTimer !== null) clearTimeout(this._closeTimer);
		this._closeTimer = null;
	}
}
