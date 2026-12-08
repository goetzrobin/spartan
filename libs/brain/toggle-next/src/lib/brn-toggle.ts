import {
	booleanAttribute,
	computed,
	Directive,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	output,
	type SimpleChanges,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { BrnIds, brnProgram } from '@spartan-ng/brain/core';
import {
	brnRunToggleCommand,
	type BrnToggleChangeDetails,
	type BrnToggleChangeListener,
	type BrnToggleDirectiveCommand,
	type BrnToggleDirectiveEvent,
	type BrnToggleRunTarget,
	type BrnToggleTouchedListener,
} from './brn-toggle-runner';
import { BRN_TOGGLE_INITIAL_STATE, type BrnToggleState } from './model/brn-toggle-model';
import { nextBrnToggleState } from './model/brn-toggle-update';
import { brnToggleDataState, brnToggleDisabled } from './model/brn-toggle-views';

export type { BrnToggleChangeDetails } from './brn-toggle-runner';

export type BrnToggleType = 'button' | 'submit' | 'reset';

type State = BrnToggleState<BrnToggleChangeListener, BrnToggleTouchedListener>;

function pressedInput(value: unknown): boolean | undefined {
	return value === undefined || value === null ? undefined : booleanAttribute(value);
}

@Directive({
	selector: 'button[brnToggle]',
	exportAs: 'brnToggle',
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BrnToggle), multi: true }],
	host: {
		'[id]': 'toggleId()',
		'[type]': 'type()',
		'[attr.disabled]': 'isDisabled() ? "" : null',
		'[attr.data-disabled]': 'isDisabled() ? "" : null',
		'[attr.data-pressed]': 'isPressed() ? "" : null',
		'[attr.data-state]': '_dataState()',
		'[attr.aria-pressed]': 'isPressed()',
		'[attr.aria-label]': 'ariaLabel()',
		'(click)': '_clicked()',
		'(focusout)': '_blurred()',
	},
})
export class BrnToggle<T = unknown> implements ControlValueAccessor, OnChanges, OnInit {
	private readonly _generatedId = inject(BrnIds).next('brn-toggle-');

	public readonly id = input<string | null>(null);
	public readonly value = input<T | undefined>(undefined);
	public readonly pressed = input<boolean | undefined, unknown>(undefined, { transform: pressedInput });
	public readonly defaultPressed = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly type = input<BrnToggleType>('button');
	public readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

	public readonly pressedChange = output<boolean>();
	public readonly pressedChangeDetails = output<BrnToggleChangeDetails>();

	private readonly _target: BrnToggleRunTarget = {
		pressedChange: this.pressedChange,
		pressedChangeDetails: this.pressedChangeDetails,
		send: (event) => {
			this._program.send(event);
		},
	};
	private readonly _program = brnProgram<State, BrnToggleDirectiveEvent, BrnToggleDirectiveCommand, null>({
		initial: BRN_TOGGLE_INITIAL_STATE,
		update: (state, event) => ({ ...nextBrnToggleState(state, event), result: null }),
		run: (command) => {
			brnRunToggleCommand(command, this._target);
		},
	});

	public readonly state = this._program.state;
	public readonly toggleId = computed(() => this.id() ?? this._generatedId);
	public readonly isPressed = computed(() => this.state().pressed);
	public readonly isDisabled = computed(() => brnToggleDisabled(this.state()));
	protected readonly _dataState = computed(() => brnToggleDataState(this.state()));

	public ngOnChanges(changes: SimpleChanges): void {
		if ('pressed' in changes) this._program.send({ type: 'pressed-input-changed', value: this.pressed() });
		if ('defaultPressed' in changes) {
			this._program.send({ type: 'default-pressed-input-changed', value: this.defaultPressed() });
		}
		if ('disabled' in changes) this._program.send({ type: 'disabled-input-changed', value: this.disabled() });
	}

	public ngOnInit(): void {
		this._program.send({ type: 'inputs-bound' });
	}

	public toggle(): void {
		this._program.send({ type: 'program-toggle' });
	}

	public writeValue(value: unknown): void {
		this._program.send({ type: 'form-value-written', value });
	}

	public registerOnChange(listener: BrnToggleChangeListener): void {
		this._program.send({ type: 'form-change-registered', listener });
	}

	public registerOnTouched(listener: BrnToggleTouchedListener): void {
		this._program.send({ type: 'form-touched-registered', listener });
	}

	public setDisabledState(disabled: boolean): void {
		this._program.send({ type: 'form-disabled-changed', disabled });
	}

	protected _clicked(): void {
		this._program.send({ type: 'activated' });
	}

	protected _blurred(): void {
		this._program.send({ type: 'blurred' });
	}
}
