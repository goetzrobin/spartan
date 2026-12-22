import {
	afterNextRender,
	computed,
	DestroyRef,
	ErrorHandler,
	inject,
	Injector,
	NgZone,
	type Signal,
	untracked,
} from '@angular/core';
import { brnMs, type BrnProgram, brnProgram, type BrnTimeCommand, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { brnFieldBinders } from './brn-field-binders';
import { injectBrnFieldSettings } from './brn-field-config';
import { brnFieldDisplayListeners } from './brn-field-display-listeners';
import { brnFieldInspectCustomValidity, brnFieldReadNative, brnFieldSetCustomValidity } from './brn-field-dom';
import { type BrnFieldReports, brnFieldReports } from './brn-field-reports';
import {
	BRN_FIELDSET,
	BRN_FORM,
	type BrnFieldProgramCommand,
	type BrnFieldProgramEvent,
	type BrnFieldProgramState,
	type BrnFieldRef,
	type BrnFieldValidateFn,
	type BrnFieldValidateResult,
	type BrnFieldWatcher,
} from './brn-field-token';
import { brnFieldWatchers } from './brn-field-watchers';
import { brnInitialFieldState } from './model/brn-field-initial';
import {
	type BrnFieldContext,
	type BrnFieldNativeValidation,
	type BrnFieldResult,
	type BrnFieldValidationMode,
} from './model/brn-field-model';
import { brnFieldControlOf, brnFieldFormErrorsOf, brnFieldHandleOf, brnFieldNameOf } from './model/brn-field-reads';
import { nextBrnFieldState } from './model/brn-field-steps';
import { brnFieldFacts, brnFieldMarks, brnFieldSnapshot, brnFieldValidityOf } from './model/brn-field-views';

const DEBOUNCE = 'validation-debounce';
const SUBMIT_WAIT = 'submit-wait';
const NO_DEBOUNCE = brnMs(0);

type FieldWait = Extract<BrnTimeCommand<typeof DEBOUNCE | typeof SUBMIT_WAIT>, { readonly type: 'after-delay' }>;

export interface BrnFieldCellOptions {
	readonly native: BrnFieldNativeValidation;
	readonly mode: BrnFieldValidationMode;
	validate(): BrnFieldValidateFn | null;
	renamed(name: string | null): void;
}

export interface BrnFieldCell {
	readonly program: BrnProgram<BrnFieldProgramState, BrnFieldProgramEvent, BrnFieldResult>;
	readonly ref: BrnFieldRef;
	readonly reports: BrnFieldReports;
}

function errorsOf(result: BrnFieldValidateResult): readonly string[] {
	if (result === null || result === undefined) return [];
	return (typeof result === 'string' ? [result] : result).filter((message) => message.length > 0);
}

type BrnFieldAttempt =
	| { readonly kind: 'returned'; readonly result: ReturnType<BrnFieldValidateFn> }
	| { readonly kind: 'threw'; readonly error: unknown };

function attempted(validate: () => ReturnType<BrnFieldValidateFn>): BrnFieldAttempt {
	try {
		return { kind: 'returned', result: validate() };
	} catch (error) {
		return { kind: 'threw', error };
	}
}

function deferred(result: unknown): result is Promise<BrnFieldValidateResult> {
	return typeof result === 'object' && result !== null && 'then' in result;
}

export function brnFieldCell(options: BrnFieldCellOptions): BrnFieldCell {
	const form = inject(BRN_FORM, { optional: true });
	const fieldset = inject(BRN_FIELDSET, { optional: true });
	const destroyRef = inject(DestroyRef);
	const injector = inject(Injector);
	const appErrors = inject(ErrorHandler);
	const reportLater = (error: unknown): void => {
		queueMicrotask(() => {
			appErrors.handleError(error);
		});
	};

	const name: Signal<string | null> = computed(() => brnFieldNameOf(program.state()));
	const formErrors = computed(() => brnFieldFormErrorsOf(program.state()));
	const fixed: BrnFieldContext = {
		native: options.native,
		...injectBrnFieldSettings(options.mode),
	};
	const context = computed<BrnFieldContext>(() => fixed);
	const disabledWatchers = brnFieldWatchers();
	const displayWatchers = brnFieldDisplayListeners();
	const binders = brnFieldBinders();
	const fieldsetWatcher: BrnFieldWatcher = {
		disabledChanged: (disabled) => {
			program.send({ type: 'fieldset-disabled-changed', disabled });
		},
	};
	const controlValue = (): unknown => brnFieldHandleOf(brnFieldControlOf(untracked(program.state)))?.value() ?? null;

	const time = new BrnTimeExecutor<FieldWait>({
		destroyRef,
		zone: inject(NgZone),
		finished: (ended) => {
			switch (ended.token) {
				case DEBOUNCE: {
					program.send({ type: 'wait-elapsed' });
					return;
				}
				case SUBMIT_WAIT: {
					program.send({ type: 'submit-wait-ended', value: controlValue() });
					return;
				}
			}
		},
	});

	const run = (command: BrnFieldProgramCommand): void => {
		switch (command.type) {
			case 'start-timer': {
				time.run({ type: 'after-delay', delay: command.duration, token: DEBOUNCE });
				return;
			}
			case 'await-submit': {
				time.run({ type: 'after-delay', delay: NO_DEBOUNCE, token: SUBMIT_WAIT });
				return;
			}
			case 'await-render': {
				afterNextRender(
					() => {
						program.send({ type: 'render-passed', value: controlValue() });
					},
					{ injector },
				);
				return;
			}
			case 'cancel-timer': {
				time.cancel(DEBOUNCE);
				return;
			}
			case 'cancel-submit-wait': {
				time.cancel(SUBMIT_WAIT);
				return;
			}
			case 'read-validity': {
				program.send({
					type: 'validity-read',
					id: command.id,
					value: command.value,
					phase: command.phase,
					native: brnFieldReadNative(brnFieldHandleOf(command.control)),
				});
				return;
			}
			case 'run-validator': {
				const handle = brnFieldHandleOf(command.control);
				const attempt = attempted(() => {
					const own = untracked(name);
					const values = form?.values() ?? (own === null ? {} : { [own]: command.value });
					return options.validate()?.(command.value, values) ?? null;
				});
				if (attempt.kind === 'threw') {
					program.send({ type: 'validator-failed', id: command.id });
					reportLater(attempt.error);
					return;
				}
				const { result } = attempt;
				if (!deferred(result)) {
					program.send({
						type: 'validator-returned',
						id: command.id,
						errors: errorsOf(result),
						native: brnFieldReadNative(handle),
					});
					return;
				}
				program.send({ type: 'validator-deferred', id: command.id, native: brnFieldReadNative(handle) });
				result.then(
					(settled) => {
						if (destroyRef.destroyed) return;
						program.send({
							type: 'validator-returned',
							id: command.id,
							errors: errorsOf(settled),
							native: brnFieldReadNative(handle),
						});
					},
					(error: unknown) => {
						if (!destroyRef.destroyed) program.send({ type: 'validator-failed', id: command.id });
						reportLater(error);
					},
				);
				return;
			}
			case 'set-custom-validity': {
				brnFieldSetCustomValidity(brnFieldHandleOf(command.control), command.target, command.message);
				return;
			}
			case 'inspect-custom-validity': {
				const custom = command.custom;
				program.send({
					type: 'custom-validity-inspected',
					custom,
					then: command.then,
					...brnFieldInspectCustomValidity(brnFieldHandleOf(command.control), custom.target),
				});
				return;
			}
			case 'clear-form-error': {
				form?.clearError(command.name);
				return;
			}
			case 'report-name': {
				options.renamed(command.name);
				return;
			}
			case 'report-disabled': {
				disabledWatchers.ownChanged(command.disabled);
				return;
			}
			case 'report-display': {
				displayWatchers.changed();
				return;
			}
			case 'bind-forms-events': {
				binders.bind(command.source, command.bound);
				return;
			}
			case 'offer-forms-claim': {
				binders.offer(command.except);
				return;
			}
		}
	};

	const program = brnProgram<BrnFieldProgramState, BrnFieldProgramEvent, BrnFieldProgramCommand, BrnFieldResult>({
		initial: brnInitialFieldState(),
		update: (state, event) => nextBrnFieldState(state, event, fixed),
		run,
	});

	fieldset?.watch(fieldsetWatcher);
	destroyRef.onDestroy(() => {
		fieldset?.unwatch(fieldsetWatcher);
		program.send({ type: 'destroyed' });
	});

	const facts = computed(() => brnFieldFacts(program.state(), context()));
	const ref: BrnFieldRef = {
		state: program.state,
		context,
		facts,
		marks: computed(() => brnFieldMarks(facts())),
		validity: computed(() => brnFieldValidityOf(program.state(), context())),
		name,
		disabled: computed(() => facts().disabled),
		formErrors,
		snapshot: computed(() => brnFieldSnapshot(program.state(), context())),
		send: (event) => {
			program.send(event);
		},
		watchDisabled: disabledWatchers.join,
		unwatchDisabled: disabledWatchers.leave,
		watchDisplay: displayWatchers.join,
		unwatchDisplay: displayWatchers.leave,
	};
	return {
		program,
		ref,
		reports: brnFieldReports(program, binders),
	};
}
