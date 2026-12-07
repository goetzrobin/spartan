import {
	DestroyRef,
	Directive,
	type OnChanges,
	type OnDestroy,
	type SimpleChanges,
	booleanAttribute,
	computed,
	inject,
	input,
	output,
} from '@angular/core';
import {
	type BrnDismissReason,
	type BrnHoverVia,
	BrnPopover,
	type BrnPopoverState,
	type BrnTriggerId,
	injectBrnPopover,
} from '@spartan-ng/brain/popover-next';
import {
	type BrnTooltipChangeDetails,
	brnTooltipFollowsHover,
	brnTooltipInstant,
	brnTooltipMembership,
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
export class BrnTooltip implements OnChanges, OnDestroy, BrnTooltipGroupMember {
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
	private _focusKeeper: BrnTriggerId | null = null;
	private readonly _subscriptions = [
		this._popover.openChangeDetails.subscribe((details) => {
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
			this.openChange.emit(open);
		}),
		this._popover.openChangeComplete.subscribe((open) => {
			this.openChangeComplete.emit(open);
		}),
	];

	public readonly api = injectBrnPopover({ side: () => 'top' }, { name: 'BrnTooltip' });
	public readonly isOpen = this._popover.isOpen;
	public readonly instant = computed(() => brnTooltipInstant(this._popover.api.state()));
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
			opensByDefault: () => !this.disabled(),
			transitioned: (before, after) => {
				this._transitioned(before, after);
			},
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

	ngOnDestroy(): void {
		for (const subscription of this._subscriptions) subscription.unsubscribe();
	}

	public closeForSibling(reason: 'sibling-opened'): void {
		this.closeNow(reason);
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

	public enter(trigger: BrnTriggerId, delay: number, via: BrnHoverVia): void {
		this._popover.hover.triggerEntered(trigger, delay, via, this._warm());
	}

	public leaveTrigger(trigger: BrnTriggerId, element: HTMLElement, event: PointerEvent, closeDelay: number): void {
		if (this.inert()) this._popover.hover.triggerLeftNow(trigger, closeDelay, 'hover');
		else this._popover.hover.triggerLeft(trigger, element, event, closeDelay);
	}

	public enterContent(): void {
		if (!this.inert()) this._popover.hover.popupEntered();
	}

	public leaveContent(event: PointerEvent): void {
		if (this.keptByFocus() || this.inert()) return;
		const trigger = this.activeTrigger();
		const closeDelay = this._popover.owner().closeDelayOf(trigger);
		this._popover.hover.popupLeft(this._popover.parts.triggerElement(trigger), event, closeDelay);
	}

	public cancelPending(trigger: BrnTriggerId): void {
		const state = this._popover.api.state();
		if (!this._destroyRef.destroyed && state.kind === 'closed' && state.pendingOpen?.trigger === trigger) {
			this._popover.hover.triggerLeftNow(trigger, 0, 'hover');
		}
	}

	private _warm(): boolean {
		return this._config.timeout > 0 && this._group?.warm() === true;
	}

	private _transitioned(before: BrnPopoverState, after: BrnPopoverState): void {
		const membership = brnTooltipMembership(before, after);
		if (membership.closed) this._focusKeeper = null;
		const group = this._group;
		if (group === null) return;
		if (membership.opened !== null) group.send({ type: 'member-opened', member: this, by: membership.opened });
		if (membership.closed) group.send({ type: 'member-closed', member: this, timeout: this._config.timeout });
		if (membership.hidden) group.send({ type: 'member-hidden', member: this });
	}

	public closeNow(reason: BrnDismissReason): void {
		if (!this._destroyRef.destroyed) this._popover.send({ type: 'dismiss', reason });
	}
}
