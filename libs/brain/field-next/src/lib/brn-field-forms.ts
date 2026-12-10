import {
	AbstractControl,
	type ControlContainer,
	FormGroupDirective,
	FormResetEvent,
	type NgControl,
	NgForm,
	NgModel,
	type ValidationErrors,
} from '@angular/forms';
import { ErrorStateMatcher } from '@spartan-ng/brain/forms';
import { merge, EMPTY as NO_EVENTS, Observable } from 'rxjs';
import type {
	BrnFieldFormsBound,
	BrnFieldFormsFacts,
	BrnFieldFormsStatus,
	BrnFieldIssue,
} from './model/brn-field-model';

export type BrnFieldFormsStyle = 'reactive' | 'template' | 'signal';

export interface BrnFieldFormsAdapter {
	readonly style: BrnFieldFormsStyle;
	observe(): BrnFieldFormsFacts | null;
	events(bound: BrnFieldFormsBound): Observable<unknown>;
	resets(event: unknown): boolean;
	follows(bound: BrnFieldFormsBound): boolean;
	readonly evented: boolean;
}

interface Messaged {
	readonly message: unknown;
}

interface Submittable {
	readonly submitted: boolean;
}

const NO_ERRORS: readonly BrnFieldIssue[] = [];
const EMPTY = '';
const SUBMITTED = 'submitted';
const EVENTS = 'events';

function statusOf(control: Pick<AbstractControl, 'disabled' | 'pending' | 'invalid'>): BrnFieldFormsStatus {
	if (control.disabled) return 'disabled';
	if (control.pending) return 'pending';
	return control.invalid ? 'invalid' : 'valid';
}

function messaged(detail: unknown): detail is Messaged {
	return typeof detail === 'object' && detail !== null && 'message' in detail;
}

function submittable(form: unknown): form is Submittable {
	return typeof form === 'object' && form !== null && SUBMITTED in form;
}

function validatorMessage(detail: unknown): string {
	return typeof detail === 'string' ? detail : EMPTY;
}

function signalMessage(detail: unknown): string {
	return messaged(detail) && typeof detail.message === 'string' ? detail.message : EMPTY;
}

function errorsOf(errors: ValidationErrors | null, message: (detail: unknown) => string): readonly BrnFieldIssue[] {
	if (errors === null) return NO_ERRORS;
	return Object.entries(errors).map(([key, detail]) => ({ key, message: message(detail) }));
}

function submittedOf(container: ControlContainer | null): boolean {
	const form: unknown = container?.formDirective ?? null;
	return submittable(form) && form.submitted;
}

function filledBy(value: unknown): boolean {
	if (value === null || value === undefined || value === EMPTY || value === false) return false;
	return !Array.isArray(value) || value.length > 0;
}

function controlOf(ngControl: NgControl): AbstractControl | null {
	const control: AbstractControl | null | undefined = ngControl.control;
	return control ?? null;
}

function formOf(container: ControlContainer | null): AbstractControl | null {
	const directive: unknown = container?.formDirective ?? null;
	return directive instanceof NgForm || directive instanceof FormGroupDirective ? directive.form : null;
}

function formEvents(bound: BrnFieldFormsBound): Observable<unknown> {
	const { control, form } = bound;
	if (!(control instanceof AbstractControl)) return NO_EVENTS;
	const own: unknown = Reflect.get(control, EVENTS);
	if (!(own instanceof Observable)) return NO_EVENTS;
	return !(form instanceof AbstractControl) || form === control ? own : merge(own, form.events);
}

function follows(ngControl: NgControl, container: ControlContainer | null, bound: BrnFieldFormsBound): boolean {
	return bound.control === controlOf(ngControl) && bound.form === formOf(container);
}

function ownReset(ngControl: NgControl, event: unknown): boolean {
	return event instanceof FormResetEvent && event.source === controlOf(ngControl);
}

function matchedBy(
	matcher: ErrorStateMatcher,
	control: AbstractControl,
	container: ControlContainer | null,
): boolean | null {
	if (Object.getPrototypeOf(matcher) === ErrorStateMatcher.prototype) return null;
	const form = container?.formDirective ?? null;
	return matcher.isInvalid(control, form instanceof NgForm || form instanceof FormGroupDirective ? form : null);
}

function controlFacts(
	control: AbstractControl,
	container: ControlContainer | null,
	matcher: ErrorStateMatcher,
	message: (detail: unknown) => string,
): BrnFieldFormsFacts {
	return {
		status: statusOf(control),
		touched: control.touched,
		dirty: control.dirty,
		submitted: submittedOf(container),
		filled: filledBy(control.value),
		matched: matchedBy(matcher, control, container),
		tracksSubmit: true,
		errors: errorsOf(control.errors, message),
		control,
		form: formOf(container),
	};
}

export function brnReactiveFormsAdapter(
	ngControl: NgControl,
	container: ControlContainer | null,
	matcher: ErrorStateMatcher,
): BrnFieldFormsAdapter {
	return {
		style: 'reactive',
		evented: true,
		events: formEvents,
		follows: (bound) => follows(ngControl, container, bound),
		resets: (event) => ownReset(ngControl, event),
		observe: () => {
			const control = controlOf(ngControl);
			return control === null ? null : controlFacts(control, container, matcher, validatorMessage);
		},
	};
}

export function brnTemplateFormsAdapter(
	ngControl: NgControl,
	container: ControlContainer | null,
	matcher: ErrorStateMatcher,
): BrnFieldFormsAdapter {
	return {
		style: 'template',
		evented: true,
		events: formEvents,
		follows: (bound) => follows(ngControl, container, bound),
		resets: (event) => ownReset(ngControl, event),
		observe: () => {
			const control = controlOf(ngControl);
			return control === null ? null : controlFacts(control, container, matcher, validatorMessage);
		},
	};
}

export function brnSignalFormsAdapter(ngControl: NgControl): BrnFieldFormsAdapter {
	return {
		style: 'signal',
		evented: false,
		events: () => NO_EVENTS,
		follows: () => true,
		resets: () => false,
		observe: () => {
			const control = controlOf(ngControl);
			if (control === null) return null;
			return {
				status: statusOf(control),
				touched: control.touched,
				dirty: control.dirty,
				submitted: false,
				filled: filledBy(control.value),
				matched: null,
				tracksSubmit: false,
				errors: errorsOf(control.errors, signalMessage),
				control,
				form: null,
			};
		},
	};
}

export function brnFieldFormsAdapter(
	ngControl: NgControl | null,
	container: ControlContainer | null,
	matcher: ErrorStateMatcher,
): BrnFieldFormsAdapter | null {
	if (ngControl === null) return null;
	if (ngControl instanceof NgModel) return brnTemplateFormsAdapter(ngControl, container, matcher);
	const interop: unknown = ngControl.control;
	return interop === ngControl
		? brnSignalFormsAdapter(ngControl)
		: brnReactiveFormsAdapter(ngControl, container, matcher);
}
