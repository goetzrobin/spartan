import { DestroyRef, Injectable, Injector, NgZone, type Provider, computed, inject, untracked } from '@angular/core';
import { type BrnPressInput, BrnTimeExecutor, brnMs, brnProgram, brnPx } from '@spartan-ng/brain/core';
import { BRN_FORM_CONTROL } from '@spartan-ng/brain/form-control-next';
import {
	BrnPopover,
	type BrnPopoverAnnouncement,
	brnPopoverPlacedBy,
	brnSloppyOutsidePress,
} from '@spartan-ng/brain/popover-next';
import { BRN_SELECT_FILTER } from './brn-select-filter-token';
import {
	brnSelectSerializedFilled,
	brnSelectStringLabel,
	brnSelectStringValue,
	brnSelectValues,
} from './brn-select-labels';
import { BRN_SELECT_OPTIONS, BRN_SELECT_TYPEAHEAD_RESET_MS, type BrnSelectOptions } from './brn-select-options';
import { brnSelectEntryOf, brnSelectFollows, brnSelectScroller } from './brn-select-run-dom';
import {
	type BrnSelectItemRef,
	type BrnSelectListHandle,
	type BrnSelectProgramCommand,
	type BrnSelectProgramEvent,
	type BrnSelectProgramState,
	type BrnSelectRunTarget,
	type BrnSelectTimeCommand,
	brnRunSelectCommand,
	brnSelectTimeEnded,
} from './brn-select-runner';
import {
	brnSelectArrowVisible,
	brnSelectEntries,
	brnSelectHidesListScrollbar,
	brnSelectHighlightedKey,
	brnSelectItemDisabled,
	brnSelectItemSelected,
	brnSelectKeepsItemsMounted,
	brnSelectLabelled,
	brnSelectListOf,
	brnSelectOwnsPlacement,
	brnSelectPlacementClaim,
	brnSelectShowsPlaceholder,
	brnSelectTriggerFocus,
} from './model/brn-select-derived';
import { brnSelectFocusVisibleKey, brnSelectTabbableKey } from './model/brn-select-highlight';
import {
	type BrnSelectListSource,
	brnSelectListId,
	brnSelectListSourceOf,
	brnSelectListboxPart,
} from './model/brn-select-list-part';
import {
	BRN_SELECT_IGNORED,
	type BrnSelectContext,
	type BrnSelectResult,
	type BrnSelectScrollDirection,
	brnInitialSelectState,
} from './model/brn-select-model';
import {
	brnSelectInputHighlighted,
	brnSelectItemShown,
	brnSelectNothingMatches,
	brnSelectQuery,
} from './model/brn-select-query';
import { nextBrnSelectState } from './model/brn-select-steps';

export { BRN_SELECT_OPTIONS, BRN_SELECT_TYPEAHEAD_RESET_MS, type BrnSelectOptions } from './brn-select-options';

type Item = BrnSelectItemRef;
type State = BrnSelectProgramState;
type Event = BrnSelectProgramEvent;

@Injectable()
export class BrnSelectStore {
	public readonly popover = inject(BrnPopover);
	public readonly control = inject(BRN_FORM_CONTROL);
	private readonly _options = inject(BRN_SELECT_OPTIONS);
	public readonly filter = inject(BRN_SELECT_FILTER, { optional: true, skipSelf: true });
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _target: BrnSelectRunTarget = {
		time: new BrnTimeExecutor<BrnSelectTimeCommand>({
			destroyRef: this._destroyRef,
			zone: inject(NgZone),
			finished: (ended) => {
				brnSelectTimeEnded(ended, this._target);
			},
		}),
		injector: inject(Injector),
		destroyRef: this._destroyRef,
		scroller: () => brnSelectScroller(this.popover.parts.content(), brnSelectListSourceOf(untracked(this._list))),
		positioner: () => this.popover.parts.positioner(),
		popup: () => this.popover.parts.content(),
		trigger: () => this.popover.parts.triggerElements()[0] ?? null,
		input: () => this.popover.parts.content()?.querySelector<HTMLElement>('input[role="searchbox"]') ?? null,
		items: () => this.items(),
		keepMounted: (keep) => this.popover.behaviorKeepChanged(keep),
		releasePlacement: () => this.popover.behaviorPlacementChanged(false),
		measure: (source) => {
			this.scrolled(source);
		},
		propose: (value, cause) => {
			this.control.propose(value.kind === 'single' ? value.value : value.values, 'none', cause);
		},
		highlighted: (key, index, reason) => {
			this._options.itemHighlighted(key?.value(), index, reason);
		},
		proposeQuery: ({ value, reason }) => {
			this.filter?.propose(value, reason, (written) => this.send({ type: 'query-written', value: written }));
		},
		send: (event) => {
			this.send(event);
		},
	};
	private readonly _program = brnProgram<State, Event, BrnSelectProgramCommand, BrnSelectResult>({
		initial: brnInitialSelectState({ kind: 'single', value: null }, { kind: 'unknown' }),
		update: (state, event) => nextBrnSelectState(state, event, this.context()),
		run: (command) => {
			brnRunSelectCommand(command, this._target);
		},
	});

	public readonly state = this._program.state;
	private readonly _list = computed(() => brnSelectListOf(this._program.state()));
	public readonly listbox = computed(() => brnSelectListboxPart(this._list()));
	public readonly controlsId = computed(() => brnSelectListId(this._list()) ?? this.popover.contentId());
	public readonly aligned = computed(() => brnSelectOwnsPlacement(this._program.state()));
	public readonly highlighted = computed(() => brnSelectHighlightedKey(this._program.state()));
	public readonly tabbable = computed(() => brnSelectTabbableKey(this._program.state()));
	public readonly focusVisible = computed(() => brnSelectFocusVisibleKey(this._program.state()));
	public readonly hidesListScrollbar = computed(() => brnSelectHidesListScrollbar(this._program.state()));
	public readonly multiple = computed(() => {
		const state = this._program.state();
		return state.kind !== 'destroyed' && state.value.kind === 'multiple';
	});
	public readonly selectedValues = computed(() => brnSelectValues(this.control.value()));
	public readonly filled = computed(() =>
		brnSelectSerializedFilled(this.control.value(), this._options.itemToStringValue()),
	);
	public readonly labelled = computed(() => brnSelectLabelled(this._program.state()));
	public readonly labelId = computed(() => `${this.control.controlId()}-label`);
	public readonly placeholder = computed(() => brnSelectShowsPlaceholder(this._program.state(), this.context()));
	private readonly _openPress = computed(() => {
		const state = this.popover.api.state();
		if (state.kind !== 'open' || state.owner.kind !== 'trigger') return null;
		return state.owner.gesture.kind === 'press' ? state.owner.gesture : null;
	});
	public readonly openInput = computed<BrnPressInput | null>(() => this._openPress()?.input ?? null);
	public readonly filterable = this.filter !== null;
	public readonly inputHighlighted = computed(() => brnSelectInputHighlighted(this._program.state()));
	public readonly query = computed(() => brnSelectQuery(this._program.state(), this.context()));
	public readonly nothingMatches = computed(() => brnSelectNothingMatches(this._program.state(), this.context()));

	constructor() {
		this.popover.behavior.use({
			outsidePress: brnSloppyOutsidePress,
			ignoresAdded: () => true,
			announces: () => true,
			keepsMounted: () => brnSelectKeepsItemsMounted(untracked(this._program.state), this.context()),
			announced: (announcement) => {
				this._announced(announcement);
			},
			mounted: () => this.send({ type: 'popup-mounted' }),
			ownsPlacement: () => brnSelectPlacementClaim(this.context()),
			triggerFocus: () => brnSelectTriggerFocus(untracked(this._program.state)),
		});
		this._destroyRef.onDestroy(() => this.send({ type: 'destroyed' }));
		this._connectFilter();
	}

	private _connectFilter(): void {
		if (this.filter === null) return;
		const query = this.filter.initialQuery();
		if (query !== '') this.send({ type: 'query-written', value: query });
	}

	public send(event: Event): BrnSelectResult {
		const outcome = this._program.send(event);
		return outcome.kind === 'stepped' ? outcome.result : BRN_SELECT_IGNORED;
	}

	public context(): BrnSelectContext<unknown> {
		const equal = this._options.isItemEqualToValue() as ((item: unknown, value: unknown) => boolean) | undefined;
		return {
			disabled: this.control.disabled(),
			readOnly: this.control.readonly(),
			filterable: this.filterable,
			matching: this.filter?.matching() ?? { kind: 'off' },
			controlledQuery: this.filter?.controlledQuery() ?? null,
			highlightItemOnHover: this._options.highlightItemOnHover(),
			alignItemWithTrigger: this._options.alignItemWithTrigger(),
			itemsMounted: this._options.itemsMounted(),
			popupMounted: this.popover.mounted(),
			openInput: this.openInput(),
			popupPlacedBy: brnPopoverPlacedBy(this.popover.api.state()),
			openAction: this._openPress()?.action ?? null,
			isItemEqualToValue: equal ?? Object.is,
			itemToStringValue: (value) => brnSelectStringValue(value, this._options.itemToStringValue()),
			itemToStringLabel: (value) => brnSelectStringLabel(value, this._options.itemToStringLabel()),
			typeaheadResetMs: BRN_SELECT_TYPEAHEAD_RESET_MS,
			selectionGuardMs: brnMs(400),
			scrollTickMs: brnMs(40),
			dragThresholdPx: brnPx(8),
			scrollEdgeTolerancePx: brnPx(1),
		};
	}

	public items(): readonly Item[] {
		return brnSelectEntries(untracked(this._program.state)).map((entry) => entry.key);
	}

	public selected(item: Item): boolean {
		return brnSelectItemSelected(this._program.state(), item, this.context());
	}

	public shows(item: Item): boolean {
		return brnSelectItemShown(this._program.state(), item, this.context());
	}

	public itemDisabled(item: Item): boolean {
		return brnSelectItemDisabled(this._program.state(), item, this.context());
	}

	public arrowVisible(direction: BrnSelectScrollDirection): boolean {
		return brnSelectArrowVisible(this._program.state(), direction);
	}

	public scrolled(source: BrnSelectListSource<BrnSelectListHandle>): void {
		const scroller = brnSelectScroller(this.popover.parts.content(), source);
		if (scroller === null) return;
		this.send({
			type: 'list-measured',
			source,
			metrics: {
				scrollTop: brnPx(scroller.scrollTop),
				maxScrollTop: brnPx(Math.max(0, scroller.scrollHeight - scroller.clientHeight)),
			},
		});
	}

	public created(): void {
		this.send({ type: 'created' });
	}

	public itemAdded(item: Item): void {
		this.send({ type: 'item-added', entry: brnSelectEntryOf(item), follows: (other) => brnSelectFollows(item, other) });
	}

	public itemChanged(item: Item): void {
		this.send({
			type: 'item-changed',
			entry: brnSelectEntryOf(item),
			follows: (other) => brnSelectFollows(item, other),
		});
	}

	public itemRemoved(item: Item): void {
		this.send({ type: 'item-removed', key: item });
	}

	public itemEqualityChanged(): void {
		this.send({ type: 'item-equality-input' });
	}

	public itemsMountedChanged(): void {
		this.send({ type: 'items-mounted-input' });
	}

	private _announced(announcement: BrnPopoverAnnouncement): void {
		switch (announcement.type) {
			case 'announce-opened': {
				this.control.popupChanged({ type: 'popup-opened' });
				this.send({ type: 'popup-opened' });
				this.scrolled(brnSelectListSourceOf(untracked(this._list)));
				return;
			}
			case 'announce-closed': {
				this.control.popupChanged({ type: 'popup-closed', reason: announcement.reason });
				this.send({ type: 'popup-closed' });
				return;
			}
			case 'announce-hidden': {
				this.send({ type: 'popup-hidden' });
				return;
			}
			case 'announce-positioned': {
				this.send({ type: 'popup-positioned' });
				return;
			}
		}
	}
}

export function provideBrnSelectStore(options: () => BrnSelectOptions): Provider[] {
	return [{ provide: BRN_SELECT_OPTIONS, useFactory: options }, BrnSelectStore];
}
