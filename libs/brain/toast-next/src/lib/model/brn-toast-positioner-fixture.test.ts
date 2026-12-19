import { brnPx } from '@spartan-ng/brain/core/pure';
import type { BrnFloatSettings, BrnPlacement } from '@spartan-ng/brain/popover-next';
import type { BrnToastAnchoring } from './brn-toast-anchoring';
import {
	brnInitialToastPositioner,
	type BrnToastPositionerEvent,
	type BrnToastPositionerState,
	type BrnToastPositionerStep,
	brnToastPositionerUpdate,
} from './brn-toast-positioner';

export type TestPositionerState = BrnToastPositionerState<string, string>;
export type TestPositionerEvent = BrnToastPositionerEvent<string, string>;

export const SETTINGS: BrnFloatSettings = {
	side: 'top',
	align: 'center',
	sideOffset: 0,
	alignOffset: 0,
	collisionPadding: brnPx(5),
	arrowPadding: brnPx(5),
	sideCollision: 'flip',
	alignCollision: 'flip',
	fallbackAxisSide: 'end',
};

export function anchoring(anchor: string, settings: Partial<BrnFloatSettings> = {}): BrnToastAnchoring<string> {
	return { anchor, settings: { ...SETTINGS, ...settings }, tracking: true };
}

export function props(value: BrnToastAnchoring<string> | null): TestPositionerEvent {
	return { type: 'props-changed', anchoring: value, settings: value === null ? SETTINGS : value.settings };
}

export function placement(side: BrnPlacement['physicalSide'], align: BrnPlacement['align'] = 'center'): BrnPlacement {
	return { side, physicalSide: side, align };
}

export function runPositioner(events: readonly TestPositionerEvent[]): BrnToastPositionerStep<string, string> {
	return events.reduce<BrnToastPositionerStep<string, string>>(
		(step, event) => {
			const next = brnToastPositionerUpdate(step.state, event);
			return { state: next.state, commands: [...step.commands, ...next.commands] };
		},
		{ state: brnInitialToastPositioner<string, string>(SETTINGS), commands: [] },
	);
}

export function describePositioner(state: TestPositionerState): string {
	const float = state.float;
	const arrow = state.arrow ?? '-';
	switch (float.kind) {
		case 'idle': {
			return `${state.stage}:idle:${arrow}`;
		}
		case 'following': {
			return `${state.stage}:following#${float.token}:${float.follow.anchoring.anchor}:${arrow}`;
		}
		case 'placed': {
			const at = `${float.placement.side}-${float.placement.align}`;
			return `${state.stage}:placed#${float.token}:${float.follow.anchoring.anchor}:${at}:${arrow}`;
		}
	}
}
