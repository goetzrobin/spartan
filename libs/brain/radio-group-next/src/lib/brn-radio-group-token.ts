import { inject, InjectionToken, Injector, type Signal } from '@angular/core';
import type { BrnProgramOutcome } from '@spartan-ng/brain/core';
import type { BrnFormControlMemberInput, BrnFormControlOptions } from '@spartan-ng/brain/form-control-next';
import type { BrnRadioGroupCommand, BrnRadioGroupEvent, BrnRadioGroupResult } from './model/brn-radio-group-model';
import type { BrnRadioState } from './model/brn-radio-model';
import type { BrnRadioControlFacts, BrnRadioMarks } from './model/brn-radio-views';

export type BrnRadioCompareWith<Value> = (a: Value, b: Value) => boolean;

export interface BrnRadioTarget {
	readonly buttonId: Signal<string>;
	readonly checked: Signal<boolean>;
	readonly disabled: Signal<boolean>;
	displayChanged(): void;
	memberInput(): BrnFormControlMemberInput | null;
}

export type BrnRadioGroupProgramEvent = BrnRadioGroupEvent<BrnRadioTarget, unknown, Event>;
export type BrnRadioGroupProgramCommand = BrnRadioGroupCommand<BrnRadioTarget, unknown, Event>;

export interface BrnRadioGroupRef {
	readonly value: Signal<unknown>;
	readonly compareWith: Signal<BrnRadioCompareWith<never>>;
	readonly disabled: Signal<boolean>;
	readonly readonly: Signal<boolean>;
	readonly required: Signal<boolean>;
	readonly name: Signal<string | null>;
	readonly form: Signal<string | undefined>;
	readonly facts: Signal<BrnRadioControlFacts>;
	readonly fieldDescribedBy: Signal<string | null>;
	send(event: BrnRadioGroupProgramEvent): BrnProgramOutcome<BrnRadioGroupResult>;
}

export interface BrnRadioIndicatorRef {
	readonly element: HTMLElement;
}

export interface BrnRadioPresenceRef {
	mount(): void;
	unmount(): void;
}

export interface BrnRadioButtonRef {
	sync(checked: boolean, disabled: boolean): void;
	idChanged(): void;
}

export type BrnRadioProgramState = BrnRadioState<BrnRadioIndicatorRef, BrnRadioPresenceRef, BrnRadioButtonRef>;

export interface BrnRadioRef extends BrnRadioTarget {
	readonly checked: Signal<boolean>;
	readonly disabled: Signal<boolean>;
	readonly readonly: Signal<boolean>;
	readonly required: Signal<boolean>;
	readonly blocked: Signal<boolean>;
	readonly marks: Signal<BrnRadioMarks>;
	readonly serializedValue: Signal<string>;
	readonly value: Signal<unknown>;
	readonly tabIndex: Signal<number | undefined>;
	readonly ariaLabel: Signal<string | undefined>;
	readonly ariaLabelledby: Signal<string | undefined>;
	readonly describedBy: Signal<string | null>;
}

export const BRN_RADIO_GROUP = new InjectionToken<BrnRadioGroupRef>('BrnRadioGroup');

export const BRN_RADIO = new InjectionToken<BrnRadioRef>('BrnRadio');

export function injectBrnRadio(part: string): BrnRadioRef {
	const radio = inject(BRN_RADIO, { optional: true });
	if (radio === null) {
		throw new Error(
			`${part}: BrnRadio is missing. Radio parts must be placed within <brn-radio> or [brnRadioRoot]. Fix: wrap ${part} in \`<brn-radio>\` or an element with \`brnRadioRoot\`.`,
		);
	}
	return radio;
}

const ID_PREFIX = 'brn-radio-group-';

function same(a: unknown, b: unknown): boolean {
	return a === b;
}

export function brnRadioValuesEqual(a: unknown, b: unknown, compareWith: BrnRadioCompareWith<never>): boolean {
	if (a === undefined || b === undefined) return same(a, b);
	return (compareWith as BrnRadioCompareWith<unknown>)(a, b);
}

export function brnRadioGroupControlOptions(): BrnFormControlOptions<unknown> {
	const injector = inject(Injector);
	return {
		idPrefix: ID_PREFIX,
		equalProposal: 'refused',
		empty: undefined,
		touchesOnChange: true,
		parse: (raw) => raw,
		equal: (a, b) => brnRadioValuesEqual(a, b, injector.get(BRN_RADIO_GROUP).compareWith()),
	};
}

export const BRN_RADIO_DEFAULT_COMPARE: BrnRadioCompareWith<unknown> = same;
