export type BrnModifierKey = 'Shift' | 'Control' | 'Alt' | 'Meta';

export interface BrnModifierFlags {
	readonly shiftKey: boolean;
	readonly ctrlKey: boolean;
	readonly altKey: boolean;
	readonly metaKey: boolean;
}

const MODIFIERS: readonly (readonly [BrnModifierKey, (flags: BrnModifierFlags) => boolean])[] = [
	['Shift', (flags) => flags.shiftKey],
	['Control', (flags) => flags.ctrlKey],
	['Alt', (flags) => flags.altKey],
	['Meta', (flags) => flags.metaKey],
];

export function brnModifiersOf(flags: BrnModifierFlags): readonly BrnModifierKey[] {
	return MODIFIERS.filter(([, held]) => held(flags)).map(([modifier]) => modifier);
}
