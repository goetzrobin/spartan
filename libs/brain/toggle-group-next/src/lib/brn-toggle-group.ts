import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { BrnCompositeRoot, provideBrnCompositeConfig } from '@spartan-ng/brain/composite-next';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_FORM_CONTROL_GOVERNOR,
	BRN_FORM_CONTROL_OWN,
	BrnFormControl,
	type BrnFormControlGovernor,
	provideBrnFormControl,
} from '@spartan-ng/brain/form-control-next';
import type { BrnOrientation } from '@spartan-ng/brain/resizable-next';
import { BRN_TOGGLE_GROUP, type BrnToggleGroupMember, type BrnToggleGroupRef } from '@spartan-ng/brain/toggle-next';
import {
	BRN_TOGGLE_GROUP_CONFIG,
	BRN_TOGGLE_GROUP_CONTROL,
	BRN_TOGGLE_GROUP_VALUELESS_ITEM,
	type BrnToggleGroupCompare,
	brnToggleGroupSame,
} from './brn-toggle-group-token';
import {
	brnInitialToggleGroupState,
	type BrnToggleGroupCommand,
	type BrnToggleGroupContext,
	type BrnToggleGroupEvent,
	type BrnToggleGroupResult,
	type BrnToggleGroupSettle,
	type BrnToggleGroupState,
} from './model/brn-toggle-group-model';
import { nextBrnToggleGroupState } from './model/brn-toggle-group-update';
import {
	brnToggleGroupIncludes,
	brnToggleGroupMark,
	brnToggleGroupMultiple,
	brnToggleGroupReleasable,
} from './model/brn-toggle-group-views';

const ID_PREFIX = 'brn-toggle-group-';

function optionalBoolean(raw: unknown): boolean | undefined {
	return raw === undefined ? undefined : booleanAttribute(raw);
}

@Directive({
	selector: '[brnToggleGroup],brn-toggle-group',
	exportAs: 'brnToggleGroup',
	providers: [
		provideBrnFormControl<readonly unknown[]>({ idPrefix: ID_PREFIX, ...BRN_TOGGLE_GROUP_CONTROL }),
		provideBrnCompositeConfig(() => {
			const group = inject(BrnToggleGroup);
			return {
				orientation: () => group.groupOrientation(),
				loopFocus: () => group.loopsFocus(),
				enableHomeAndEndKeys: () => true,
				disabled: () => group.disabled(),
			};
		}),
		{ provide: BRN_TOGGLE_GROUP, useExisting: forwardRef(() => BrnToggleGroup) },
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useFactory: () => inject(BrnToggleGroup).governor },
	],
	hostDirectives: [
		BrnCompositeRoot,
		{
			directive: BrnFormControl,
			inputs: ['value', 'defaultValue', 'disabled'],
			outputs: ['valueChange', 'valueChangeDetails'],
		},
	],
	host: {
		role: 'group',
		'[attr.data-orientation]': 'groupOrientation()',
		'[attr.data-multiple]': '_multipleMark()',
		'[attr.data-disabled]': '_disabledMark()',
	},
})
export class BrnToggleGroup<T = unknown> implements BrnToggleGroupRef, OnChanges {
	private readonly _control = inject<BrnFormControl<readonly T[]>>(BrnFormControl, { self: true });
	private readonly _config = inject(BRN_TOGGLE_GROUP_CONFIG);
	private readonly _program = brnProgram<
		BrnToggleGroupState<BrnToggleGroupMember>,
		BrnToggleGroupEvent<T, Event, BrnToggleGroupMember>,
		BrnToggleGroupCommand<T, Event, BrnToggleGroupMember>,
		BrnToggleGroupResult
	>({
		initial: brnInitialToggleGroupState<BrnToggleGroupMember>(this._config),
		update: (state, event) =>
			nextBrnToggleGroupState(
				state,
				event,
				untracked(() => this._context()),
			),
		run: (command) => {
			this._run(command);
		},
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => this._program.send({ type: 'destroyed' }));

	public readonly multiple = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
	public readonly nullable = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
	public readonly orientation = input<BrnOrientation | undefined>(undefined);
	public readonly loopFocus = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
	public readonly compareWith = input<BrnToggleGroupCompare<T>>(brnToggleGroupSame);

	public readonly valueChange = this._control.valueChange;
	public readonly valueChangeDetails = this._control.valueChangeDetails;

	public readonly governor: BrnFormControlGovernor<readonly T[]> = {
		governance: computed(() => BRN_FORM_CONTROL_OWN),
		propose: (_value, _cause, settle) => {
			settle(false);
		},
		valueChanged: () => undefined,
		disabledChanged: (disabled) => {
			this._program.send({ type: 'disabled-changed', disabled });
		},
	};
	public readonly state = this._program.state;
	public readonly value = this._control.value;
	public readonly disabled = this._control.disabled;
	public readonly isMultiple = computed(() => brnToggleGroupMultiple(this.state()));
	public readonly groupOrientation = computed(() => this.orientation() ?? this._config.orientation);
	public readonly loopsFocus = computed(() => this.loopFocus() ?? this._config.loopFocus);
	protected readonly _multipleMark = computed(() => brnToggleGroupMark(this.isMultiple()));
	protected readonly _disabledMark = computed(() => brnToggleGroupMark(this.disabled()));

	ngOnChanges(changes: SimpleChanges<BrnToggleGroup<T>>): void {
		if (changes.multiple !== undefined) {
			this._program.send({ type: 'multiple-input-changed', multiple: this.multiple() ?? this._config.multiple });
		}
		if (changes.nullable !== undefined) {
			this._program.send({ type: 'nullable-input-changed', nullable: this.nullable() ?? this._config.nullable });
		}
	}

	public pressed(value: unknown): boolean {
		return brnToggleGroupIncludes(this.value(), value as T, this.compareWith());
	}

	public releasable(value: unknown): boolean {
		return brnToggleGroupReleasable(this.state(), this.value(), value as T, this.compareWith());
	}

	public propose(
		value: unknown,
		pressed: boolean,
		cause: Event | null,
		settle: BrnToggleGroupSettle | null = null,
	): void {
		this._program.send({ type: 'item-toggled', value: value as T, pressed, cause, settle });
	}

	public memberAdded(member: BrnToggleGroupMember): void {
		this._program.send({ type: 'member-added', member });
	}

	public memberRemoved(member: BrnToggleGroupMember): void {
		this._program.send({ type: 'member-removed', member });
	}

	public valuelessItemAdded(): void {
		this._program.send({ type: 'valueless-item-added' });
	}

	public setValue(value: readonly T[]): void {
		this._control.setValue(value);
	}

	private _context(): BrnToggleGroupContext<T> {
		return {
			value: this.value(),
			valueInitialised: this._control.valueGiven(),
			disabled: this.disabled(),
			equal: this.compareWith(),
		};
	}

	private _run(command: BrnToggleGroupCommand<T, Event, BrnToggleGroupMember>): void {
		switch (command.type) {
			case 'notify-members-disabled': {
				for (const member of command.members) member.groupDisabledChanged(command.disabled);
				return;
			}
			case 'propose-value': {
				this._control.propose(command.value, command.cause, command.settle);
				return;
			}
			case 'settle-item': {
				command.settle(false);
				return;
			}
			case 'warn-valueless-item': {
				if (typeof ngDevMode === 'undefined' || ngDevMode) console.error(BRN_TOGGLE_GROUP_VALUELESS_ITEM);
				return;
			}
		}
	}
}
