export type BrnSelectActivation<Key> =
	| { readonly kind: 'idle' }
	| { readonly kind: 'echoing'; readonly key: Key }
	| { readonly kind: 'held'; readonly key: Key }
	| { readonly kind: 'echoing-released'; readonly key: Key };

export const BRN_SELECT_NOT_ACTIVATING: BrnSelectActivation<never> = { kind: 'idle' };

export function brnSelectActivationHeld<Key>(activation: BrnSelectActivation<Key>): boolean {
	switch (activation.kind) {
		case 'echoing':
		case 'held': {
			return true;
		}
		case 'idle':
		case 'echoing-released': {
			return false;
		}
	}
}

export function brnSelectEchoedKey<Key>(activation: BrnSelectActivation<Key>): Key | null {
	switch (activation.kind) {
		case 'echoing':
		case 'echoing-released': {
			return activation.key;
		}
		case 'idle':
		case 'held': {
			return null;
		}
	}
}

export function brnSelectEchoEnded<Key>(activation: BrnSelectActivation<Key>): BrnSelectActivation<Key> {
	switch (activation.kind) {
		case 'echoing': {
			return { kind: 'held', key: activation.key };
		}
		case 'echoing-released': {
			return BRN_SELECT_NOT_ACTIVATING;
		}
		case 'idle':
		case 'held': {
			return activation;
		}
	}
}

export function brnSelectActivationReleased<Key>(activation: BrnSelectActivation<Key>): BrnSelectActivation<Key> {
	switch (activation.kind) {
		case 'echoing': {
			return { kind: 'echoing-released', key: activation.key };
		}
		case 'held': {
			return BRN_SELECT_NOT_ACTIVATING;
		}
		case 'idle':
		case 'echoing-released': {
			return activation;
		}
	}
}
