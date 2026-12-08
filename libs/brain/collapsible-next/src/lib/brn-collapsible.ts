import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	inject,
	Injector,
	input,
	NgZone,
	type OnChanges,
	type OnInit,
	output,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { BrnIds, brnProgram } from '@spartan-ng/brain/core';
import { BrnTimeExecutor } from '@spartan-ng/brain/popover-next';
import type { BrnOrientation } from '@spartan-ng/brain/resizable-next';
import {
	type BrnCollapsibleRunTarget,
	type BrnCollapsibleTimeCommand,
	brnCollapsibleTimeEnded,
	brnRunCollapsibleCommand,
} from './brn-collapsible-runner';
import {
	BRN_COLLAPSIBLE_REVEAL_DECISION_DELAY,
	type BrnCollapsibleChangeDetails,
	type BrnCollapsibleDataState,
	type BrnCollapsibleEffect,
	type BrnCollapsibleMachine,
	type BrnCollapsibleMessage,
	type BrnCollapsibleOutcome,
	provideBrnCollapsible,
} from './brn-collapsible-token';
import {
	brnCollapsibleControls,
	brnCollapsibleEndingStyle,
	brnCollapsibleExpanded,
	brnCollapsibleStartingStyle,
	brnCollapsibleStatus,
} from './model/brn-collapsible-derived';
import { type BrnCollapsibleContext, brnInitialCollapsibleState } from './model/brn-collapsible-model';
import { nextBrnCollapsibleState } from './model/brn-collapsible-steps';

function optionalBoolean(value: unknown): boolean | undefined {
	return value === undefined ? undefined : booleanAttribute(value);
}

@Directive({
	selector: '[brnCollapsible],brn-collapsible',
	exportAs: 'brnCollapsible',
	providers: [provideBrnCollapsible(BrnCollapsible)],
	host: {
		'[attr.data-state]': 'state()',
		'[attr.data-open]': 'isExpanded() ? "" : null',
		'[attr.data-closed]': 'isExpanded() ? null : ""',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'[attr.disabled]': 'disabled() ? true : undefined',
		'[attr.data-orientation]': 'orientation()',
		'[attr.data-starting-style]': 'startingStyle() ? "" : null',
		'[attr.data-ending-style]': 'endingStyle() ? "" : null',
	},
})
export class BrnCollapsible implements OnChanges, OnInit {
	private readonly _destroyRef = inject(DestroyRef);
	protected readonly _teardown = this._destroyRef.onDestroy(() => this._program.send({ type: 'destroyed' }));
	private readonly _injector = inject(Injector);
	private readonly _time: BrnTimeExecutor<BrnCollapsibleTimeCommand> = new BrnTimeExecutor<BrnCollapsibleTimeCommand>({
		destroyRef: this._destroyRef,
		zone: inject(NgZone),
		finished: (ended) => {
			brnCollapsibleTimeEnded(ended, this._target);
		},
	});
	public readonly generatedContentId = inject(BrnIds).next('brn-collapsible-content-');

	public readonly expanded = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
	public readonly defaultExpanded = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly orientation = input<BrnOrientation>('vertical');

	public readonly expandedChange = output<boolean>();
	public readonly expandedChangeDetails = output<BrnCollapsibleChangeDetails>();

	private readonly _program = brnProgram<BrnCollapsibleMachine, BrnCollapsibleMessage, BrnCollapsibleEffect, null>({
		initial: brnInitialCollapsibleState(),
		update: (state, event) => ({
			...nextBrnCollapsibleState(
				state,
				event,
				untracked(() => this._context()),
			),
			result: null,
		}),
		run: (command) => {
			brnRunCollapsibleCommand(command, this._target);
		},
	});
	public readonly machine = this._program.state;
	public readonly send: (event: BrnCollapsibleMessage) => BrnCollapsibleOutcome = this._program.send;

	private readonly _target: BrnCollapsibleRunTarget = {
		injector: this._injector,
		destroyRef: this._destroyRef,
		time: this._time,
		panel: () => {
			const state = untracked(() => this.machine());
			return state.kind !== 'destroyed' && state.panel.kind === 'attached' ? state.panel.panel : null;
		},
		send: (event) => {
			this._program.send(event);
		},
		announce: (details) => {
			this.expandedChangeDetails.emit(details);
		},
		emit: (expanded) => {
			this.expandedChange.emit(expanded);
		},
	};

	public readonly isExpanded = computed(() => brnCollapsibleExpanded(this.machine()));
	public readonly state = computed<BrnCollapsibleDataState>(() => (this.isExpanded() ? 'open' : 'closed'));
	public readonly transitionStatus = computed(() => brnCollapsibleStatus(this.machine()));
	public readonly startingStyle = computed(() => brnCollapsibleStartingStyle(this.machine()));
	public readonly endingStyle = computed(() => brnCollapsibleEndingStyle(this.machine()));
	public readonly contentId = computed(() => {
		const state = this.machine();
		return state.kind !== 'destroyed' && state.panel.kind === 'attached'
			? (state.panel.id ?? this.generatedContentId)
			: this.generatedContentId;
	});
	public readonly controls = computed(() => brnCollapsibleControls(this.machine(), this.generatedContentId));

	ngOnChanges(changes: SimpleChanges<BrnCollapsible>): void {
		if (changes.expanded !== undefined && !changes.expanded.firstChange) {
			this._program.send({ type: 'expanded-input-changed', expanded: this.expanded() });
		}
	}

	ngOnInit(): void {
		this._program.send({ type: 'initialized', expanded: this.expanded() ?? this.defaultExpanded() });
	}

	public toggle(): void {
		this._program.send({ type: 'program-toggle', triggerDisabled: false });
	}

	private _context(): BrnCollapsibleContext {
		return {
			disabled: this.disabled(),
			controlled: this.expanded() !== undefined,
			revealDecisionDelay: BRN_COLLAPSIBLE_REVEAL_DECISION_DELAY,
		};
	}
}
