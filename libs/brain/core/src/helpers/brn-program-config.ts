import type { Provider } from '@angular/core';
import { brnConfig } from './brn-config';

export interface BrnProgramConfig {
	readonly roundLimit: number;
	readonly eventLimit: number;
}

export const BRN_PROGRAM_DEFAULTS: BrnProgramConfig = { roundLimit: 10_000, eventLimit: 100_000 };

const LIMITS: Readonly<Record<keyof BrnProgramConfig, string>> = {
	roundLimit: 'how many rounds of events may follow from one event',
	eventLimit: 'how many events a program may handle for one event, that one included',
};

const programConfig = brnConfig<BrnProgramConfig>('BrnProgramConfig', BRN_PROGRAM_DEFAULTS);

function checkLimit(name: keyof BrnProgramConfig, value: number | undefined): void {
	if (value === undefined || (Number.isInteger(value) && value >= 1)) return;
	throw new RangeError(
		`provideBrnProgramConfig: ${name} must be a whole number of 1 or more, got "${String(value)}". It is ${LIMITS[name]} before the program stops with an error. Fix: set \`${name}\` to a whole number such as ${BRN_PROGRAM_DEFAULTS[name]}, or leave it out.`,
	);
}

export function provideBrnProgramConfig(config: Partial<BrnProgramConfig>): Provider {
	checkLimit('roundLimit', config.roundLimit);
	checkLimit('eventLimit', config.eventLimit);
	return programConfig.provide(config);
}

export function injectBrnProgramConfig(): BrnProgramConfig {
	return programConfig.inject();
}
