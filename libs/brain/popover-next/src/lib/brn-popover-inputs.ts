import { type SimpleChange } from '@angular/core';
import {
	type BrnMs,
	brnMs,
	brnOptionalBoolean,
	brnPointerTypeOf,
	type BrnPressPolicies,
	type BrnPressPolicy,
	type BrnPx,
	brnPx,
} from '@spartan-ng/brain/core';
import type { BrnFinalFocus } from './brn-popover-api';
import type { BrnInitialEntry } from './brn-popover-behavior';
import type { BrnPopoverInstant } from './model/brn-popover-derived';
import { type BrnPopoverEvent, type BrnPressInput, type BrnTriggerId, toBrnTriggerId } from './model/brn-popover-model';
import type { BrnOutsidePressSetting } from './model/brn-popover-outside-press';
import type { BrnPopoverFinalFocus } from './model/brn-popover-step-model';
import type { BrnAlign, BrnOffset, BrnSideSetting } from './positioning/brn-placement';

const sides: readonly BrnSideSetting[] = ['top', 'right', 'bottom', 'left', 'inline-start', 'inline-end'];
const aligns: readonly BrnAlign[] = ['start', 'center', 'end'];

function toNumber(name: string, value: unknown): number | undefined {
	if (value === undefined || value === null || value === '') return undefined;
	const number = typeof value === 'number' ? value : Number(value);
	if (!Number.isFinite(number)) {
		throw new Error(
			`BrnPopover: ${name} must be a number of pixels, got "${String(value)}". ` +
				'The popover is positioned in pixels. ' +
				`Fix: set \`${name}\` to a number, such as \`8\`.`,
		);
	}
	return number;
}

export function brnPixels(name: string): (value: unknown) => number | undefined {
	return (value) => toNumber(name, value);
}

export function brnChangedLater(change: SimpleChange | undefined): boolean {
	return change !== undefined && !change.firstChange;
}

export function brnOffsetInput(name: string): (value: unknown) => BrnOffset | undefined {
	return (value) => (typeof value === 'function' ? (value as BrnOffset) : toNumber(name, value));
}

export const brnSideOffsetInput = brnOffsetInput('sideOffset');

export const brnAlignOffsetInput = brnOffsetInput('alignOffset');

export function brnPositivePixels(name: string): (value: unknown) => BrnPx | undefined {
	return (value) => {
		const number = toNumber(name, value);
		if (number !== undefined && number < 0) {
			throw new Error(
				`BrnPopover: ${name} must be 0 or more pixels, got ${number}. ` +
					'A negative distance cannot be laid out. ' +
					`Fix: set \`${name}\` to \`0\` or more.`,
			);
		}
		return number === undefined ? number : brnPx(number);
	};
}

function isOneOf<Value extends string>(options: readonly Value[], value: unknown): value is Value {
	return options.some((option) => option === value);
}

function oneOf<Value extends string>(name: string, options: readonly Value[]): (value: unknown) => Value | undefined {
	return (value) => {
		if (value === undefined || value === null || value === '') return undefined;
		if (isOneOf(options, value)) return value;
		throw new Error(
			`BrnPopover: ${name} must be one of ${options.join(', ')}, got "${String(value)}". ` +
				'The popover knows only these values. ' +
				`Fix: set \`${name}\` to one of \`${options.join('`, `')}\`.`,
		);
	};
}

export function brnMilliseconds(name: string, fallback: number): (value: unknown) => number {
	return (value) => {
		if (value === undefined || value === null || value === '') return fallback;
		const number = typeof value === 'number' ? value : Number(value);
		if (!Number.isFinite(number) || number < 0) {
			throw new Error(
				`BrnPopover: ${name} must be 0 or more milliseconds, got "${String(value)}". ` +
					'A delay is a duration in milliseconds. ' +
					`Fix: set \`${name}\` to \`0\` or more.`,
			);
		}
		return number;
	};
}

export function brnMsInput(name: string, fallback: number): (value: unknown) => BrnMs {
	const read = brnMilliseconds(name, fallback);
	return (value) => brnMs(read(value));
}

export function brnOptionalMilliseconds(name: string): (value: unknown) => number | undefined {
	return (value) =>
		value === undefined || value === null || value === '' ? undefined : brnMilliseconds(name, 0)(value);
}

export function brnModalInput(value: unknown): boolean | 'trap-focus' | undefined {
	if (value === 'trap-focus') return value;
	if (value === undefined || value === null || value === '' || typeof value === 'boolean') {
		return brnOptionalBoolean(value);
	}
	throw new Error(
		`BrnPopover: modal must be one of true, false, trap-focus, got "${String(value)}". ` +
			'The popover knows only these modes. ' +
			'Fix: set `modal` to `true`, `false` or `trap-focus`.',
	);
}

export const brnSideInput = oneOf('side', sides);
export const brnAlignInput = oneOf('align', aligns);

const policies: readonly BrnPressPolicy[] = ['intentional', 'sloppy'];
const outsidePressWord = oneOf('outsidePress', ['component', ...policies]);

function isPressPolicies(value: unknown): value is BrnPressPolicies {
	return (
		typeof value === 'object' &&
		value !== null &&
		'mouse' in value &&
		'touch' in value &&
		isOneOf(policies, value.mouse) &&
		isOneOf(policies, value.touch)
	);
}

export function brnPolicyInput(value: unknown): BrnOutsidePressSetting | undefined {
	return isPressPolicies(value) ? value : outsidePressWord(value);
}

export function brnFinalFocusMode(value: BrnFinalFocus, trigger: BrnPopoverFinalFocus): BrnPopoverFinalFocus {
	if (value === true) return trigger;
	if (value === false || value === null) return { kind: 'none' };
	return { kind: 'custom' };
}

export function brnPressInput(event: MouseEvent): BrnPressInput {
	if (event.type === 'click' && event.detail === 0) return 'keyboard';
	return event instanceof PointerEvent ? brnPointerTypeOf(event) : 'mouse';
}

export interface BrnTriggerChoice {
	triggerId(): string | null | undefined;
	defaultTriggerId(): string | undefined;
	readonly parts: { soleTrigger(): BrnTriggerId | undefined };
}

export function brnControlledTrigger(popover: BrnTriggerChoice): BrnTriggerId | null {
	const id = popover.triggerId() ?? popover.parts.soleTrigger();
	return id === undefined ? null : toBrnTriggerId(id);
}

export function brnInitialTrigger(popover: BrnTriggerChoice): BrnTriggerId | null {
	const id = popover.triggerId() ?? popover.defaultTriggerId() ?? popover.parts.soleTrigger();
	return id === undefined ? null : toBrnTriggerId(id);
}

interface BrnEntryBehavior {
	initialEntry(): BrnInitialEntry;
	inheritedInstant(): BrnPopoverInstant | null;
}

type BrnPartsSettled = Extract<BrnPopoverEvent, { type: 'parts-settled' | 'parts-settled-entering' }>;

export function brnPartsSettled(
	popover: BrnTriggerChoice & { readonly behavior: BrnEntryBehavior },
): () => BrnPartsSettled {
	switch (popover.behavior.initialEntry()) {
		case 'still': {
			return () => ({ type: 'parts-settled', trigger: brnInitialTrigger(popover) });
		}
		case 'with-parent': {
			return () => ({
				type: 'parts-settled-entering',
				trigger: brnInitialTrigger(popover),
				instant: popover.behavior.inheritedInstant(),
			});
		}
	}
}
