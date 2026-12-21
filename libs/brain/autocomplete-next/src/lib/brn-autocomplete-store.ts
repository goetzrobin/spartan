import {
	DestroyRef,
	ElementRef,
	Injectable,
	Injector,
	type Provider,
	afterNextRender,
	computed,
	inject,
	untracked,
} from '@angular/core';
import {
	type BrnComboboxItemRef,
	brnComboboxEntryOf,
	brnComboboxFollows,
	brnComboboxListId,
	brnComboboxMatch,
	brnComboboxRendered,
} from '@spartan-ng/brain/combobox-next';
import { type BrnPressInput, brnProgram } from '@spartan-ng/brain/core';
import type { BrnFilterModality } from '@spartan-ng/brain/filter-next';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_OWN,
	type BrnFormControlChangeReason,
	type BrnFormControlGovernor,
	type BrnFormControlSettle,
} from '@spartan-ng/brain/form-control-next';
import { BRN_FINAL_FOCUS_TRIGGER, BrnPopover, type BrnPopoverAnnouncement } from '@spartan-ng/brain/popover-next';
import { brnSelectStringLabel } from '@spartan-ng/brain/select-next';
import { brnAutocompleteFormBeside } from './brn-autocomplete-form-beside';
import { BRN_AUTOCOMPLETE_OPTIONS, type BrnAutocompleteOptions } from './brn-autocomplete-options';
import {
	type BrnAutocompleteProgramCommand,
	type BrnAutocompleteProgramEvent,
	type BrnAutocompleteRunTarget,
	brnRunAutocompleteCommand,
} from './brn-autocomplete-runner';
import {
	brnAutocompleteGroupHidden,
	brnAutocompleteHiddenInputOwns,
	brnAutocompleteHighlighted,
	brnAutocompleteInputValue,
	brnAutocompleteIsInline,
	brnAutocompleteListEmpty,
	brnAutocompletePressCause,
	brnAutocompleteVisibleEntries,
} from './model/brn-autocomplete-derived';
import {
	BRN_AUTOCOMPLETE_PASSED,
	type BrnAutocompleteContext,
	type BrnAutocompleteState,
	type BrnAutocompleteStepResult,
} from './model/brn-autocomplete-model';
import { brnInitialAutocompleteState, nextBrnAutocompleteState } from './model/brn-autocomplete-steps';

type Item = BrnComboboxItemRef;

function openModality(input: BrnPressInput | null): BrnFilterModality {
	return input === 'keyboard' || input === null ? 'keyboard' : 'pointer';
}
type State = BrnAutocompleteState<Item, unknown, Event>;

@Injectable()
export class BrnAutocompleteStore implements BrnFormControlGovernor<string> {
	public readonly popover = inject(BrnPopover);
	public readonly control = inject(BRN_FORM_CONTROL);
	private readonly _options = inject(BRN_AUTOCOMPLETE_OPTIONS);
	private readonly _injector = inject(Injector);
	private readonly _host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _target: BrnAutocompleteRunTarget = {
		propose: (value, reason, cause) => {
			this.control.propose(value, reason, cause, (taken) => {
				if (!taken) this.send({ type: 'value-refused' });
			});
		},
		highlighted: (key, index, reason, event) => {
			this._options.itemHighlighted(key?.value(), index, reason, event);
		},
		input: () => this.input(),
		trigger: () => this.trigger(),
		list: () =>
			this.input()?.ownerDocument.getElementById(brnComboboxListId(untracked(this.popover.contentId))) ?? null,
		awaitRender: () => {
			afterNextRender(
				() => {
					this.send({ type: 'items-ordered', order: this.documentOrder() });
				},
				{ injector: this._injector },
			);
		},
		submit: (value) => {
			const input = this.input();
			if (input === null) return;
			input.value = value;
			input.form?.requestSubmit();
		},
		submitRendered: () => {
			afterNextRender(
				() => {
					const form = brnAutocompleteFormBeside(this._host, untracked(this.control.form)) ?? this.input()?.form;
					form?.requestSubmit();
				},
				{ injector: this._injector },
			);
		},
	};
	private readonly _program = brnProgram<
		State,
		BrnAutocompleteProgramEvent,
		BrnAutocompleteProgramCommand,
		BrnAutocompleteStepResult<Item>
	>({
		initial: brnInitialAutocompleteState<Item, unknown, Event>(''),
		update: (state, event) => nextBrnAutocompleteState(state, event, this.context()),
		run: (command) => {
			brnRunAutocompleteCommand(command, this._target);
		},
	});

	public readonly governance = computed(() => BRN_FORM_CONTROL_OWN);
	public readonly state = this._program.state;
	public readonly inputValue = computed(() => brnAutocompleteInputValue(this._program.state()));
	public readonly highlighted = computed(() => brnAutocompleteHighlighted(this._program.state()));
	public readonly empty = computed(() => brnAutocompleteListEmpty(this._program.state(), this.context()));
	public readonly inline = computed(() => brnAutocompleteIsInline(this._program.state()));
	public readonly hiddenInputOwnsValue = computed(() => brnAutocompleteHiddenInputOwns(this._program.state()));
	public readonly inputInsidePopup = computed(() => {
		const state = this._program.state();
		return state.kind !== 'destroyed' && state.inputPlacement === 'in-popup';
	});
	private readonly _openInput = computed<BrnPressInput | null>(() => {
		const state = this.popover.api.state();
		if (state.kind !== 'open' || state.owner.kind !== 'trigger') return null;
		return state.owner.gesture.kind === 'press' ? state.owner.gesture.input : null;
	});

	constructor() {
		this.popover.behavior.use({
			announces: () => true,
			initialFocus: () => false,
			finalFocus: () => (this.inputInsidePopup() ? BRN_FINAL_FOCUS_TRIGGER : { kind: 'none' }),
			announced: (announcement) => {
				this._announced(announcement);
			},
		});
		inject(DestroyRef).onDestroy(() => {
			this.send({ type: 'destroyed' });
		});
	}

	public send(event: BrnAutocompleteProgramEvent): BrnAutocompleteStepResult<Item> {
		const outcome = this._program.send(event);
		return outcome.kind === 'stepped' ? outcome.result : BRN_AUTOCOMPLETE_PASSED;
	}

	public context(): BrnAutocompleteContext<Item, unknown> {
		const options = this._options;
		const matching = options.matching();
		const limit = options.limit();
		return {
			disabled: this.control.disabled(),
			readOnly: this.control.readonly(),
			mode: options.mode(),
			autoHighlight: options.autoHighlight(),
			highlightItemOnHover: options.highlightItemOnHover(),
			keepHighlight: options.keepHighlight(),
			loopFocus: options.loopFocus(),
			openOnInputClick: options.openOnInputClick(),
			submitOnItemClick: options.submitOnItemClick(),
			normalizeQuery: (text) => text.trim(),
			rendered: (entries, query) =>
				brnComboboxRendered(
					entries,
					query === '' ? { kind: 'unfiltered' } : brnComboboxMatch(entries, query, matching),
					limit,
				),
		};
	}

	public input(): HTMLInputElement | null {
		const input = this.popover.parts.triggerElements().find((element) => element instanceof HTMLInputElement);
		return input instanceof HTMLInputElement ? input : null;
	}

	public trigger(): HTMLElement | null {
		return this._options.trigger();
	}

	public labelOf(value: unknown): string {
		return brnSelectStringLabel(value, this._options.itemToStringValue());
	}

	public items(): readonly Item[] {
		return brnAutocompleteVisibleEntries(
			untracked(this._program.state),
			untracked(() => this.context()),
		).map((entry) => entry.key);
	}

	public documentOrder(): readonly Item[] {
		const state = untracked(this._program.state);
		if (state.kind === 'destroyed') return [];
		return state.entries.map((entry) => entry.key).sort((a, b) => (brnComboboxFollows(a, b) ? 1 : -1));
	}

	public pressCause(item: Item): Event | null {
		return brnAutocompletePressCause(untracked(this._program.state), item);
	}

	public visible(item: Item): boolean {
		return brnAutocompleteVisibleEntries(this._program.state(), this.context()).some((entry) => entry.key === item);
	}

	public groupHidden(group: string): boolean {
		return brnAutocompleteGroupHidden(this._program.state(), group, this.context());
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
		_value: string,
		_reason: BrnFormControlChangeReason,
		_cause: globalThis.Event,
		settle: BrnFormControlSettle,
	): void {
		settle(false);
	}

	public valueChanged(value: string): void {
		this.send({ type: 'value-changed', value });
	}

	public disabledChanged(disabled: boolean): void {
		this.send({ type: 'disabled-changed', disabled });
	}

	public matchingChanged(): void {
		this.send({ type: 'matching-changed' });
	}

	public labelsChanged(): void {
		const state = untracked(this._program.state);
		if (state.kind === 'destroyed') return;
		for (const entry of state.entries) this.itemChanged(entry.key);
	}

	public modeChanged(): void {
		this.send({ type: 'mode-changed' });
	}

	public readonlyChanged(): void {
		this.send({ type: 'read-only-changed' });
	}

	public inlineChanged(inline: boolean): BrnAutocompleteStepResult<Item> {
		return this.send({ type: 'inline-changed', inline });
	}

	private _announced(announcement: BrnPopoverAnnouncement): void {
		switch (announcement.type) {
			case 'announce-opened': {
				const modality = announcement.by === 'hover' ? 'pointer' : openModality(untracked(this._openInput));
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

export function provideBrnAutocompleteStore(options: () => BrnAutocompleteOptions): Provider[] {
	return [{ provide: BRN_AUTOCOMPLETE_OPTIONS, useFactory: options }, BrnAutocompleteStore];
}
