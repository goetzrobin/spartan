import type { BrnAvatarFallbackState } from './brn-avatar-fallback-model';
import type { BrnAvatarState, BrnAvatarStatus } from './brn-avatar-model';

export function brnAvatarStatusOf(state: BrnAvatarState): BrnAvatarStatus {
	return state.kind;
}

export function brnAvatarImageShown(state: BrnAvatarState): boolean {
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

export function brnAvatarImageEntering(state: BrnAvatarState): boolean {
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

export function brnAvatarFallbackShown(avatar: BrnAvatarState, fallback: BrnAvatarFallbackState): boolean {
	return !brnAvatarImageShown(avatar) && brnAvatarFallbackDue(fallback);
}
