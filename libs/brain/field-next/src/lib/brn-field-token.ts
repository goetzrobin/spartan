import { InjectionToken, type Provider, type Signal } from '@angular/core';
import type { BrnMs } from '@spartan-ng/brain/core';
import type {
	BrnFieldCommand,
	BrnFieldContext,
	BrnFieldEvent,
	BrnFieldFormsFacts,
	BrnFieldReportEvent,
	BrnFieldShowErrors,
	BrnFieldSnapshot,
	BrnFieldState,
	BrnFieldTrigger,
	BrnFieldValidationMode,
	BrnFieldVerdict,
} from './model/brn-field-model';
import type { BrnFieldFacts, BrnFieldMarks } from './model/brn-field-views';
import type { BrnFormErrors } from './model/brn-form-model';
import type { BrnLabelableEvent } from './model/brn-labelable-model';

export interface BrnFieldWatcher {
	disabledChanged(disabled: boolean): void;
}

export interface BrnFieldDisplayWatcher {
	displayChanged(): void;
}

export type BrnFieldValidatable = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export interface BrnFieldValidatableEntry {
	readonly key: string;
	readonly input: BrnFieldValidatable;
}

export interface BrnFieldControlHandle {
	focusTarget(): HTMLElement | null;
	validatable(): BrnFieldValidatableEntry | null;
	validatables(): readonly BrnFieldValidatableEntry[];
	value(): unknown;
	formValue(): unknown;
	filled(): boolean;
}

export type BrnFieldProgramState = BrnFieldState<BrnFieldControlHandle>;
export type BrnFieldProgramEvent = BrnFieldEvent<BrnFieldControlHandle>;
export interface BrnFieldReports {
	controlInvalidChanged(source: string, invalid: boolean): void;
	controlValueObserved(source: string, value: unknown, filled: boolean): void;
	controlValueDismissed(value: unknown): void;
	controlCommitted(value: unknown, deferred: boolean): void;
	formsObserved(source: string, facts: BrnFieldFormsFacts): void;
	formsReleased(source: string): void;
	formSubmitObserved(source: string): void;
	formSubmitted(value: unknown): void;
	validationRequested(value: unknown): void;
	formReset(value: unknown, filled: boolean): void;
}
export type BrnFieldProgramCommand = BrnFieldCommand<BrnFieldControlHandle>;

export type BrnFieldValidateResult = string | readonly string[] | null | undefined | void;
export type BrnFieldFormValues = Readonly<Record<string, unknown>>;
export type BrnFieldValidateFn = (
	value: unknown,
	formValues: BrnFieldFormValues,
) => BrnFieldValidateResult | Promise<BrnFieldValidateResult>;

export interface BrnFieldRef extends BrnFieldReports {
	readonly state: Signal<BrnFieldProgramState>;
	readonly context: Signal<BrnFieldContext>;
	readonly facts: Signal<BrnFieldFacts>;
	readonly marks: Signal<BrnFieldMarks>;
	readonly validity: Signal<BrnFieldVerdict>;
	readonly name: Signal<string | null>;
	readonly disabled: Signal<boolean>;
	readonly formErrors: Signal<readonly string[]>;
	readonly snapshot: Signal<BrnFieldSnapshot>;
	send(event: BrnFieldReportEvent<BrnFieldControlHandle>): void;
	watchDisabled(watcher: BrnFieldWatcher): void;
	unwatchDisabled(watcher: BrnFieldWatcher): void;
	watchDisplay(watcher: BrnFieldDisplayWatcher): void;
	unwatchDisplay(watcher: BrnFieldDisplayWatcher): void;
}

export interface BrnFormFieldRef {
	readonly name: Signal<string | null>;
	readonly snapshot: Signal<BrnFieldSnapshot>;
	readonly blocked: Signal<boolean>;
	readonly excluded: Signal<boolean>;
	focusTarget(): HTMLElement | null;
	value(): unknown;
	formValue(): unknown;
	formErrorsChanged(errors: readonly string[]): void;
	formTriggerChanged(trigger: BrnFieldTrigger | null): void;
	requestValidation(submit: boolean): void;
	resetObserved(): void;
}

export interface BrnLabelableRef {
	readonly controlId: Signal<string | null>;
	readonly labelId: Signal<string | null>;
	readonly messageIds: Signal<readonly string[]>;
	send(event: BrnLabelableEvent): void;
}

export interface BrnFieldItemRef {
	readonly disabled: Signal<boolean>;
	watch(watcher: BrnFieldWatcher): void;
	unwatch(watcher: BrnFieldWatcher): void;
}

export interface BrnFieldsetRef {
	readonly disabled: Signal<boolean>;
	watch(watcher: BrnFieldWatcher): void;
	unwatch(watcher: BrnFieldWatcher): void;
	readonly legendId: Signal<string | null>;
	legendRegistered(id: string): void;
	legendUnregistered(id: string): void;
}

export interface BrnFormRef {
	readonly element: HTMLFormElement;
	readonly validationMode: Signal<BrnFieldValidationMode | null>;
	readonly showErrors: Signal<BrnFieldShowErrors | null>;
	readonly trigger: Signal<BrnFieldTrigger | null>;
	snapshotOf(name: string): BrnFieldSnapshot | null;
	readonly errors: Signal<BrnFormErrors>;
	errorsFor(name: string | null): readonly string[];
	values(): BrnFieldFormValues;
	clearError(name: string): void;
	fieldRegistered(source: string, name: string | null, field: BrnFormFieldRef): void;
	fieldRenamed(source: string, name: string | null): void;
	fieldUnregistered(source: string): void;
}

export interface BrnFieldConfig {
	readonly validationMode: BrnFieldValidationMode | null;
	readonly showErrors: BrnFieldShowErrors | null;
	readonly showErrorsFactory: (() => BrnFieldShowErrors) | null;
	readonly validationDebounceTime: BrnMs;
}

export const BRN_FIELD = new InjectionToken<BrnFieldRef>('BrnField');
export const BRN_LABELABLE = new InjectionToken<BrnLabelableRef>('BrnLabelable');
export const BRN_FIELD_ITEM = new InjectionToken<BrnFieldItemRef>('BrnFieldItem');
export const BRN_FIELDSET = new InjectionToken<BrnFieldsetRef>('BrnFieldset');
export const BRN_FORM = new InjectionToken<BrnFormRef>('BrnForm');
export const BRN_FIELD_CONFIG = new InjectionToken<Partial<BrnFieldConfig>>('BrnFieldConfig');

export function provideBrnFieldConfig(config: Partial<BrnFieldConfig>): Provider {
	return { provide: BRN_FIELD_CONFIG, useValue: config };
}
