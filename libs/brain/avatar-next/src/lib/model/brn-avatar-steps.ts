import type {
	BrnAvatarCommand,
	BrnAvatarEntrance,
	BrnAvatarEvent,
	BrnAvatarImageReading,
	BrnAvatarState,
	BrnAvatarStep,
} from './brn-avatar-model';

type Target = Exclude<BrnAvatarState, { readonly kind: 'idle' }>;

const UNCHANGED: readonly never[] = [];

function entering(state: BrnAvatarState): boolean {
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

function left<Image>(state: BrnAvatarState): readonly BrnAvatarCommand<Image>[] {
	return entering(state) ? [{ type: 'cancel-entrance-frame' }] : UNCHANGED;
}

function arrived<Image>(target: Target): readonly BrnAvatarCommand<Image>[] {
	return entering(target) ? [{ type: 'await-entrance-frame' }] : UNCHANGED;
}

function moved<Image>(state: BrnAvatarState, image: Image, target: Target): BrnAvatarStep<Image> {
	if (state.kind === target.kind) return { state, commands: UNCHANGED };
	return {
		state: target,
		commands: [...left<Image>(state), { type: 'report-status', image, status: target.kind }, ...arrived<Image>(target)],
	};
}

function targetOf(reading: BrnAvatarImageReading, entrance: BrnAvatarEntrance): Target {
	switch (reading) {
		case 'pending': {
			return { kind: 'loading' };
		}
		case 'decoded': {
			return { kind: 'loaded', entrance };
		}
		case 'broken': {
			return { kind: 'error' };
		}
	}
}

function settled<Image>(state: BrnAvatarState): BrnAvatarStep<Image> {
	switch (state.kind) {
		case 'idle':
		case 'loading':
		case 'error': {
			return { state, commands: UNCHANGED };
		}
		case 'loaded': {
			return { state: { kind: 'loaded', entrance: 'settled' }, commands: UNCHANGED };
		}
	}
}

export function nextBrnAvatarState<Image>(state: BrnAvatarState, event: BrnAvatarEvent<Image>): BrnAvatarStep<Image> {
	switch (event.type) {
		case 'image-mounted': {
			return moved(state, event.image, targetOf(event.reading, 'settled'));
		}
		case 'image-source-changed': {
			return moved(state, event.image, targetOf(event.reading, 'starting'));
		}
		case 'image-loaded': {
			return moved(state, event.image, { kind: 'loaded', entrance: 'starting' });
		}
		case 'image-failed': {
			return moved(state, event.image, { kind: 'error' });
		}
		case 'image-removed': {
			return { state: { kind: 'idle' }, commands: left<Image>(state) };
		}
		case 'entrance-frame-elapsed': {
			return settled(state);
		}
	}
}
