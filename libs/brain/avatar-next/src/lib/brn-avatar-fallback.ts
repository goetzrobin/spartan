import {
	computed,
	DestroyRef,
	Directive,
	inject,
	input,
	NgZone,
	numberAttribute,
	type OnChanges,
	type SimpleChanges,
} from '@angular/core';
import { brnMs, type BrnMs, brnProgram } from '@spartan-ng/brain/core';
import { BrnAvatarFallbackRunner } from './brn-avatar-runner';
import { BRN_AVATAR } from './brn-avatar-token';
import { brnAvatarFallbackShown } from './model/brn-avatar-derived';
import {
	BRN_AVATAR_FALLBACK_INITIAL_STATE,
	type BrnAvatarFallbackCommand,
	type BrnAvatarFallbackEvent,
	type BrnAvatarFallbackState,
	nextBrnAvatarFallbackState,
} from './model/brn-avatar-fallback-model';

const NO_DELAY = 0;

function delayOf(value: unknown): BrnMs {
	return brnMs(Math.max(NO_DELAY, numberAttribute(value, NO_DELAY)));
}

@Directive({
	selector: '[brnAvatarFallback]',
	exportAs: 'brnAvatarFallback',
	host: {
		'[style.visibility]': '_shown() ? null : "hidden"',
	},
})
export class BrnAvatarFallback implements OnChanges {
	private readonly _avatar = inject(BRN_AVATAR);

	private readonly _runner = new BrnAvatarFallbackRunner({
		destroyRef: inject(DestroyRef),
		zone: inject(NgZone),
		elapsed: () => {
			this._program.send({ type: 'delay-elapsed' });
		},
	});

	protected readonly _program = brnProgram<
		BrnAvatarFallbackState,
		BrnAvatarFallbackEvent,
		BrnAvatarFallbackCommand,
		null
	>({
		initial: BRN_AVATAR_FALLBACK_INITIAL_STATE,
		update: (state, event) => ({ ...nextBrnAvatarFallbackState(state, event), result: null }),
		run: (command) => {
			this._runner.run(command);
		},
	});

	public readonly delay = input<BrnMs, unknown>(brnMs(NO_DELAY), { transform: delayOf });

	protected readonly _shown = computed(() => brnAvatarFallbackShown(this._avatar.state(), this._program.state()));

	ngOnChanges(changes: SimpleChanges<BrnAvatarFallback>): void {
		if (changes.delay !== undefined) this._program.send({ type: 'delay-input-changed', delay: this.delay() });
	}
}
