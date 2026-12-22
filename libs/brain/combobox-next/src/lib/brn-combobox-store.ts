import {
	DestroyRef,
	Injectable,
	Injector,
	type Provider,
	afterNextRender,
	computed,
	inject,
	untracked,
} from '@angular/core';
import type { BrnPressInput } from '@spartan-ng/brain/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { type BrnFilterModality } from '@spartan-ng/brain/filter-next';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_OWN,
	type BrnFormControlChangeReason,
	type BrnFormControlGovernor,
	type BrnFormControlSettle,
	brnFormControlTaken,
} from '@spartan-ng/brain/form-control-next';
import {
	BRN_FINAL_FOCUS_TRIGGER,
	BrnPopover,
	type BrnPopoverAnnouncement,
	brnDragOutsidePress,
} from '@spartan-ng/brain/popover-next';
import { type BrnSelectedValue, brnSelectValues } from '@spartan-ng/brain/select-next';
import { brnComboboxContextOf } from './brn-combobox-context';
import { type BrnComboboxTextField, brnComboboxIsTextField } from './brn-combobox-keys';
import { BRN_COMBOBOX_OPTIONS, type BrnComboboxOptions } from './brn-combobox-options';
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
import { brnComboboxCollectionValues } from './model/brn-combobox-items';
import {
	BRN_COMBOBOX_PASSED,
	type BrnComboboxContext,
	type BrnComboboxEntry,
	type BrnComboboxPlainEvent,
	type BrnComboboxPressResult,
	type BrnComboboxResult,
	type BrnComboboxState,
	brnComboboxPlainResult,
} from './model/brn-combobox-model';
import { brnComboboxForcedMounted } from './model/brn-combobox-mount';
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
	private readonly _injector = inject(Injector);
	private readonly _collection = computed(() => brnComboboxCollectionValues(this._options.items()));
	private readonly _target: BrnComboboxRunTarget = {
		propose: (value, reason, cause) => {
			const raw = value.kind === 'single' ? value.value : value.values;
			this.control.propose(raw, reason, cause, (outcome) => {
				this.send({ type: 'value-settled', taken: brnFormControlTaken(outcome) });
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
		awaitListRender: () => {
			afterNextRender(() => this.send({ type: 'list-changes-rendered' }), { injector: this._injector });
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
		BrnComboboxPressResult<Item, Event>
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
	public readonly popupSide = computed(() =>
		this.popover.isOpen() ? (this.popover.api.placement()?.side ?? null) : null,
	);
	public readonly selectedValues = computed(() => brnSelectValues(this.control.value()));
	private readonly _openInput = computed<BrnPressInput | null>(() => {
		const state = this.popover.api.state();
		if (state.kind !== 'open' || state.owner.kind !== 'trigger') return null;
		return state.owner.gesture.kind === 'press' ? state.owner.gesture.input : null;
	});

	constructor() {
		this.popover.behavior.use({
			outsidePress: brnDragOutsidePress,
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

	public send(event: BrnComboboxProgramEvent): BrnComboboxPressResult<Item, Event> {
		const outcome = this._program.send(event);
		return outcome.kind === 'stepped' ? outcome.result : BRN_COMBOBOX_PASSED;
	}

	public sendPlain(event: BrnComboboxPlainEvent<Item, unknown, Event>): BrnComboboxResult {
		return brnComboboxPlainResult(this.send(event));
	}

	public context(): BrnComboboxContext<Item, unknown> {
		return brnComboboxContextOf(this._options, this.control, this._collection());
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
		settle('refused');
	}

	public valueChanged(value: unknown): void {
		this.send({ type: 'value-changed', value: this._valueOf(value, untracked(this.multiple)) });
	}

	public formWritten(): undefined {
		return undefined;
	}

	public disabledChanged(): undefined {
		return undefined;
	}

	public modeChanged(): void {
		const value = untracked(this.control.value);
		this.send({ type: 'mode-changed', value: this._valueOf(value, untracked(this._options.multiple)) });
	}

	public inputValueSeeded(value: string): void {
		this.send({ type: 'input-value-seeded', value });
	}

	public inputValueInputChanged(value: string): void {
		this.send({ type: 'input-value-input-changed', value });
	}

	public matchingChanged(): void {
		this.send({ type: 'matching-changed' });
	}

	public labelsChanged(): void {
		this.send({ type: 'labels-changed', entries: this._relabelled() });
	}

	public collectionChanged(): void {
		this.send({ type: 'collection-changed', entries: this._relabelled() });
	}

	private _relabelled(): readonly BrnComboboxEntry<Item, unknown>[] {
		const state = untracked(this._program.state);
		return state.kind === 'destroyed' ? [] : state.entries.map((entry) => brnComboboxEntryOf(entry.key));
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
