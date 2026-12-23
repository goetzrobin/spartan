import type { Provider } from '@angular/core';
import { brnConfig } from './brn-config';

export interface BrnProgramConfig {
	readonly roundLimit: number;
}

export const BRN_PROGRAM_DEFAULTS: BrnProgramConfig = { roundLimit: 10_000 };

const programConfig = brnConfig<BrnProgramConfig>('BrnProgramConfig', BRN_PROGRAM_DEFAULTS);

export function provideBrnProgramConfig(config: Partial<BrnProgramConfig>): Provider {
	const { roundLimit } = config;
	if (roundLimit !== undefined && (!Number.isInteger(roundLimit) || roundLimit < 1)) {
		throw new RangeError(
			`provideBrnProgramConfig: roundLimit must be a whole number of 1 or more, got "${String(roundLimit)}". It is how many rounds of events may follow from one event before a program stops with an error. Fix: set \`roundLimit\` to a whole number such as ${BRN_PROGRAM_DEFAULTS.roundLimit}, or leave it out.`,
		);
	}
	return programConfig.provide(config);
}

export function injectBrnProgramConfig(): BrnProgramConfig {
	return programConfig.inject();
}
