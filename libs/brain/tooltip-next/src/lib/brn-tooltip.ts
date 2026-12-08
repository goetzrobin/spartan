import { DOCUMENT } from '@angular/common';
import {
	DestroyRef,
	Directive,
	NgZone,
	type OnChanges,
	type SimpleChanges,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import {
	type BrnDismissReason,
	type BrnHoverVia,
	BrnPopover,
	type BrnPopoverAnnouncement,
	type BrnTriggerId,
	injectBrnPopover,
} from '@spartan-ng/brain/popover-next';
import { type BrnTooltipCursorAxis, brnTooltipCursorAnchor } from './brn-tooltip-cursor';
import { brnTooltipFollowsHover, brnTooltipInstant } from './brn-tooltip-model';
import { type BrnTooltipTriggerRef, brnTooltipTriggerAt } from './brn-tooltip-trigger-registry';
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
				'sideCollision',
				'alignCollision',
				'fallbackAxisSide',
				'arrowPadding',
				'trackPosition',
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

	public readonly trackCursorAxis = input<BrnTooltipCursorAxis>('none');

	private readonly _popover = inject(BrnPopover);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _group = inject(BrnTooltipGroup, { optional: true });
	private readonly _config = injectBrnTooltipConfig();

	public readonly api = injectBrnPopover({ side: () => 'top', fallbackAxisSide: () => 'end' }, { name: 'BrnTooltip' });
	public readonly isOpen = this._popover.isOpen;
	public readonly instant = computed(() => brnTooltipInstant(this._popover.api.state()));
	public readonly inert = computed(
		() => this.trackCursorAxis() === 'both' || (this.disableHoverablePopup() ?? this._config.disableHoverablePopup),
	);
	public readonly activeTrigger = computed<BrnTriggerId | null>(() => {
		const state = this._popover.api.state();
		if (state.kind !== 'open') return null;
		if (state.owner.trigger !== null) return state.owner.trigger;
		if (state.owner.kind === 'program' && state.owner.removed !== null) return null;
		const [first] = this._popover.owner().triggers().keys();
		return first ?? null;
	});
	private readonly _activeRef = computed(() => {
		const active = this.activeTrigger();
		return active === null ? null : this._triggerRef(active);
	});
	public readonly keptByFocus = computed(() => this._activeRef()?.keepsFocus() === true);
	public readonly openedByHover = computed(() => {
		const state = this._popover.api.state();
		return state.kind === 'open' && brnTooltipFollowsHover(state) && !this.keptByFocus();
	});
	public readonly payload = computed(() => {
		const active = this.activeTrigger();
		return (active === null ? undefined : this._popover.owner().triggers().get(active)?.payload()) ?? null;
	});
	public readonly text = computed(() => this._activeRef()?.text() ?? null);

	constructor() {
		TOOLTIPS.set(this._popover, this);
		this._popover.behavior.use({
			closeOnFocusOut: () => false,
			programPinReleasedBy: () => 'any-leave',
			opensByDefault: () => !this.disabled(),
			mountsKeptAtStart: () => true,
			ownerRemoved: () => 'close',
			unlistedTriggerPress: () => 'ignored',
			focusLeaveElsewhere: () => 'dismisses',
			announces: () => true,
			announced: (announcement) => {
				this._announced(announcement);
			},
		});
		const document = inject(DOCUMENT);
		const followCursor = (event: PointerEvent) => {
			this._followCursor(event);
		};
		inject(NgZone).runOutsideAngular(() => {
			document.addEventListener('pointermove', followCursor, { passive: true });
		});
		this._destroyRef.onDestroy(() => {
			document.removeEventListener('pointermove', followCursor);
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnTooltip>): void {
		if (changes.disabled === undefined || changes.disabled.firstChange) return;
		if (this.disabled()) {
			this.closeNow('disabled');
			return;
		}
		for (const trigger of this._triggerRefs()) trigger.enabled();
	}

	public closeForSibling(reason: 'sibling-opened'): void {
		this.closeNow(reason);
	}

	public enter(trigger: BrnTriggerId, delay: number, via: BrnHoverVia): void {
		this._popover.hover.triggerEntered(trigger, delay, via, this._warm());
	}

	public leaveTrigger(trigger: BrnTriggerId, element: HTMLElement, event: PointerEvent): void {
		if (this.inert()) this._popover.hover.triggerLeftNow(trigger, 'close-delay');
		else this._popover.hover.triggerLeft(trigger, element, event);
	}

	public pointerAt(element: HTMLElement, event: PointerEvent): void {
		const axis = this.trackCursorAxis();
		this._popover.parts.anchor.set(
			axis === 'none' ? null : brnTooltipCursorAnchor(element, axis, event.clientX, event.clientY),
		);
	}

	private _followCursor(event: PointerEvent): void {
		const axis = this.trackCursorAxis();
		const anchor = this._popover.parts.anchor();
		if (axis === 'none' || event.pointerType !== 'mouse' || !this._popover.mounted()) return;
		if (anchor === null || anchor instanceof Element || anchor.contextElement === undefined) return;
		const content = this._popover.parts.content();
		if (content !== null && event.target instanceof Node && content.contains(event.target)) return;
		this._popover.parts.anchor.set(brnTooltipCursorAnchor(anchor.contextElement, axis, event.clientX, event.clientY));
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

	private _triggerRef(trigger: BrnTriggerId): BrnTooltipTriggerRef | null {
		return brnTooltipTriggerAt(this._popover.owner().triggers().get(trigger)?.element);
	}

	private _triggerRefs(): BrnTooltipTriggerRef[] {
		return [...this._popover.owner().triggers().values()].flatMap((entry) => brnTooltipTriggerAt(entry.element) ?? []);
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
				for (const trigger of this._triggerRefs()) trigger.tooltipClosed();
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
