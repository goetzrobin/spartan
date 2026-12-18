import {
	DestroyRef,
	Injectable,
	InjectionToken,
	NgZone,
	type Provider,
	computed,
	inject,
	untracked,
} from '@angular/core';
import {
	type BrnHighlightReason,
	type BrnPressInput,
	BrnTimeExecutor,
	brnMs,
	brnProgram,
	brnPx,
} from '@spartan-ng/brain/core';
import { type BrnFilterContext, BrnFilterProgram } from '@spartan-ng/brain/filter-next';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_OWN,
	type BrnFormControlGovernor,
	type BrnFormControlSettle,
} from '@spartan-ng/brain/form-control-next';
import { BrnPopover, type BrnPopoverAnnouncement } from '@spartan-ng/brain/popover-next';
import {
	type BrnSelectItemEquality,
	type BrnSelectItemToString,
	type BrnSelectItems,
	brnSelectStringLabel,
	brnSelectStringValue,
} from './brn-select-labels';
import {
	type BrnSelectItemRef,
	type BrnSelectRunTarget,
	type BrnSelectTimeCommand,
	brnRunSelectCommand,
	brnRunSelectListCommand,
	brnSelectTimeEnded,
} from './brn-select-runner';
import { BRN_SELECT_TYPEAHEAD } from './brn-select-typeahead';
import {
	brnSelectAnchor,
	brnSelectArrowVisible,
	brnSelectEntries,
	brnSelectItemSelected,
	brnSelectShowsPlaceholder,
} from './model/brn-select-derived';
import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEntry,
	type BrnSelectEvent,
	type BrnSelectResult,
	type BrnSelectScrollDirection,
	type BrnSelectState,
	type BrnSelectedValue,
	brnInitialSelectState,
} from './model/brn-select-model';
import { nextBrnSelectState } from './model/brn-select-steps';

export interface BrnSelectOptions {
	highlightItemOnHover(): boolean;
	isItemEqualToValue(): BrnSelectItemEquality | undefined;
	itemToStringLabel(): BrnSelectItemToString | undefined;
	itemToStringValue(): BrnSelectItemToString | undefined;
	items(): BrnSelectItems | undefined;
	itemHighlighted(value: unknown, index: number, reason: BrnHighlightReason): void;
}

export const BRN_SELECT_OPTIONS = new InjectionToken<BrnSelectOptions>('BrnSelectOptions');

type Item = BrnSelectItemRef;
type State = BrnSelectState<Item, unknown>;
type Event = BrnSelectEvent<Item, unknown>;

const NOT_STEPPED: BrnSelectResult = { handled: false, closes: false, decision: 'ignored' };
const LIST_CONTEXT: Omit<BrnFilterContext, 'highlightItemOnHover'> = {
	autoHighlight: false,
	keepHighlight: false,
	loopFocus: false,
	skipDisabled: false,
	orientation: 'vertical',
	direction: 'ltr',
	limit: null,
};

function inDocumentOrder(a: Item, b: Item): number {
	return a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

function entryOf(item: Item): BrnSelectEntry<Item, unknown> {
	return { key: item, value: item.value(), label: item.label(), disabled: item.disabled() };
}

@Injectable()
export class BrnSelectStore implements BrnFormControlGovernor<unknown> {
	public readonly popover = inject(BrnPopover);
	public readonly control = inject(BRN_FORM_CONTROL);
	private readonly _options = inject(BRN_SELECT_OPTIONS);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _target: BrnSelectRunTarget = {
		time: new BrnTimeExecutor<BrnSelectTimeCommand>({
			destroyRef: this._destroyRef,
			zone: inject(NgZone),
			finished: (ended) => {
				brnSelectTimeEnded(ended, this._target);
			},
		}),
		scroller: () => this.popover.parts.content(),
		popup: () => this.popover.parts.content(),
		trigger: () => this.popover.parts.triggerElements()[0] ?? null,
		arrowHeight: () => 0,
		items: () => this.items(),
		propose: (value) => {
			this.control.propose(value.kind === 'single' ? value.value : value.values, null);
		},
		highlight: (key, reason) => {
			this.list.highlight(key, reason);
		},
		highlighted: (key, index, reason) => {
			this._options.itemHighlighted(key?.value(), index, reason);
		},
		send: (event) => {
			this.send(event);
		},
	};
	private readonly _program = brnProgram<State, Event, BrnSelectCommand<Item, unknown>, BrnSelectResult>({
		initial: brnInitialSelectState<Item, unknown>({ kind: 'single', value: null }, BRN_SELECT_TYPEAHEAD.idle),
		update: (state, event) => nextBrnSelectState(state, event, this.context()),
		run: (command) => {
			brnRunSelectCommand(command, this._target);
		},
	});
	public readonly list = new BrnFilterProgram<Item>({
		matching: { kind: 'off' },
		context: () => ({ ...LIST_CONTEXT, highlightItemOnHover: this._options.highlightItemOnHover() }),
		run: (command) => {
			brnRunSelectListCommand(command, this._target);
		},
	});

	public readonly governance = computed(() => BRN_FORM_CONTROL_OWN);
	public readonly state = this._program.state;
	public readonly highlighted = computed(() => {
		const list = this.list.state();
		return list.kind === 'open' && list.highlight.kind === 'item' ? list.highlight.key : null;
	});
	public readonly placeholder = computed(() => brnSelectShowsPlaceholder(this._program.state(), this.context()));
	public readonly openInput = computed<BrnPressInput | null>(() => {
		const state = this.popover.api.state();
		if (state.kind !== 'open' || state.owner.kind !== 'trigger') return null;
		return state.owner.gesture.kind === 'press' ? state.owner.gesture.input : null;
	});

	constructor() {
		this.popover.behavior.use({
			announces: () => true,
			announced: (announcement) => {
				this._announced(announcement);
			},
		});
		this._destroyRef.onDestroy(() => {
			this.list.destroyed();
			this.send({ type: 'destroyed' });
		});
	}

	public send(event: Event): BrnSelectResult {
		const outcome = this._program.send(event);
		return outcome.kind === 'stepped' ? outcome.result : NOT_STEPPED;
	}

	public context(): BrnSelectContext<unknown> {
		const equal = this._options.isItemEqualToValue() as ((item: unknown, value: unknown) => boolean) | undefined;
		return {
			disabled: this.control.disabled(),
			readOnly: this.control.readonly(),
			filterable: false,
			highlightItemOnHover: this._options.highlightItemOnHover(),
			alignItemWithTrigger: false,
			openInput: this.openInput(),
			isItemEqualToValue: equal ?? Object.is,
			itemToStringValue: (value) => brnSelectStringValue(value, this._options.itemToStringValue()),
			itemToStringLabel: (value) => brnSelectStringLabel(value, this._options.itemToStringLabel()),
			typeahead: BRN_SELECT_TYPEAHEAD,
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

	public highlightsOnHover(): boolean {
		return this._options.highlightItemOnHover();
	}

	public arrowVisible(direction: BrnSelectScrollDirection): boolean {
		return brnSelectArrowVisible(this._program.state(), direction, this.context());
	}

	public scrolled(scroller: HTMLElement): void {
		this.send({
			type: 'list-scrolled',
			metrics: {
				scrollTop: brnPx(scroller.scrollTop),
				maxScrollTop: brnPx(Math.max(0, scroller.scrollHeight - scroller.clientHeight)),
			},
		});
	}

	public itemAdded(item: Item): void {
		this._listed([...this.items().filter((other) => other !== item), item]);
	}

	public itemRemoved(item: Item): void {
		this._listed(this.items().filter((other) => other !== item));
	}

	public itemsChanged(): void {
		this._listed(this.items());
	}

	public propose(_value: unknown, _cause: globalThis.Event, settle: BrnFormControlSettle): void {
		settle(false);
	}

	public valueChanged(value: unknown): void {
		this.send({ type: 'value-changed', value: this._valueOf(value) });
	}

	public disabledChanged(): void {
		this.itemsChanged();
	}

	private _valueOf(value: unknown): BrnSelectedValue<unknown> {
		return { kind: 'single', value: value ?? null };
	}

	private _listed(items: readonly Item[]): void {
		const sorted = [...items].sort(inDocumentOrder);
		this.send({ type: 'items-changed', entries: sorted.map(entryOf) });
		this.list.listed(
			sorted.map((item) => ({
				key: item,
				text: item.label(),
				keywords: [],
				group: null,
				disabled: item.disabled(),
				retained: false,
				opensSubmenu: false,
			})),
			[],
		);
	}

	private _announced(announcement: BrnPopoverAnnouncement): void {
		switch (announcement.type) {
			case 'announce-opened': {
				this.send({ type: 'popup-opened' });
				const state = untracked(this._program.state);
				const anchor = state.kind === 'destroyed' ? null : brnSelectAnchor(state, this.context());
				const keyboard = untracked(this.openInput) === 'keyboard';
				this.list.opened(
					keyboard ? 'keyboard' : 'pointer',
					anchor === null ? { kind: keyboard ? 'first' : 'none' } : { kind: 'item', key: anchor },
				);
				return;
			}
			case 'announce-closed': {
				this.send({ type: 'popup-closed' });
				this.list.closed();
				return;
			}
			case 'announce-hidden': {
				this.send({ type: 'popup-hidden' });
				this.list.hidden();
				return;
			}
		}
	}
}

export function provideBrnSelectStore(options: () => BrnSelectOptions): Provider[] {
	return [{ provide: BRN_SELECT_OPTIONS, useFactory: options }, BrnSelectStore];
}
