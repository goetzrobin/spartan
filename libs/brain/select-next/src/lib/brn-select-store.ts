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
	type BrnFormControlChangeReason,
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
	brnSelectValues,
} from './brn-select-labels';
import {
	type BrnSelectItemRef,
	type BrnSelectProgramCommand,
	type BrnSelectProgramEvent,
	type BrnSelectRunTarget,
	type BrnSelectTimeCommand,
	brnRunSelectCommand,
	brnRunSelectListCommand,
	brnSelectEntryOf,
	brnSelectInDocumentOrder,
	brnSelectTimeEnded,
} from './brn-select-runner';
import { BRN_SELECT_TYPEAHEAD } from './brn-select-typeahead';
import {
	brnSelectArrowVisible,
	brnSelectEntries,
	brnSelectItemSelected,
	brnSelectOpenAnchor,
	brnSelectShowsPlaceholder,
} from './model/brn-select-derived';
import {
	BRN_SELECT_IGNORED,
	type BrnSelectContext,
	type BrnSelectResult,
	type BrnSelectScrollDirection,
	type BrnSelectState,
	type BrnSelectedValue,
	brnInitialSelectState,
} from './model/brn-select-model';
import { nextBrnSelectState } from './model/brn-select-steps';

export interface BrnSelectOptions {
	autoComplete(): string | undefined;
	multiple(): boolean;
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
type Event = BrnSelectProgramEvent;

const LIST_CONTEXT: Omit<BrnFilterContext, 'highlightItemOnHover'> = {
	autoHighlight: false,
	keepHighlight: false,
	loopFocus: false,
	skipDisabled: false,
	orientation: 'vertical',
	direction: 'ltr',
	limit: null,
};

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
		propose: (value, cause) => {
			this.control.propose(value.kind === 'single' ? value.value : value.values, 'none', cause);
		},
		highlight: (key, reason) => {
			this.list.highlight(key, reason);
		},
		move: (move) => {
			this.list.move(move);
		},
		highlighted: (key, index, reason) => {
			this._options.itemHighlighted(key?.value(), index, reason);
		},
		send: (event) => {
			this.send(event);
		},
	};
	private readonly _program = brnProgram<State, Event, BrnSelectProgramCommand, BrnSelectResult>({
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
	public readonly multiple = computed(() => {
		const state = this._program.state();
		return state.kind !== 'destroyed' && state.value.kind === 'multiple';
	});
	public readonly selectedValues = computed(() => brnSelectValues(this.control.value()));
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
		return outcome.kind === 'stepped' ? outcome.result : BRN_SELECT_IGNORED;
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

	public propose(
		_value: unknown,
		_reason: BrnFormControlChangeReason,
		_cause: globalThis.Event,
		settle: BrnFormControlSettle,
	): void {
		settle(false);
	}

	public valueChanged(value: unknown): void {
		this.send({ type: 'value-changed', value: this._valueOf(value, untracked(this.multiple)) });
	}

	public disabledChanged(): void {
		this.itemsChanged();
	}

	public modeChanged(): void {
		const value = untracked(this.control.value);
		this.send({ type: 'mode-changed', value: this._valueOf(value, untracked(this._options.multiple)) });
	}

	private _valueOf(value: unknown, multiple: boolean): BrnSelectedValue<unknown> {
		if (multiple) return { kind: 'multiple', values: brnSelectValues(value) };
		return { kind: 'single', value: value ?? null };
	}

	private _listed(items: readonly Item[]): void {
		const sorted = [...items].sort(brnSelectInDocumentOrder);
		this.send({ type: 'items-changed', entries: sorted.map(brnSelectEntryOf) });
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
				this.list.opened(
					untracked(this.openInput) === 'keyboard' ? 'keyboard' : 'pointer',
					state.kind === 'destroyed' ? { kind: 'none' } : brnSelectOpenAnchor(state, this.context()),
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
