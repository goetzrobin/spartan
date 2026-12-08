import type { BrnAvatarFallbackState } from './brn-avatar-fallback-model';
import type { BrnAvatarState, BrnAvatarStatus } from './brn-avatar-model';

export function brnAvatarStatusOf<Image>(state: BrnAvatarState<Image>): BrnAvatarStatus {
	return state.kind;
}

export function brnAvatarOwns<Image>(state: BrnAvatarState<Image>, image: Image): boolean {
	switch (state.kind) {
		case 'idle': {
			return false;
		}
		case 'loading':
		case 'loaded':
		case 'error': {
			return state.image === image;
		}
	}
}

export function brnAvatarImageStatusOf<Image>(state: BrnAvatarState<Image>, image: Image): BrnAvatarStatus {
	return brnAvatarOwns(state, image) ? state.kind : 'idle';
}

export function brnAvatarImageShown<Image>(state: BrnAvatarState<Image>): boolean {
	switch (state.kind) {
		case 'idle':
		case 'loading':
		case 'error': {
			return false;
		}
		case 'loaded': {
			return true;
		}
	}
}

export function brnAvatarImageEntering<Image>(state: BrnAvatarState<Image>): boolean {
	switch (state.kind) {
		case 'idle':
		case 'loading':
		case 'error': {
			return false;
		}
		case 'loaded': {
			return state.entrance === 'starting';
		}
	}
}

export function brnAvatarFallbackDue(fallback: BrnAvatarFallbackState): boolean {
	switch (fallback.kind) {
		case 'waiting': {
			return false;
		}
		case 'unset':
		case 'elapsed': {
			return true;
		}
	}
}

export function brnAvatarFallbackShown<Image>(
	avatar: BrnAvatarState<Image>,
	fallback: BrnAvatarFallbackState,
): boolean {
	return !brnAvatarImageShown(avatar) && brnAvatarFallbackDue(fallback);
}
