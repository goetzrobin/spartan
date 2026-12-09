import { computed, Directive, forwardRef, inject, Injector, NgZone } from '@angular/core';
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
import { brnAvatarEntranceFrameEnded, nextBrnAvatarState } from './model/brn-avatar-steps';

type State = BrnAvatarState<BrnAvatarImageRef>;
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
		injector: inject(Injector),
		zone: inject(NgZone),
		rendered: () => {
			this._program.send({ type: 'entrance-rendered' });
		},
		elapsed: (outcome) => {
			this._program.send(brnAvatarEntranceFrameEnded(outcome));
		},
	});

	protected readonly _program = brnProgram<State, Event, Command, null>({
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
