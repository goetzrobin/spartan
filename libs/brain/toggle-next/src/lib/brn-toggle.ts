import { computed, DestroyRef, Directive, inject, input, type OnInit, untracked } from '@angular/core';
import { BrnCompositeItem } from '@spartan-ng/brain/composite-next';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_CHECKED_CONTROL,
	BRN_FORM_CONTROL_GOVERNOR,
	BrnFormControl,
	type BrnFormControlChangeDetails,
	type BrnFormControlGovernor,
	provideBrnFormControl,
} from '@spartan-ng/brain/form-control-next';
import { BRN_TOGGLE_GROUP } from './brn-toggle-group-token';
import {
	BRN_TOGGLE_INITIAL_STATE,
	type BrnToggleCommand,
	type BrnToggleEvent,
	type BrnToggleResult,
	type BrnToggleState,
} from './model/brn-toggle-model';
import { nextBrnToggleState } from './model/brn-toggle-update';
import {
	brnToggleDataState,
	brnToggleGroupedDisabled,
	brnToggleGroupValue,
	brnToggleHasValue,
} from './model/brn-toggle-views';

export type BrnToggleChangeDetails = BrnFormControlChangeDetails<boolean>;

export type BrnToggleType = 'button' | 'submit' | 'reset';

const ID_PREFIX = 'brn-toggle-';

@Directive({
	selector: 'button[brnToggle]',
	exportAs: 'brnToggle',
	providers: [
		provideBrnFormControl<boolean>({ idPrefix: ID_PREFIX, ...BRN_CHECKED_CONTROL }),
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useFactory: () => inject(BrnToggle).governor },
	],
	hostDirectives: [
		{
			directive: BrnFormControl,
			inputs: ['value: pressed', 'defaultValue: defaultPressed', 'disabled', 'id'],
			outputs: ['valueChange: pressedChange', 'valueChangeDetails: pressedChangeDetails'],
		},
		{ directive: BrnCompositeItem, inputs: ['disabled'] },
	],
	host: {
		'[id]': 'toggleId()',
		'[type]': 'type()',
		'[attr.disabled]': 'isDisabled() ? "" : null',
		'[attr.aria-disabled]': '_ariaDisabled()',
		'[attr.data-disabled]': 'isDisabled() ? "" : null',
		'[attr.data-pressed]': 'isPressed() ? "" : null',
		'[attr.data-state]': '_dataState()',
		'[attr.aria-pressed]': 'isPressed()',
		'[attr.aria-label]': 'ariaLabel()',
		'(click)': '_clicked($event)',
	},
})
export class BrnToggle<T = unknown> implements OnInit {
	private readonly _control = inject<BrnFormControl<boolean>>(BrnFormControl, { self: true });
	private readonly _group = inject(BRN_TOGGLE_GROUP, { optional: true });
	private readonly _program = brnProgram<
		BrnToggleState,
		BrnToggleEvent<Event>,
		BrnToggleCommand<Event>,
		BrnToggleResult
	>({
		initial: BRN_TOGGLE_INITIAL_STATE,
		update: (state, event) => nextBrnToggleState(state, event),
		run: (command) => {
			this._control.propose(command.pressed, command.cause);
		},
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => this._program.send({ type: 'destroyed' }));

	public readonly value = input<T | undefined>(undefined);
	public readonly type = input<BrnToggleType>('button');
	public readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

	public readonly pressedChange = this._control.valueChange;
	public readonly pressedChangeDetails = this._control.valueChangeDetails;

	public readonly state = this._program.state;
	public readonly toggleId = this._control.controlId;
	public readonly isPressed = this._control.value;
	public readonly isDisabled = this._control.disabled;
	public readonly groupValue = computed(() => brnToggleGroupValue(this.value(), this.toggleId()));
	public readonly governor: BrnFormControlGovernor<boolean> | null = this._governorOf();
	protected readonly _dataState = computed(() => brnToggleDataState(this.isPressed()));
	protected readonly _ariaDisabled = computed(() => brnToggleGroupedDisabled(this._group !== null, this.isDisabled()));

	ngOnInit(): void {
		if (!brnToggleHasValue(this.value())) this._group?.valuelessItemAdded();
	}

	public toggle(): void {
		this._program.send({ type: 'program-toggle', pressed: untracked(() => this.isPressed()) });
	}

	protected _clicked(event: MouseEvent): void {
		this._program.send({ type: 'activated', pressed: untracked(() => this.isPressed()), cause: event });
	}

	private _governorOf(): BrnFormControlGovernor<boolean> | null {
		const group = this._group;
		if (group === null) return null;
		return {
			value: () => group.pressed(this.groupValue()),
			disabled: () => group.disabled(),
			locked: () => !group.releasable(this.groupValue()),
			propose: (pressed, cause, settle) => {
				group.propose(this.groupValue(), pressed, cause, settle);
			},
		};
	}
}
