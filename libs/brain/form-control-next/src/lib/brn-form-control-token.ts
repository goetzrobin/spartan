import { booleanAttribute, InjectionToken, type Provider, type Signal } from '@angular/core';
import { brnOptionalBoolean } from '@spartan-ng/brain/core';
import type { BrnFormControlRegions } from './brn-form-control-regions';
import type {
	BrnEqualProposal,
	BrnFormControlChangeReason,
	BrnFormControlCommand,
	BrnFormControlEvent,
	BrnFormControlGovernance,
	BrnFormControlSettle,
	BrnFormControlState,
	BrnFormControlValueSource,
} from './model/brn-form-control-model';
import type { BrnFormControlPopupEvent } from './model/brn-form-control-popup';
import type { BrnFormControlFocusScope } from './model/brn-form-control-region-focus';
import type { BrnFormControlStart } from './model/brn-form-control-start';

export type BrnFormControlChangeFn<Value> = (value: Value) => void;
export type BrnFormControlTouchFn = () => void;

export type BrnFormControlProgramState<Value> = BrnFormControlState<
	Value,
	Event,
	BrnFormControlChangeFn<Value>,
	BrnFormControlTouchFn
>;
export type BrnFormControlProgramEvent<Value> = BrnFormControlEvent<
	Value,
	Event,
	BrnFormControlChangeFn<Value>,
	BrnFormControlTouchFn
>;
export type BrnFormControlProgramCommand<Value> = BrnFormControlCommand<
	Value,
	Event,
	BrnFormControlChangeFn<Value>,
	BrnFormControlTouchFn
>;

export interface BrnFormControlChangeDetails<Value> {
	readonly value: Value;
	readonly reason: BrnFormControlChangeReason;
	readonly event: Event;
	cancel(): void;
}

export interface BrnFormControlFieldState {
	readonly dirty: boolean;
	readonly errors: Readonly<Record<string, string>> | null;
	readonly invalid: boolean;
	readonly spartanInvalid: boolean;
	readonly touched: boolean;
}

export type { BrnFormControlFocusScope };

export interface BrnFormControlOptions<Value> {
	readonly idPrefix: string;
	readonly empty: Value;
	readonly equalProposal: BrnEqualProposal | Signal<BrnEqualProposal>;
	readonly touchesOnChange?: boolean;
	readonly labelTarget?: boolean;
	readonly focusScope?: BrnFormControlFocusScope;
	start?(): BrnFormControlStart<Value>;
	filled?(value: Value): boolean;
	parse(raw: unknown): Value;
	parseInput?(raw: unknown): Value | undefined;
	equal(a: Value, b: Value): boolean;
}

export interface BrnFormControlRef<Value> {
	readonly state: Signal<BrnFormControlProgramState<Value>>;
	readonly value: Signal<Value>;
	readonly controlId: Signal<string>;
	readonly name: Signal<string | null>;
	readonly form: Signal<string | undefined>;
	readonly disabled: Signal<boolean>;
	readonly readonly: Signal<boolean>;
	readonly required: Signal<boolean>;
	readonly touched: Signal<boolean>;
	readonly dirty: Signal<boolean>;
	readonly focused: Signal<boolean>;
	readonly focusVisible: Signal<boolean>;
	readonly invalid: Signal<boolean>;
	readonly valid: Signal<boolean | null>;
	readonly labelId: Signal<string | null>;
	readonly fieldDescribedBy: Signal<string | null>;
	readonly inField: boolean;
	readonly valueGiven: Signal<boolean>;
	propose(
		value: Value,
		reason: BrnFormControlChangeReason,
		cause: Event | null,
		settle?: BrnFormControlSettle | null,
	): void;
	setValue(value: Value): void;
	focusLost(): void;
	popupChanged(event: BrnFormControlPopupEvent): void;
	readonly focusRegions: BrnFormControlRegions;
	governorDisabledChanged(disabled: boolean): void;
	forceInvalidChanged(invalid: boolean): void;
	startChanged(): Value;
}

export interface BrnFormControlGovernor<Value> {
	readonly governance: Signal<BrnFormControlGovernance<Value>>;
	propose(value: Value, reason: BrnFormControlChangeReason, cause: Event, settle: BrnFormControlSettle): void;
	valueChanged(value: Value, source: BrnFormControlValueSource): void;
	formWritten(value: Value): void;
	disabledChanged(disabled: boolean): void;
	readonlyChanged?(readonly: boolean): void;
}

export interface BrnFormControlMemberInput {
	readonly key: string;
	readonly input: HTMLInputElement;
	readonly target: HTMLElement | null;
}

export interface BrnFormControlMembers {
	memberInputs(): readonly BrnFormControlMemberInput[];
	formValue(form: HTMLFormElement): unknown;
	focusTarget(form: HTMLFormElement | null): HTMLElement | null;
}

export const BRN_FORM_CONTROL_MEMBERS = new InjectionToken<BrnFormControlMembers>('BrnFormControlMembers');

export const BRN_FORM_CONTROL_GOVERNOR = new InjectionToken<BrnFormControlGovernor<unknown>>('BrnFormControlGovernor');

export const BRN_FORM_CONTROL_OPTIONS = new InjectionToken<BrnFormControlOptions<unknown>>('BrnFormControlOptions');

export const BRN_FORM_CONTROL = new InjectionToken<BrnFormControlRef<unknown>>('BrnFormControl');

export function provideBrnFormControl<Value>(options: BrnFormControlOptions<Value>): Provider {
	return { provide: BRN_FORM_CONTROL_OPTIONS, useValue: options };
}

export function brnParseChecked(raw: unknown): boolean {
	return booleanAttribute(raw);
}

export const BRN_CHECKED_CONTROL: Omit<BrnFormControlOptions<boolean>, 'idPrefix' | 'equalProposal'> = {
	empty: false,
	parse: brnParseChecked,
	parseInput: brnOptionalBoolean,
	equal: (a, b) => a === b,
};

export function brnFormControlInputValue<Value>(
	options: BrnFormControlOptions<Value>,
	raw: unknown,
): Value | undefined {
	if (options.parseInput !== undefined) return options.parseInput(raw);
	return raw === undefined ? undefined : options.parse(raw);
}

const NO_VALUES: readonly string[] = [];

export function brnParseValues(raw: unknown): readonly string[] {
	return Array.isArray(raw) ? raw.map(String) : NO_VALUES;
}

export function brnValuesEqual(a: readonly string[], b: readonly string[]): boolean {
	return a.length === b.length && a.every((value, index) => value === b[index]);
}

export const BRN_VALUES_CONTROL: Omit<BrnFormControlOptions<readonly string[]>, 'idPrefix' | 'equalProposal'> = {
	empty: NO_VALUES,
	parse: brnParseValues,
	equal: brnValuesEqual,
};

const NO_CHOICE: readonly never[] = Object.freeze([]);

export function brnMultipleStart(multiple: boolean): BrnFormControlStart<readonly never[] | null> {
	return multiple
		? { kind: 'instead-of-empty', empty: null, value: NO_CHOICE }
		: { kind: 'instead-of-empty', empty: NO_CHOICE, value: null };
}
