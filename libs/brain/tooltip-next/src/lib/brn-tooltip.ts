import { DOCUMENT } from '@angular/common';
import {
	DestroyRef,
	Directive,
	NgZone,
	type OnChanges,
	type SimpleChanges,
	booleanAttribute,
	computed,
	forwardRef,
	inject,
	input,
	signal,
} from '@angular/core';
import { brnOptionalBoolean } from '@spartan-ng/brain/core';
import {
	BRN_POPOVER_ANCHOR_SOURCE,
	type BrnAnchor,
	type BrnDismissReason,
	type BrnHoverVia,
	BrnPopover,
	type BrnPopoverAnchorSource,
	type BrnPopoverAnnouncement,
	type BrnTriggerId,
	brnDragOutsidePress,
	injectBrnPopover,
	provideBrnPopoverConfigLayer,
	provideBrnPopoverInstantRule,
} from '@spartan-ng/brain/popover-next';
import { type BrnTooltipCursorAxis, brnTooltipCursorAnchor } from './brn-tooltip-cursor';
import { brnTooltipFollowsHover, brnTooltipInstant, brnTooltipOpenedVia } from './brn-tooltip-model';
import { brnRejectTooltipText } from './brn-tooltip-reject-text';
import { type BrnTooltipTriggerRef, brnTooltipTriggerAt } from './brn-tooltip-trigger-registry';
import { BrnTooltipGroup, type BrnTooltipGroupMember, injectBrnTooltipSettings } from './brn-tooltip.token';
import {
	type BrnTooltipCursorCommand,
	type BrnTooltipCursorEvent,
	brnTooltipCursorOff,
	brnTooltipCursorPoint,
	nextBrnTooltipCursorState,
} from './model/brn-tooltip-cursor-model';

const TOOLTIPS = new WeakMap<object, BrnTooltip>();

export function brnTooltipOf(popover: object | null | undefined): BrnTooltip | null {
	return (popover ? TOOLTIPS.get(popover) : undefined) ?? null;
}

@Directive({
	selector: '[brnTooltip],brn-tooltip',
	exportAs: 'brnTooltip',
	providers: [
		provideBrnPopoverInstantRule('hover-popup'),
		provideBrnPopoverConfigLayer(() => ({ set: {}, defaults: { side: 'top', fallbackAxisSide: 'end' } })),
		{ provide: BRN_POPOVER_ANCHOR_SOURCE, useExisting: forwardRef(() => BrnTooltip) },
	],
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
export class BrnTooltip implements OnChanges, BrnTooltipGroupMember, BrnPopoverAnchorSource {
	public readonly brnTooltip = input<'', ''>('', {
		transform: brnRejectTooltipText({ root: 'brnTooltip', content: 'brnTooltipPopup' }),
	});
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly disableHoverablePopup = input<boolean | undefined, unknown>(undefined, {
		transform: brnOptionalBoolean,
	});

	public readonly settings = injectBrnTooltipSettings(this);
	public readonly trackCursorAxis = input<BrnTooltipCursorAxis>('none');

	private readonly _popover = inject(BrnPopover);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _group = inject(BrnTooltipGroup, { optional: true });
	private readonly _document = inject(DOCUMENT);
	private readonly _zone = inject(NgZone);
	private readonly _cursor = signal(brnTooltipCursorOff<Element>());
	private readonly _cursorAnchor = computed(() => {
		const axis = this.trackCursorAxis();
		const point = brnTooltipCursorPoint(this._cursor());
		return axis === 'none' || point === null ? null : brnTooltipCursorAnchor(point.element, axis, point.x, point.y);
	});

	public readonly api = injectBrnPopover();
	public readonly isOpen = this._popover.isOpen;
	public readonly instant = computed(() => brnTooltipInstant(this._popover.api.state()));
	public readonly dataInstant = computed(() =>
		this.trackCursorAxis() === 'none' ? this.instant() : 'tracking-cursor',
	);
	public readonly inert = computed(() => this.trackCursorAxis() === 'both' || this.settings.disableHoverablePopup());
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
			outsidePress: brnDragOutsidePress,
			closeOnFocusOut: () => false,
			programPinReleasedBy: () => 'any-leave',
			opensByDefault: () => !this.disabled(),
			ownerRemoved: () => 'close',
			unlistedTriggerPress: () => 'ignored',
			focusLeaveElsewhere: () => 'dismisses',
			nestedHover: () => 'not-waited-for',
			announces: () => true,
			announced: (announcement) => {
				this._announced(announcement);
			},
		});
		this._destroyRef.onDestroy(() => {
			this._document.removeEventListener('pointermove', this._followCursor);
		});
	}

	private readonly _followCursor = (event: PointerEvent) => {
		const content = this._popover.parts.content();
		const overPopup = content !== null && event.target instanceof Node && content.contains(event.target);
		const mouse = event.pointerType === 'mouse';
		this._sendCursor({ type: 'pointer-moved', x: event.clientX, y: event.clientY, overPopup, mouse });
	};

	ngOnChanges(changes: SimpleChanges<BrnTooltip>): void {
		if (changes.trackCursorAxis !== undefined) {
			this._sendCursor({ type: 'axis-changed', tracked: this.trackCursorAxis() !== 'none' });
		}
		if (changes.disabled === undefined || changes.disabled.firstChange) return;
		if (this.disabled()) {
			this.closeNow('disabled');
			return;
		}
		for (const trigger of this._triggerRefs()) trigger.tooltipEnabled();
	}

	public closeForSibling(reason: 'sibling-open'): void {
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
		this._sendCursor({ type: 'pointer-on-trigger', point: { element, x: event.clientX, y: event.clientY } });
	}

	private _sendCursor(event: BrnTooltipCursorEvent<Element>): void {
		const step = nextBrnTooltipCursorState(this._cursor(), event);
		this._cursor.set(step.state);
		for (const command of step.commands) this._runCursor(command);
	}

	private _runCursor(command: BrnTooltipCursorCommand): void {
		switch (command.type) {
			case 'listen-pointer': {
				this._zone.runOutsideAngular(() => {
					this._document.addEventListener('pointermove', this._followCursor, { passive: true });
				});
				return;
			}
			case 'stop-listening': {
				this._document.removeEventListener('pointermove', this._followCursor);
				return;
			}
		}
	}

	public positioningAnchor(): BrnAnchor | null {
		return this._cursorAnchor();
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
		if (!this._destroyRef.destroyed) this._popover.hover.triggerLeftNow(trigger, 'none');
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
				this._cursorOpened();
				this._group?.send({ type: 'member-opened', member: this, by: announcement.by });
				return;
			}
			case 'announce-closed': {
				this._sendCursor({ type: 'close-started' });
				for (const trigger of this._triggerRefs()) trigger.tooltipClosed();
				this._group?.send({
					type: announcement.cause === 'owner-removed' ? 'member-orphaned' : 'member-closed',
					member: this,
				});
				return;
			}
			case 'announce-hidden': {
				this._sendCursor({ type: 'closed', kept: this._popover.mounted() });
				this._group?.send({ type: 'member-hidden', member: this });
				return;
			}
			case 'announce-positioned': {
				return;
			}
		}
	}

	private _cursorOpened(): void {
		const via = brnTooltipOpenedVia(this._popover.api.state());
		const element = this._popover.parts.triggerElement(this.activeTrigger());
		if (via !== null) this._sendCursor({ type: 'opened', via, element });
	}

	public closeNow(reason: BrnDismissReason): void {
		if (!this._destroyRef.destroyed) this._popover.send({ type: 'dismiss', reason });
	}
}
