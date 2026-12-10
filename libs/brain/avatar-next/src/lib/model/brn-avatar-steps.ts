import type { BrnTimeOutcomes } from '@spartan-ng/brain/core';
import { brnAvatarImageEntering, brnAvatarOwns } from './brn-avatar-derived';
import type {
	BrnAvatarCommand,
	BrnAvatarEntrance,
	BrnAvatarEvent,
	BrnAvatarImageReading,
	BrnAvatarState,
	BrnAvatarStep,
} from './brn-avatar-model';

type Target<Image> = Exclude<BrnAvatarState<Image>, { readonly kind: 'idle' }>;

const UNCHANGED: readonly never[] = [];

function left<Image>(state: BrnAvatarState<Image>): readonly BrnAvatarCommand<Image>[] {
	return brnAvatarImageEntering(state) ? [{ type: 'cancel-entrance-frame' }] : UNCHANGED;
}

function arrived<Image>(target: Target<Image>): readonly BrnAvatarCommand<Image>[] {
	return brnAvatarImageEntering(target) ? [{ type: 'await-entrance-render' }] : UNCHANGED;
}

function moved<Image>(state: BrnAvatarState<Image>, target: Target<Image>): BrnAvatarStep<Image> {
	if (state.kind === target.kind && brnAvatarOwns(state, target.image)) return { state, commands: UNCHANGED };
	return {
		state: target,
		commands: [...left(state), { type: 'report-status', image: target.image, status: target.kind }, ...arrived(target)],
	};
}

function targetOf<Image>(image: Image, reading: BrnAvatarImageReading, entrance: BrnAvatarEntrance): Target<Image> {
	switch (reading) {
		case 'pending': {
			return { kind: 'loading', image };
		}
		case 'decoded': {
			return { kind: 'loaded', image, entrance };
		}
		case 'broken': {
			return { kind: 'error', image };
		}
	}
}

function removed<Image>(state: BrnAvatarState<Image>, image: Image): BrnAvatarStep<Image> {
	if (!brnAvatarOwns(state, image)) return { state, commands: UNCHANGED };
	return { state: { kind: 'idle' }, commands: left(state) };
}

function rendered<Image>(state: BrnAvatarState<Image>): BrnAvatarStep<Image> {
	return {
		state,
		commands: brnAvatarImageEntering(state)
			? [{ type: 'cancel-entrance-frame' }, { type: 'await-entrance-frame' }]
			: UNCHANGED,
	};
}

function settled<Image>(state: BrnAvatarState<Image>): BrnAvatarStep<Image> {
	switch (state.kind) {
		case 'idle':
		case 'loading':
		case 'error': {
			return { state, commands: UNCHANGED };
		}
		case 'loaded': {
			return { state: { kind: 'loaded', image: state.image, entrance: 'settled' }, commands: UNCHANGED };
		}
	}
}

export function nextBrnAvatarState<Image>(
	state: BrnAvatarState<Image>,
	event: BrnAvatarEvent<Image>,
): BrnAvatarStep<Image> {
	switch (event.type) {
		case 'image-mounted': {
			return moved(state, targetOf(event.image, event.reading, 'settled'));
		}
		case 'image-source-changed': {
			return moved(state, targetOf(event.image, event.reading, 'starting'));
		}
		case 'image-loaded': {
			return moved(state, { kind: 'loaded', image: event.image, entrance: 'starting' });
		}
		case 'image-failed': {
			return moved(state, { kind: 'error', image: event.image });
		}
		case 'image-removed': {
			return removed(state, event.image);
		}
		case 'entrance-rendered': {
			return rendered(state);
		}
		case 'entrance-frame-elapsed': {
			return settled(state);
		}
	}
}

export function brnAvatarEntranceFrameEnded<Image>(outcome: BrnTimeOutcomes['after-frame']): BrnAvatarEvent<Image> {
	switch (outcome) {
		case 'completed':
		case 'refused': {
			return { type: 'entrance-frame-elapsed' };
		}
	}
}
