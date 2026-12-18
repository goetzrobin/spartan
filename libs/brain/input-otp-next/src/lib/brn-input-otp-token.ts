import { inject, InjectionToken, type Signal } from '@angular/core';
import type { BrnProgramOutcome } from '@spartan-ng/brain/core';
import type {
	BrnInputOtpCommand,
	BrnInputOtpContext,
	BrnInputOtpEntryReason,
	BrnInputOtpEvent,
	BrnInputOtpResult,
	BrnInputOtpState,
} from './model/brn-input-otp-model';
import type { BrnInputOtpInputMode } from './model/brn-input-otp-value';
import type { BrnInputOtpFacts } from './model/brn-input-otp-views';

export interface BrnInputOtpSlotRef {
	readonly element: HTMLInputElement;
}

export type BrnInputOtpProgramState = BrnInputOtpState<BrnInputOtpSlotRef>;
export type BrnInputOtpProgramEvent = BrnInputOtpEvent<BrnInputOtpSlotRef, Event>;
export type BrnInputOtpProgramCommand = BrnInputOtpCommand<BrnInputOtpSlotRef, Event>;

export interface BrnInputOtpCompleteDetails {
	readonly value: string;
	readonly reason: BrnInputOtpEntryReason;
}

export interface BrnInputOtpInvalidDetails {
	readonly value: string;
	readonly reason: BrnInputOtpEntryReason;
	readonly event: Event;
}

export type BrnInputOtpContextSettings = Omit<
	BrnInputOtpContext,
	'value' | 'disabled' | 'readonly' | 'direction' | 'android'
>;

export interface BrnInputOtpRef {
	readonly element: HTMLElement;
	readonly state: Signal<BrnInputOtpProgramState>;
	readonly value: Signal<string>;
	readonly facts: Signal<BrnInputOtpFacts>;
	readonly controlId: Signal<string>;
	readonly hiddenInputKey: string;
	readonly length: Signal<number>;
	readonly autoComplete: Signal<string>;
	readonly inputMode: Signal<BrnInputOtpInputMode | null>;
	readonly slotPattern: Signal<string | null>;
	readonly rootPattern: Signal<string | null>;
	readonly mask: Signal<boolean>;
	readonly placeholder: Signal<string | null>;
	readonly name: Signal<string | null>;
	readonly form: Signal<string | undefined>;
	readonly disabled: Signal<boolean>;
	readonly readonly: Signal<boolean>;
	readonly required: Signal<boolean>;
	readonly invalid: Signal<boolean>;
	readonly slotLabelledBy: Signal<string | null>;
	readonly contextSettings: Signal<BrnInputOtpContextSettings>;
	send(event: BrnInputOtpProgramEvent): BrnProgramOutcome<BrnInputOtpResult>;
	hiddenInput(): HTMLInputElement | null;
	invalidReported(value: string, reason: BrnInputOtpEntryReason, event: Event): void;
	completeReported(value: string, reason: BrnInputOtpEntryReason): void;
}

export const BRN_INPUT_OTP = new InjectionToken<BrnInputOtpRef>('BrnInputOtp');

export function injectBrnInputOtp(part: string): BrnInputOtpRef {
	const root = inject(BRN_INPUT_OTP, { optional: true });
	if (root === null) {
		throw new Error(
			`${part}: BrnInputOtp is missing. Input OTP parts must be placed within <brn-input-otp> or [brnInputOtpRoot]. Fix: wrap ${part} in \`<brn-input-otp>\` or an element with \`brnInputOtpRoot\`.`,
		);
	}
	return root;
}

export function brnInputOtpHandled(outcome: BrnProgramOutcome<BrnInputOtpResult>): boolean {
	switch (outcome.kind) {
		case 'queued': {
			return false;
		}
		case 'stepped': {
			return outcome.result.decision === 'handled';
		}
	}
}
