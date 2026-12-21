export type BrnModifierKey = 'Shift' | 'Control' | 'Alt' | 'Meta';

export interface BrnHeldModifiers {
	readonly shiftKey: boolean;
	readonly ctrlKey: boolean;
	readonly altKey: boolean;
	readonly metaKey: boolean;
}

export function brnModifiersOf(held: BrnHeldModifiers): readonly BrnModifierKey[] {
	const keys: readonly (readonly [BrnModifierKey, boolean])[] = [
		['Shift', held.shiftKey],
		['Control', held.ctrlKey],
		['Alt', held.altKey],
		['Meta', held.metaKey],
	];
	return keys.filter(([, down]) => down).map(([modifier]) => modifier);
}
