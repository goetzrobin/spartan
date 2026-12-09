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
	BRN_AVATAR_NO_DELAY,
	type BrnAvatarFallbackCommand,
	brnAvatarFallbackDelayEnded,
	type BrnAvatarFallbackEvent,
	type BrnAvatarFallbackState,
	nextBrnAvatarFallbackState,
} from './model/brn-avatar-fallback-model';

function delayOf(value: unknown): BrnMs {
	const delay = numberAttribute(value, BRN_AVATAR_NO_DELAY);
	return brnMs(Number.isFinite(delay) ? Math.max(BRN_AVATAR_NO_DELAY, delay) : BRN_AVATAR_NO_DELAY);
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
		elapsed: (outcome) => {
			this._program.send(brnAvatarFallbackDelayEnded(outcome));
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

	public readonly delay = input<BrnMs, unknown>(brnMs(BRN_AVATAR_NO_DELAY), { transform: delayOf });

	protected readonly _shown = computed(() => brnAvatarFallbackShown(this._avatar.state(), this._program.state()));

	ngOnChanges(changes: SimpleChanges<BrnAvatarFallback>): void {
		if (changes.delay !== undefined) this._program.send({ type: 'delay-input-changed', delay: this.delay() });
	}
}
