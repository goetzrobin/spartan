import { booleanAttribute, InjectionToken, type Provider, type Signal } from '@angular/core';
import type {
	BrnFormControlChangeReason,
	BrnFormControlCommand,
	BrnFormControlEvent,
	BrnFormControlHeld,
	BrnFormControlState,
} from './model/brn-form-control-model';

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
	readonly event: Event | null;
	readonly reason: BrnFormControlChangeReason;
	cancel(): void;
}

export interface BrnFormControlOptions<Value> {
	readonly idPrefix: string;
	readonly empty: Value;
	parse(raw: unknown): Value;
	equal(a: Value, b: Value): boolean;
}

export interface BrnFormControlRef<Value> {
	readonly state: Signal<BrnFormControlProgramState<Value>>;
	readonly value: Signal<Value>;
	readonly controlId: Signal<string>;
	readonly name: Signal<string | null>;
	readonly form: Signal<string | null>;
	readonly disabled: Signal<boolean>;
	readonly readonly: Signal<boolean>;
	readonly required: Signal<boolean>;
	readonly touched: Signal<boolean>;
	readonly dirty: Signal<boolean>;
	readonly focused: Signal<boolean>;
	readonly focusVisible: Signal<boolean>;
	readonly invalid: Signal<boolean>;
	readonly labelId: Signal<string | null>;
	readonly fieldDescribedBy: Signal<string | null>;
	propose(value: Value, cause: Event | null): void;
	upstreamDisabledChanged(disabled: boolean): void;
	setValue(value: Value): void;
}

export interface BrnFormControlLink<Value> {
	readonly held: Signal<BrnFormControlHeld<Value>>;
	settled(value: Value, cause: Event | null): void;
	valueChanged(value: Value): void;
	disabledChanged(disabled: boolean): void;
}

export const BRN_FORM_CONTROL_LINK = new InjectionToken<BrnFormControlLink<unknown>>('BrnFormControlLink');

export const BRN_FORM_CONTROL_OPTIONS = new InjectionToken<BrnFormControlOptions<unknown>>('BrnFormControlOptions');

export const BRN_FORM_CONTROL = new InjectionToken<BrnFormControlRef<unknown>>('BrnFormControl');

export function provideBrnFormControl<Value>(options: BrnFormControlOptions<Value>): Provider {
	return { provide: BRN_FORM_CONTROL_OPTIONS, useValue: options };
}

export function brnParseChecked(raw: unknown): boolean {
	return booleanAttribute(raw);
}

export const BRN_CHECKED_CONTROL: Omit<BrnFormControlOptions<boolean>, 'idPrefix'> = {
	empty: false,
	parse: brnParseChecked,
	equal: (a, b) => a === b,
};

const NO_VALUES: readonly string[] = [];

export function brnParseValues(raw: unknown): readonly string[] {
	return Array.isArray(raw) ? raw.map(String) : NO_VALUES;
}

export function brnValuesEqual(a: readonly string[], b: readonly string[]): boolean {
	return a.length === b.length && a.every((value, index) => value === b[index]);
}

export const BRN_VALUES_CONTROL: Omit<BrnFormControlOptions<readonly string[]>, 'idPrefix'> = {
	empty: NO_VALUES,
	parse: brnParseValues,
	equal: brnValuesEqual,
};
