import {
	DestroyRef,
	Directive,
	type OnChanges,
	type SimpleChanges,
	booleanAttribute,
	computed,
	inject,
	input,
	signal,
} from '@angular/core';
import {
	type BrnDismissReason,
	type BrnHoverVia,
	BrnPopover,
	type BrnPopoverAnnouncement,
	type BrnTriggerId,
	injectBrnPopover,
} from '@spartan-ng/brain/popover-next';
import { brnTooltipFollowsHover, brnTooltipInstant } from './brn-tooltip-model';
import { brnTooltipTriggerAt } from './brn-tooltip-trigger-registry';
import { BrnTooltipGroup, type BrnTooltipGroupMember, injectBrnTooltipConfig } from './brn-tooltip.token';
import {
	type BrnTooltipFocusEvent,
	brnTooltipKeptBy,
	brnTooltipNotKept,
	nextBrnTooltipFocusState,
} from './model/brn-tooltip-focus-model';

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
				'sideCollision',
				'alignCollision',
				'keepMounted',
				'scrollBehavior',
				'handle',
				'anchor',
			],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
})
export class BrnTooltip implements OnChanges, BrnTooltipGroupMember {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly disableHoverablePopup = input<boolean | undefined, unknown>(undefined, {
		transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
	});

	private readonly _popover = inject(BrnPopover);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _group = inject(BrnTooltipGroup, { optional: true });
	private readonly _config = injectBrnTooltipConfig();
	private readonly _focus = signal(brnTooltipNotKept<BrnTriggerId>());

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
	public readonly keptByFocus = computed(() => brnTooltipKeptBy(this._focus(), this.activeTrigger()));
	public readonly openedByHover = computed(() => {
		const state = this._popover.api.state();
		return state.kind === 'open' && brnTooltipFollowsHover(state) && !this.keptByFocus();
	});
	public readonly payload = computed(() => {
		const active = this.activeTrigger();
		return (active === null ? undefined : this._popover.owner().triggers().get(active)?.payload()) ?? null;
	});
	public readonly text = computed(() => {
		const active = this.activeTrigger();
		const element = active === null ? null : this._popover.owner().triggers().get(active)?.element;
		return brnTooltipTriggerAt(element)?.text() ?? null;
	});

	constructor() {
		TOOLTIPS.set(this._popover, this);
		this._popover.behavior.use({
			closeOnFocusOut: () => false,
			programPinReleasedBy: () => 'any-leave',
			opensByDefault: () => !this.disabled(),
			ownerRemoved: () => 'close',
			unlistedTriggerPress: () => 'ignored',
			focusLeaveElsewhere: () => 'dismisses',
			announces: () => true,
			announced: (announcement) => {
				this._announced(announcement);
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

	public closeForSibling(reason: 'sibling-opened'): void {
		this.closeNow(reason);
	}

	public releaseFocus(trigger: BrnTriggerId): void {
		this._focused({ type: 'focus-left', trigger });
	}

	public enter(trigger: BrnTriggerId, delay: number, via: BrnHoverVia): void {
		if (via === 'focus') this._focused({ type: 'focus-entered', trigger });
		this._popover.hover.triggerEntered(trigger, delay, via, this._warm());
	}

	public leaveTrigger(trigger: BrnTriggerId, element: HTMLElement, event: PointerEvent): void {
		if (this.inert()) this._popover.hover.triggerLeftNow(trigger, 'close-delay');
		else this._popover.hover.triggerLeft(trigger, element, event);
	}

	public enterContent(): void {
		if (!this.inert()) this._popover.hover.popupEntered();
	}

	public leaveContent(event: PointerEvent): void {
		if (this.keptByFocus() || this.inert()) return;
		const trigger = this.activeTrigger();
		this._popover.hover.popupLeft(this._popover.parts.triggerElement(trigger), event);
	}

	public cancelPending(trigger: BrnTriggerId): void {
		const state = this._popover.api.state();
		if (!this._destroyRef.destroyed && state.kind !== 'open') {
			this._popover.hover.triggerLeftNow(trigger, 'none');
		}
	}

	private _focused(event: BrnTooltipFocusEvent<BrnTriggerId>): void {
		this._focus.update((state) => nextBrnTooltipFocusState(state, event));
	}

	private _warm(): boolean {
		return this._group?.warm() === true;
	}

	private _announced(announcement: BrnPopoverAnnouncement): void {
		switch (announcement.type) {
			case 'announce-opened': {
				this._group?.send({ type: 'member-opened', member: this, by: announcement.by });
				return;
			}
			case 'announce-closed': {
				this._focused({ type: 'tooltip-closed' });
				this._group?.send({ type: 'member-closed', member: this });
				return;
			}
			case 'announce-hidden': {
				this._group?.send({ type: 'member-hidden', member: this });
				return;
			}
		}
	}

	public closeNow(reason: BrnDismissReason): void {
		if (!this._destroyRef.destroyed) this._popover.send({ type: 'dismiss', reason });
	}
}
