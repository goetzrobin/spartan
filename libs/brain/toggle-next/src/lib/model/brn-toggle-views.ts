import type { BrnFormControlGovernance } from '@spartan-ng/brain/form-control-next';
import type { BrnToggleDataState, BrnToggleGroupFacts } from './brn-toggle-model';

export function brnToggleHasValue(value: unknown): boolean {
	return value !== undefined && value !== null && value !== '';
}

export function brnToggleGroupValue(value: unknown, id: string): unknown {
	return brnToggleHasValue(value) ? value : id;
}

export function brnToggleGroupedDisabled(grouped: boolean, disabled: boolean): boolean | null {
	return grouped ? disabled : null;
}

export function brnToggleGovernance(group: BrnToggleGroupFacts | null): BrnFormControlGovernance<boolean> {
	return group === null ? { kind: 'own' } : { kind: 'governed', value: group.pressed, locked: !group.releasable };
}

export function brnToggleDataState(pressed: boolean): BrnToggleDataState {
	return pressed ? 'on' : 'off';
}
