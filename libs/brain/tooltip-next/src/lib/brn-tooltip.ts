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
import {
	type BrnDismissReason,
	type BrnHoverVia,
	BrnPopover,
	type BrnTriggerId,
	injectBrnPopover,
} from '@spartan-ng/brain/popover-next';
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
	private _request: { reason: BrnTooltipReason; warm: boolean } | null = null;
	private _focusKeeper: BrnTriggerId | null = null;
	private readonly _subscriptions = [
		this._popover.openChangeDetails.subscribe((details) => {
			this._request = { reason: details.reason, warm: details.reason === 'trigger-hover' && this._groupWarm() };
			this.openChangeDetails.emit({
				open: details.open,
				reason: details.reason,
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
			if (open) this._group?.send({ type: 'member-opened' });
			if (open && (request?.reason === 'trigger-hover' || request?.reason === 'trigger-focus')) {
				this._group?.opened(this);
			}
			if (!open) {
				this._focusKeeper = null;
				this._group?.send({ type: 'member-closed', timeout: this._config.timeout });
			}
			this.openChange.emit(open);
		}),
		this._popover.openChangeComplete.subscribe((open) => {
			this.openChangeComplete.emit(open);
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
		this._popover.behavior.use({
			closeOnFocusOut: () => false,
			hoverReleasesProgramPin: () => true,
			groupWarm: () => this._groupWarm(),
		});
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
		if (this.disabled() && this._popover.defaultOpen()) this._popover.send({ type: 'program-close' });
	}

	ngOnDestroy(): void {
		for (const subscription of this._subscriptions) subscription.unsubscribe();
		this._leaveGroup?.();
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

	public enter(trigger: BrnTriggerId, delay: number, closeDelay: number, via: BrnHoverVia): void {
		this._popover.hover.triggerEntered(trigger, delay, closeDelay, via);
	}

	public leaveTrigger(trigger: BrnTriggerId, element: HTMLElement, event: PointerEvent, closeDelay: number): void {
		if (this.inert()) this._popover.hover.triggerLeftNow(trigger, closeDelay);
		else this._popover.hover.triggerLeft(trigger, element, event, closeDelay);
	}

	public enterContent(): void {
		if (!this.inert()) this._popover.hover.popupEntered();
	}

	public leaveContent(event: PointerEvent): void {
		if (this.keptByFocus() || this.inert()) return;
		this._popover.hover.popupLeft(this._popover.parts.triggerElement(this.activeTrigger()), event);
	}

	public cancelPending(trigger: BrnTriggerId): void {
		const state = this._popover.api.state();
		if (!this._destroyRef.destroyed && state.kind === 'closed' && state.pendingOpen?.trigger === trigger) {
			this._popover.hover.triggerLeftNow(trigger, 0);
		}
	}

	private _groupWarm(): boolean {
		return this._config.timeout > 0 && this._group?.warm() === true;
	}

	public closeNow(reason: BrnDismissReason): void {
		if (!this._destroyRef.destroyed) this._popover.send({ type: 'dismiss', reason });
	}
}
