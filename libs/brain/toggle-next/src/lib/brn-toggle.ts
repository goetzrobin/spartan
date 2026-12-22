import { computed, DestroyRef, Directive, inject, input, type OnInit, untracked } from '@angular/core';
import { BrnCompositeItem } from '@spartan-ng/brain/composite-next';
import { type BrnNativeButtonType, brnOptional, brnProgram, type BrnUnset } from '@spartan-ng/brain/core';
import {
	BRN_CHECKED_CONTROL,
	BRN_FORM_CONTROL_GOVERNOR,
	BrnFormControl,
	type BrnFormControlChangeDetails,
	type BrnFormControlGovernor,
	type BrnFormControlSettle,
	provideBrnFormControl,
} from '@spartan-ng/brain/form-control-next';
import { BRN_TOGGLE_GROUP, type BrnToggleGroupMember } from './brn-toggle-group-token';
import {
	BRN_TOGGLE_INITIAL_STATE,
	type BrnToggleCommand,
	type BrnToggleEvent,
	type BrnToggleGroupFacts,
	type BrnToggleResult,
	type BrnToggleState,
} from './model/brn-toggle-model';
import { nextBrnToggleState } from './model/brn-toggle-update';
import {
	brnToggleGovernance,
	brnToggleGroupedDisabled,
	brnToggleGroupValue,
	brnToggleHasValue,
} from './model/brn-toggle-views';

export type BrnToggleChangeDetails = BrnFormControlChangeDetails<boolean>;

export type BrnToggleType = BrnNativeButtonType;

const ID_PREFIX = 'brn-toggle-';

@Directive({
	selector: 'button[brnToggle]',
	exportAs: 'brnToggle',
	providers: [
		provideBrnFormControl<boolean>({ idPrefix: ID_PREFIX, equalProposal: 'refused', ...BRN_CHECKED_CONTROL }),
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
		'[attr.aria-pressed]': 'isPressed()',
		'[attr.aria-label]': 'ariaLabel()',
		'(click)': '_clicked($event)',
	},
})
export class BrnToggle<T = unknown> implements BrnToggleGroupMember, OnInit {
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
			this._control.propose(command.pressed, 'none', command.cause);
		},
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._group?.memberRemoved(this);
		this._program.send({ type: 'destroyed' });
	});

	public readonly value = input<T | undefined>(undefined);
	public readonly type = input<BrnToggleType>('button');
	public readonly ariaLabel = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-label',
		transform: brnOptional,
	});

	public readonly pressedChange = this._control.valueChange;
	public readonly pressedChangeDetails = this._control.valueChangeDetails;

	public readonly state = this._program.state;
	public readonly toggleId = this._control.controlId;
	public readonly isPressed = this._control.value;
	public readonly isDisabled = this._control.disabled;
	public readonly groupValue = computed(() => brnToggleGroupValue(this.value(), this.toggleId()));
	public readonly governor: BrnFormControlGovernor<boolean> = {
		governance: computed(() => brnToggleGovernance(this._groupFacts())),
		propose: (pressed, _reason, cause, settle) => {
			this._proposeToGroup(pressed, cause, settle);
		},
		valueChanged: () => undefined,
		formWritten: () => undefined,
		disabledChanged: () => undefined,
	};
	protected readonly _ariaDisabled = computed(() => brnToggleGroupedDisabled(this._group !== null, this.isDisabled()));

	ngOnInit(): void {
		this._group?.memberAdded(this);
		if (!brnToggleHasValue(this.value())) this._group?.valuelessItemAdded();
	}

	public groupDisabledChanged(disabled: boolean): void {
		this._control.governorDisabledChanged(disabled);
	}

	public toggle(): void {
		this._program.send({ type: 'program-toggle', pressed: untracked(() => this.isPressed()) });
	}

	protected _clicked(event: MouseEvent): void {
		this._program.send({ type: 'activated', pressed: untracked(() => this.isPressed()), cause: event });
	}

	private _groupFacts(): BrnToggleGroupFacts | null {
		const group = this._group;
		if (group === null) return null;
		const value = this.groupValue();
		return { pressed: group.pressed(value), releasable: group.releasable(value) };
	}

	private _proposeToGroup(pressed: boolean, cause: Event, settle: BrnFormControlSettle): void {
		const group = this._group;
		if (group === null) settle('refused');
		else
			group.propose(
				untracked(() => this.groupValue()),
				pressed,
				cause,
				settle,
			);
	}
}
