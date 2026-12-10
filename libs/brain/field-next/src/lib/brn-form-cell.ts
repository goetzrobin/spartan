import { afterNextRender, DestroyRef, inject, InjectionToken, Injector, type Signal, untracked } from '@angular/core';
import { type BrnProgram, brnProgram } from '@spartan-ng/brain/core';
import { brnFieldComesBefore, brnFieldFocusInvalid } from './brn-field-dom';
import type { BrnFieldFormValues } from './brn-field-token';
import type { BrnFieldSnapshot, BrnFieldTrigger } from './model/brn-field-model';
import {
	BRN_FORM_INITIAL,
	type BrnFormCommand,
	type BrnFormEvent,
	type BrnFormResult,
	type BrnFormState,
	nextBrnFormState,
} from './model/brn-form-model';

export interface BrnFormSubmitDetails {
	readonly values: BrnFieldFormValues;
	readonly event: Event;
	readonly reason: 'none';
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

export interface BrnFormRegistry {
	fieldRegistered(source: string, name: string | null, field: BrnFormFieldRef): void;
	fieldRenamed(source: string, name: string | null): void;
	fieldUnregistered(source: string): void;
}

export interface BrnFormCell {
	readonly program: BrnProgram<BrnFormState<BrnFormFieldRef>, BrnFormEvent<Event, BrnFormFieldRef>, BrnFormResult>;
	readonly registry: BrnFormRegistry;
	values(): BrnFieldFormValues;
}

export const BRN_FORM_CELL = new InjectionToken<BrnFormCell>('BrnFormCell');

export const BRN_FORM_REGISTRY = new InjectionToken<BrnFormRegistry>('BrnFormRegistry');

function documentOrder(a: HTMLElement | null, b: HTMLElement | null): number {
	if (a === null || b === null) return (a === null ? 1 : 0) - (b === null ? 1 : 0);
	if (brnFieldComesBefore(a, b)) return -1;
	return brnFieldComesBefore(b, a) ? 1 : 0;
}

function blockedInOrder(fields: readonly BrnFormFieldRef[]): readonly BrnFormFieldRef[] {
	return fields
		.filter((field) => untracked(field.blocked))
		.map((field) => ({ field, target: field.focusTarget() }))
		.sort((a, b) => documentOrder(a.target, b.target))
		.map((entry) => entry.field);
}

function valuesOf(fields: readonly BrnFormFieldRef[]): BrnFieldFormValues {
	return Object.fromEntries(
		fields.flatMap((field) => {
			const name = untracked(field.name);
			return name === null || untracked(field.excluded) ? [] : [[name, field.formValue()]];
		}),
	);
}

export function brnFormCell(submitted: (details: BrnFormSubmitDetails) => void): BrnFormCell {
	const injector = inject(Injector);
	const run = (command: BrnFormCommand<Event, BrnFormFieldRef>): void => {
		switch (command.type) {
			case 'validate-fields': {
				for (const field of command.fields) field.requestValidation(command.submit);
				return;
			}
			case 'settle-submit': {
				program.send({
					type: 'fields-settled',
					cause: command.cause,
					blocked: blockedInOrder(command.fields),
				});
				return;
			}
			case 'prevent-submit': {
				command.cause.preventDefault();
				command.cause.stopImmediatePropagation();
				return;
			}
			case 'emit-submit': {
				if (command.preventDefault) command.cause.preventDefault();
				submitted({ values: valuesOf(command.fields), event: command.cause, reason: 'none' });
				return;
			}
			case 'await-render': {
				afterNextRender(
					() => {
						program.send({ type: 'render-passed' });
					},
					{ injector },
				);
				return;
			}
			case 'reset-fields': {
				for (const field of command.fields) field.resetObserved();
				return;
			}
			case 'read-invalid': {
				program.send({ type: 'invalid-read', blocked: blockedInOrder(command.fields) });
				return;
			}
			case 'notify-errors': {
				command.field.formErrorsChanged(command.errors);
				return;
			}
			case 'notify-trigger': {
				for (const field of command.fields) field.formTriggerChanged(command.trigger);
				return;
			}
			case 'focus-field': {
				const target = command.field.focusTarget();
				if (target !== null) brnFieldFocusInvalid(target);
				return;
			}
		}
	};
	const program = brnProgram<
		BrnFormState<BrnFormFieldRef>,
		BrnFormEvent<Event, BrnFormFieldRef>,
		BrnFormCommand<Event, BrnFormFieldRef>,
		BrnFormResult
	>({ initial: BRN_FORM_INITIAL, update: nextBrnFormState, run });
	inject(DestroyRef).onDestroy(() => {
		program.send({ type: 'destroyed' });
	});
	return {
		program,
		values: () => {
			const state = untracked(program.state);
			return state.kind === 'destroyed' ? {} : valuesOf(state.fields.map((entry) => entry.field));
		},
		registry: {
			fieldRegistered: (source, name, field) => {
				program.send({ type: 'field-registered', source, name, field });
			},
			fieldRenamed: (source, name) => {
				program.send({ type: 'field-renamed', source, name });
			},
			fieldUnregistered: (source) => {
				program.send({ type: 'field-unregistered', source });
			},
		},
	};
}
