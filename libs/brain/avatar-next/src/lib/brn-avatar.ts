import { computed, DestroyRef, Directive, forwardRef, inject, NgZone } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { BrnAvatarRunner } from './brn-avatar-runner';
import { BRN_AVATAR, type BrnAvatarImageRef, type BrnAvatarRef } from './brn-avatar-token';
import { brnAvatarStatusOf } from './model/brn-avatar-derived';
import {
	BRN_AVATAR_INITIAL_STATE,
	type BrnAvatarCommand,
	type BrnAvatarEvent,
	type BrnAvatarState,
} from './model/brn-avatar-model';
import { nextBrnAvatarState } from './model/brn-avatar-steps';

type Event = BrnAvatarEvent<BrnAvatarImageRef>;
type Command = BrnAvatarCommand<BrnAvatarImageRef>;

@Directive({
	selector: '[brnAvatar],brn-avatar',
	exportAs: 'brnAvatar',
	providers: [{ provide: BRN_AVATAR, useExisting: forwardRef(() => BrnAvatar) }],
	host: {
		'[style.position]': '"relative"',
		'[attr.data-status]': 'status()',
	},
})
export class BrnAvatar implements BrnAvatarRef {
	private readonly _runner = new BrnAvatarRunner({
		destroyRef: inject(DestroyRef),
		zone: inject(NgZone),
		elapsed: () => {
			this._program.send({ type: 'entrance-frame-elapsed' });
		},
	});

	protected readonly _program = brnProgram<BrnAvatarState, Event, Command, null>({
		initial: BRN_AVATAR_INITIAL_STATE,
		update: (state, event) => ({ ...nextBrnAvatarState(state, event), result: null }),
		run: (command) => {
			this._runner.run(command);
		},
	});

	public readonly state = this._program.state;
	public readonly send = this._program.send;
	public readonly status = computed(() => brnAvatarStatusOf(this.state()));
}
