import type {
	BrnHoverPatience,
	BrnPopoverCommand,
	BrnPopoverMode,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

export const BRN_PATIENT_CLICK_MS = 500;

export const BRN_PATIENT_TIMER: BrnPopoverCommand = {
	type: 'start-timer',
	timer: 'patient-click',
	ms: BRN_PATIENT_CLICK_MS,
	trigger: null,
};

export function brnPatienceCommands(mode: Extract<BrnPopoverMode, { kind: 'hovering' }>): BrnPopoverCommand[] {
	switch (mode.phase) {
		case 'impatient': {
			return [{ type: 'start-timer', timer: 'patient-click', ms: BRN_PATIENT_CLICK_MS, trigger: null }];
		}
		case 'held':
		case 'patient':
		case 'crossing':
		case 'nested':
		case 'interacted':
		case 'away':
		case 'leaving': {
			return [];
		}
	}
}

function patientNow(patience: BrnHoverPatience): BrnHoverPatience {
	switch (patience) {
		case 'impatient': {
			return 'patient';
		}
		case 'held':
		case 'patient': {
			return patience;
		}
	}
}

function settled(state: OpenState): BrnPopoverStep {
	return { state, commands: [], request: null };
}

export function brnPatienceElapsed(state: OpenState): BrnPopoverStep {
	const mode = state.mode;
	if (mode.kind !== 'hovering') return settled(state);
	switch (mode.phase) {
		case 'impatient':
		case 'held':
		case 'patient': {
			return settled({ ...state, mode: { kind: 'hovering', phase: patientNow(mode.phase) } });
		}
		case 'crossing':
		case 'nested':
		case 'interacted': {
			return settled({ ...state, mode: { ...mode, patience: patientNow(mode.patience) } });
		}
		case 'away':
		case 'leaving': {
			return settled(state);
		}
	}
}
