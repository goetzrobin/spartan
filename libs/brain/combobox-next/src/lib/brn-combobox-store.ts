import { DestroyRef, Injectable, type Provider, computed, inject, untracked } from '@angular/core';
import type { BrnPressInput } from '@spartan-ng/brain/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { type BrnFilterModality } from '@spartan-ng/brain/filter-next';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_OWN,
	type BrnFormControlChangeReason,
	type BrnFormControlGovernor,
	type BrnFormControlSettle,
} from '@spartan-ng/brain/form-control-next';
import { BRN_FINAL_FOCUS_TRIGGER, BrnPopover, type BrnPopoverAnnouncement } from '@spartan-ng/brain/popover-next';
import {
	type BrnSelectedValue,
	brnSelectStringLabel,
	brnSelectStringValue,
	brnSelectValues,
} from '@spartan-ng/brain/select-next';
import { type BrnComboboxTextField, brnComboboxIsTextField } from './brn-combobox-keys';
import { brnComboboxMatch, brnComboboxTextEquals } from './brn-combobox-matching';
import { BRN_COMBOBOX_OPTIONS, type BrnComboboxOptions, brnComboboxEqualityOf } from './brn-combobox-options';
import {
	type BrnComboboxItemRef,
	type BrnComboboxProgramCommand,
	type BrnComboboxProgramEvent,
	type BrnComboboxRunTarget,
	brnComboboxEntryOf,
	brnComboboxFollows,
	brnRunComboboxCommand,
} from './brn-combobox-runner';
import {
	brnComboboxFilled,
	brnComboboxGroupHidden,
	brnComboboxHighlighted,
	brnComboboxInputValue,
	brnComboboxItemSelected,
	brnComboboxItemVisible,
	brnComboboxListEmpty,
} from './model/brn-combobox-derived';
import { brnComboboxCollectionLabel, brnComboboxCollectionValues } from './model/brn-combobox-items';
import {
	BRN_COMBOBOX_PASSED,
	type BrnComboboxContext,
	type BrnComboboxPlainEvent,
	type BrnComboboxResult,
	type BrnComboboxState,
	type BrnComboboxStepResult,
	brnComboboxPlainResult,
} from './model/brn-combobox-model';
import { brnComboboxForcedMounted } from './model/brn-combobox-mount';
import { brnComboboxPressCause } from './model/brn-combobox-pick';
import { brnComboboxVisibleEntries } from './model/brn-combobox-query';
import { brnInitialComboboxState, nextBrnComboboxState } from './model/brn-combobox-steps';

type Item = BrnComboboxItemRef;
type State = BrnComboboxState<Item, unknown, Event>;

function modalityOf(input: BrnPressInput | null): BrnFilterModality {
	return input === 'keyboard' || input === null ? 'keyboard' : 'pointer';
}

@Injectable()
export class BrnComboboxStore implements BrnFormControlGovernor<unknown> {
	public readonly popover = inject(BrnPopover);
	public readonly control = inject(BRN_FORM_CONTROL);
	private readonly _options = inject(BRN_COMBOBOX_OPTIONS);
	private readonly _target: BrnComboboxRunTarget = {
		propose: (value, reason, cause) => {
			const raw = value.kind === 'single' ? value.value : value.values;
			this.control.propose(raw, reason, cause, (taken) => {
				this.send({ type: 'value-settled', taken });
			});
		},
		proposeInput: (value, reason, cause) => {
			this._options.inputValueProposed({ value, reason, event: cause });
		},
		highlighted: (key, index, reason) => {
			this._options.itemHighlighted(key?.value(), index, reason);
		},
		input: () => this.input(),
		trigger: () => this.trigger(),
		chip: (index) => this.chips()[index] ?? null,
		keepMounted: (keep) => {
			this.popover.behaviorKeepChanged(keep);
		},
		renameTriggers: () => {
			this._options.renameTriggers();
		},
		send: (event) => {
			this.send(event);
		},
	};
	private readonly _program = brnProgram<
		State,
		BrnComboboxProgramEvent,
		BrnComboboxProgramCommand,
		BrnComboboxStepResult<Item>
	>({
		initial: brnInitialComboboxState<Item, unknown, Event>({ kind: 'single', value: null }, null, this.context()),
		update: (state, event) => nextBrnComboboxState(state, event, this.context()),
		run: (command) => {
			brnRunComboboxCommand(command, this._target);
		},
	});

	public readonly governance = computed(() => BRN_FORM_CONTROL_OWN);
	public readonly state = this._program.state;
	public readonly inputValue = computed(() => brnComboboxInputValue(this._program.state()));
	public readonly highlighted = computed(() => brnComboboxHighlighted(this._program.state()));
	public readonly filled = computed(() => brnComboboxFilled(this._program.state()));
	public readonly empty = computed(() => brnComboboxListEmpty(this._program.state(), this.context()));
	public readonly multiple = computed(() => {
		const state = this._program.state();
		return state.kind !== 'destroyed' && state.value.kind === 'multiple';
	});
	public readonly inputInsidePopup = computed(() => {
		const state = this._program.state();
		return state.kind !== 'destroyed' && state.inputPlacement === 'in-popup';
	});
	public readonly selectedValues = computed(() => brnSelectValues(this.control.value()));
	private readonly _openInput = computed<BrnPressInput | null>(() => {
		const state = this.popover.api.state();
		if (state.kind !== 'open' || state.owner.kind !== 'trigger') return null;
		return state.owner.gesture.kind === 'press' ? state.owner.gesture.input : null;
	});

	constructor() {
		this.popover.behavior.use({
			announces: () => true,
			keepsMounted: () => brnComboboxForcedMounted(untracked(this._program.state)),
			initialFocus: () =>
				untracked(this.inputInsidePopup) ? (input) => (input === 'touch' ? true : (this.input() ?? true)) : false,
			finalFocus: () => (this.inputInsidePopup() ? BRN_FINAL_FOCUS_TRIGGER : { kind: 'none' }),
			announced: (announcement) => {
				this._announced(announcement);
			},
		});
		inject(DestroyRef).onDestroy(() => {
			this.send({ type: 'destroyed' });
		});
	}

	public send(event: BrnComboboxProgramEvent): BrnComboboxStepResult<Item> {
		const outcome = this._program.send(event);
		return outcome.kind === 'stepped' ? outcome.result : BRN_COMBOBOX_PASSED;
	}

	public sendPlain(event: BrnComboboxPlainEvent<Item, unknown, Event>): BrnComboboxResult {
		return brnComboboxPlainResult(this.send(event));
	}

	public context(): BrnComboboxContext<Item, unknown> {
		const options: BrnComboboxOptions = this._options;
		const equal = brnComboboxEqualityOf(options.isItemEqualToValue());
		const matching = options.matching();
		return {
			disabled: this.control.disabled(),
			readOnly: this.control.readonly(),
			autoHighlight: options.autoHighlight(),
			highlightItemOnHover: options.highlightItemOnHover(),
			keepHighlight: options.keepHighlight(),
			loopFocus: options.loopFocus(),
			openOnInputClick: options.openOnInputClick(),
			inputValueGiven: options.inputValue() !== undefined,
			inputValueSeeded: (options.inputValue() ?? options.defaultInputValue()) !== undefined,
			limit: options.items() === null ? null : options.limit(),
			normalizeQuery: (text) => text.trim(),
			textEquals: brnComboboxTextEquals,
			match: (entries, query) => brnComboboxMatch(entries, query, matching),
			isItemEqualToValue: equal,
			itemToStringLabel: (value) =>
				brnComboboxCollectionLabel(options.items(), value, equal, () =>
					brnSelectStringLabel(value, options.itemToStringLabel()),
				),
			itemToStringValue: (value) => brnSelectStringValue(value, options.itemToStringValue()),
			collection: brnComboboxCollectionValues(options.items()),
		};
	}

	public input(): BrnComboboxTextField | null {
		return this.popover.parts.triggerElements().find(brnComboboxIsTextField) ?? null;
	}

	public trigger(): HTMLElement | null {
		return this._options.trigger();
	}

	public chips(): readonly HTMLElement[] {
		return untracked(() => this._options.chips());
	}

	public items(): readonly Item[] {
		return brnComboboxVisibleEntries(
			untracked(this._program.state),
			untracked(() => this.context()),
		).map((entry) => entry.key);
	}

	public selected(item: Item): boolean {
		return brnComboboxItemSelected(this._program.state(), item, this.context());
	}

	public pressCause(item: Item): Event | null {
		return brnComboboxPressCause(untracked(this._program.state), item);
	}

	public visible(item: Item): boolean {
		return brnComboboxItemVisible(this._program.state(), item, this.context());
	}

	public groupHidden(group: string): boolean {
		return brnComboboxGroupHidden(this._program.state(), group, this.context());
	}

	public itemAdded(item: Item): void {
		this.send({
			type: 'item-added',
			entry: brnComboboxEntryOf(item),
			follows: (other) => brnComboboxFollows(item, other),
		});
	}

	public itemChanged(item: Item): void {
		this.send({
			type: 'item-changed',
			entry: brnComboboxEntryOf(item),
			follows: (other) => brnComboboxFollows(item, other),
		});
	}

	public itemRemoved(item: Item): void {
		this.send({ type: 'item-removed', key: item });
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

	public disabledChanged(): undefined {
		return undefined;
	}

	public modeChanged(): void {
		const value = untracked(this.control.value);
		this.send({ type: 'mode-changed', value: this._valueOf(value, untracked(this._options.multiple)) });
	}

	public inputValueInputChanged(value: string): void {
		this.send({ type: 'input-value-input-changed', value });
	}

	public matchingChanged(): void {
		this.send({ type: 'matching-changed' });
	}

	public labelsChanged(): void {
		const state = untracked(this._program.state);
		if (state.kind === 'destroyed') return;
		this.send({ type: 'labels-changed', entries: state.entries.map((entry) => brnComboboxEntryOf(entry.key)) });
	}

	private _valueOf(value: unknown, multiple: boolean): BrnSelectedValue<unknown> {
		if (multiple) return { kind: 'multiple', values: brnSelectValues(value) };
		return { kind: 'single', value: value ?? null };
	}

	private _announced(announcement: BrnPopoverAnnouncement): void {
		switch (announcement.type) {
			case 'announce-opened': {
				const modality = announcement.by === 'hover' ? 'pointer' : modalityOf(untracked(this._openInput));
				this.send({ type: 'popup-opened', modality });
				return;
			}
			case 'announce-closed': {
				this.send({ type: 'popup-closed' });
				return;
			}
			case 'announce-hidden': {
				this.send({ type: 'popup-hidden' });
				return;
			}
		}
	}
}

export function provideBrnComboboxStore(options: () => BrnComboboxOptions): Provider[] {
	return [{ provide: BRN_COMBOBOX_OPTIONS, useFactory: options }, BrnComboboxStore];
}
