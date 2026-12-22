import {
	afterNextRender,
	computed,
	DestroyRef,
	DOCUMENT,
	inject,
	Injectable,
	Injector,
	untracked,
} from '@angular/core';
import { BRN_TEXT_DIRECTION, brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_OWN,
	type BrnFormControlChangeReason,
	type BrnFormControlGovernor,
	type BrnFormControlMemberInput,
	type BrnFormControlMembers,
	type BrnFormControlRef,
	type BrnFormControlSettle,
	brnFormControlTaken,
} from '@spartan-ng/brain/form-control-next';
import {
	BRN_INPUT_OTP_ANDROID,
	brnInputOtpFormOf,
	brnInputOtpSubmit,
	brnInputOtpWarn,
	brnInputOtpWatchRelease,
} from './brn-input-otp-dom';
import {
	BRN_INPUT_OTP,
	type BrnInputOtpProgramCommand,
	type BrnInputOtpProgramEvent,
	type BrnInputOtpProgramState,
	type BrnInputOtpSlotRef,
} from './brn-input-otp-token';
import { brnInitialInputOtpState, type BrnInputOtpContext, type BrnInputOtpResult } from './model/brn-input-otp-model';
import { nextBrnInputOtpState } from './model/brn-input-otp-steps';
import { brnInputOtpActiveIndex, brnInputOtpSlotText } from './model/brn-input-otp-views';

const MEMBER_KEY = 'otp';

@Injectable()
export class BrnInputOtpProgram implements BrnFormControlGovernor<string>, BrnFormControlMembers {
	private readonly _control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
	private readonly _injector = inject(Injector);
	private readonly _document = inject(DOCUMENT);
	private readonly _direction = inject(BRN_TEXT_DIRECTION, { optional: true });
	private readonly _android = inject(BRN_INPUT_OTP_ANDROID);
	private readonly _program = brnProgram<
		BrnInputOtpProgramState,
		BrnInputOtpProgramEvent,
		BrnInputOtpProgramCommand,
		BrnInputOtpResult
	>({
		initial: brnInitialInputOtpState<BrnInputOtpSlotRef>(),
		update: (state, event) =>
			nextBrnInputOtpState(
				state,
				event,
				untracked(() => this._context()),
			),
		run: (command) => {
			this._run(command);
		},
	});
	private readonly _alive = new AbortController();
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._alive.abort();
		this._program.send({ type: 'destroyed' });
	});

	public readonly governance = computed(() => BRN_FORM_CONTROL_OWN);
	public readonly state = this._program.state;
	public readonly send = this._program.send;

	private _root() {
		return this._injector.get(BRN_INPUT_OTP);
	}

	private _context(): BrnInputOtpContext {
		const root = this._root();
		const settings = root.contextSettings();
		return {
			...settings,
			value: root.value(),
			disabled: this._control.disabled(),
			readonly: this._control.readonly(),
			direction: this._direction?.() ?? 'ltr',
			android: this._android,
		};
	}

	public memberInputs(): readonly BrnFormControlMemberInput[] {
		const input = untracked(() => this._root().hiddenInput());
		return input === null ? [] : [{ key: MEMBER_KEY, input, target: this.focusTarget() }];
	}

	public formValue(): unknown {
		return untracked(() => this._control.value());
	}

	public focusTarget(): HTMLElement | null {
		return untracked(() => {
			const state = this.state();
			const root = this._root();
			if (state.kind === 'destroyed') return null;
			return state.slots[brnInputOtpActiveIndex(state, root.value(), root.length())]?.element ?? null;
		});
	}

	public propose(
		_value: string,
		_reason: BrnFormControlChangeReason,
		_cause: Event,
		settle: BrnFormControlSettle,
	): void {
		settle('refused');
	}

	public valueChanged(): void {
		this._program.send({ type: 'value-changed' });
	}

	public formWritten(): undefined {
		return undefined;
	}

	public disabledChanged(): void {
		this._program.send({ type: 'disabled-changed' });
	}

	private _run(command: BrnInputOtpProgramCommand): void {
		switch (command.type) {
			case 'propose-value': {
				const { value, reason, focus, complete } = command;
				this._control.propose(value, reason, command.cause, (outcome) => {
					const taken = brnFormControlTaken(outcome);
					this._program.send({ type: 'proposal-settled', taken, value, focus, complete });
				});
				return;
			}
			case 'focus-slot': {
				this._sync(command.slot);
				command.slot.element.focus();
				command.slot.element.select();
				return;
			}
			case 'select-slot': {
				this._sync(command.slot);
				command.slot.element.select();
				return;
			}
			case 'restore-slot': {
				this._sync(command.slot);
				return;
			}
			case 'restore-hidden-input': {
				this._syncHidden();
				return;
			}
			case 'emit-invalid': {
				this._root().invalidReported(command.value, command.reason, command.cause);
				return;
			}
			case 'emit-complete': {
				this._root().completeReported(command.value, command.reason);
				return;
			}
			case 'submit-form': {
				this._syncAll();
				const root = this._root();
				const fallback = untracked(() => root.hiddenInput()?.form ?? this._firstSlot()?.form ?? null);
				brnInputOtpSubmit(brnInputOtpFormOf(this._document, untracked(root.form), fallback));
				return;
			}
			case 'warn': {
				brnInputOtpWarn(command.warning, command.length, command.count);
				return;
			}
			case 'watch-release': {
				brnInputOtpWatchRelease(this._document, this._alive.signal, (type) => this._program.send({ type }));
				return;
			}
			case 'await-render': {
				afterNextRender(
					() => {
						this._program.send({ type: 'render-passed' });
					},
					{ injector: this._injector },
				);
				return;
			}
			case 'report-focus-lost': {
				this._control.focusLost();
				return;
			}
		}
	}

	private _sync(slot: BrnInputOtpSlotRef): void {
		const text = untracked(() => brnInputOtpSlotText(this.state(), slot, this._root().value()));
		if (slot.element.value !== text) slot.element.value = text;
	}

	private _syncHidden(): void {
		const input = untracked(() => this._root().hiddenInput());
		const value = untracked(() => this._root().value());
		if (input !== null && input.value !== value) input.value = value;
	}

	private _syncAll(): void {
		const state = untracked(this.state);
		if (state.kind !== 'destroyed') for (const slot of state.slots) this._sync(slot);
		this._syncHidden();
	}

	private _firstSlot(): HTMLInputElement | null {
		const state = this.state();
		return state.kind === 'destroyed' ? null : (state.slots[0]?.element ?? null);
	}
}
