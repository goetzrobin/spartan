import type {
	BrnButtonActiveSources,
	BrnButtonAnnouncedSource,
	BrnButtonAvailability,
	BrnButtonContext,
	BrnButtonSourceRegistration,
	BrnButtonState,
} from './brn-button-model';

export const BRN_BUTTON_NO_ACTIVE_SOURCES: BrnButtonActiveSources = {
	disabled: false,
	announced: false,
	announcedAndStyled: false,
};

export function brnButtonAvailability(
	disabled: boolean,
	focusableWhenDisabled: boolean,
	sources: BrnButtonActiveSources,
): BrnButtonAvailability {
	if (sources.disabled) return 'disabled';
	if (!disabled) return 'enabled';
	return focusableWhenDisabled ? 'focusable-disabled' : 'disabled';
}

export function brnButtonAnnouncedSource(sources: BrnButtonActiveSources): BrnButtonAnnouncedSource {
	if (sources.announcedAndStyled) return 'announced-and-styled';
	return sources.announced ? 'announced' : 'none';
}

export function brnButtonContext(
	disabled: boolean,
	focusableWhenDisabled: boolean,
	sources: BrnButtonActiveSources,
): BrnButtonContext {
	return {
		availability: brnButtonAvailability(disabled, focusableWhenDisabled, sources),
		announcedSource: brnButtonAnnouncedSource(sources),
	};
}

export function brnButtonPending(state: BrnButtonState): boolean {
	switch (state.kind) {
		case 'live': {
			return state.pending;
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnButtonBlocked(availability: BrnButtonAvailability, pending: boolean): boolean {
	switch (availability) {
		case 'enabled': {
			return pending;
		}
		case 'focusable-disabled':
		case 'disabled': {
			return true;
		}
	}
}

export function brnButtonSources(state: BrnButtonState): readonly BrnButtonSourceRegistration[] {
	switch (state.kind) {
		case 'live': {
			return state.sources;
		}
		case 'destroyed': {
			return [];
		}
	}
}

export function brnButtonHasHref(state: BrnButtonState): boolean {
	switch (state.kind) {
		case 'live': {
			return state.href;
		}
		case 'destroyed': {
			return false;
		}
	}
}
