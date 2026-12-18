import {
	Directive,
	Injector,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChange,
	type SimpleChanges,
	afterNextRender,
	booleanAttribute,
	computed,
	inject,
	input,
	output,
} from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { BrnDialog, BrnDialogNesting } from '@spartan-ng/brain/dialog-next';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { brnRunDrawerCommand } from './brn-drawer-runner';
import {
	BRN_DRAWER_ROOT,
	type BrnDrawerRootRef,
	type BrnDrawerRunTarget,
	type BrnDrawerSnapPointChangeDetails,
} from './brn-drawer-token';
import { brnDrawerSwipeDismiss } from './brn-drawer-viewport';
import {
	brnDrawerSelectedSnapPoint,
	brnDrawerSignedSnapPointOffset,
	brnDrawerSwipeDismissed,
	brnDrawerSwipeMovement,
	brnDrawerSwipeProgress,
	brnDrawerSwipeStrength,
	brnDrawerSwiping,
} from './model/brn-drawer-derived';
import {
	type BrnDrawerContext,
	type BrnDrawerSnapInput,
	type BrnDrawerSwipeDirection,
	brnInitialDrawerState,
} from './model/brn-drawer-model';
import {
	type BrnDrawerProgramCommand,
	type BrnDrawerProgramEvent,
	type BrnDrawerProgramState,
	brnInitialDrawerProgramState,
	nextBrnDrawerProgramState,
} from './model/brn-drawer-program';
import type { BrnDrawerSnapPoint } from './model/brn-drawer-snap-points';

const BRN_DRAWER_UNSET_CONTEXT: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [],
	defaultSnapPoint: null,
	snapToSequentialPoints: false,
	swipeEnabled: false,
};

function changedLater(change: SimpleChange | undefined): boolean {
	return change !== undefined && !change.firstChange;
}

@Directive({
	selector: '[brnDrawer],brn-drawer',
	exportAs: 'brnDrawer',
	providers: [{ provide: BRN_DRAWER_ROOT, useExisting: BrnDrawer }],
	hostDirectives: [
		{
			directive: BrnDialog,
			inputs: ['disablePointerDismissal', 'closeOnEscape', 'initialFocus', 'dialogRole', 'triggerRemoved'],
		},
	],
})
export class BrnDrawer implements OnChanges, OnInit, OnDestroy, BrnDrawerRootRef {
	private readonly _dialog = inject(BrnDialog);
	private readonly _popover = inject(BrnPopover);
	private readonly _nesting = inject(BrnDialogNesting);
	private readonly _injector = inject(Injector);

	public readonly swipeDirection = input<BrnDrawerSwipeDirection>('down');
	public readonly snapPoints = input<readonly BrnDrawerSnapPoint[] | undefined>(undefined);
	public readonly snapPoint = input<BrnDrawerSnapPoint | null | undefined>(undefined);
	public readonly defaultSnapPoint = input<BrnDrawerSnapPoint | null | undefined>(undefined);
	public readonly snapToSequentialPoints = input<boolean, unknown>(false, { transform: booleanAttribute });

	public readonly snapPointChange = output<BrnDrawerSnapPoint | null>();
	public readonly snapPointChangeDetails = output<BrnDrawerSnapPointChangeDetails>();

	public readonly api = this._dialog.api;
	public readonly isOpen = this._dialog.isOpen;
	public readonly settings = this._dialog.settings;
	public readonly nested = this._nesting.nested;
	public readonly nestedCount = this._nesting.count;

	public readonly context = computed((): BrnDrawerContext => {
		const snapPoints = this.snapPoints() ?? [];
		const fallback = this.defaultSnapPoint();
		return {
			swipeDirection: this.swipeDirection(),
			snapPoints,
			defaultSnapPoint: fallback === undefined ? (snapPoints[0] ?? null) : fallback,
			snapToSequentialPoints: this.snapToSequentialPoints(),
			swipeEnabled: this._popover.isOpen() && this._nesting.count() === 0,
		};
	});

	private readonly _target: BrnDrawerRunTarget = {
		snapPointChange: this.snapPointChange,
		snapPointChangeDetails: this.snapPointChangeDetails,
		popup: () => this._popover.parts.content(),
		closeReason: () => this._popover.api.reason() ?? 'none',
		requestSwipeClose: () => brnDrawerSwipeDismiss(this._popover),
		afterRender: (then) => {
			afterNextRender({ read: then }, { injector: this._injector });
		},
		stillOpen: () => this._popover.isOpen(),
		send: (event) => {
			this.send(event);
		},
	};

	private readonly _program = brnProgram<BrnDrawerProgramState, BrnDrawerProgramEvent, BrnDrawerProgramCommand, null>({
		initial: brnInitialDrawerProgramState(brnInitialDrawerState({ kind: 'unset' }, BRN_DRAWER_UNSET_CONTEXT)),
		update: (state, event) => ({ ...nextBrnDrawerProgramState(state, event, this.context()), result: null }),
		run: (command) => {
			brnRunDrawerCommand(command, this._target);
		},
	});

	public readonly state = computed(() => this._program.state().drawer);
	public readonly activeSnapPoint = computed(() => {
		const state = this.state();
		return state.kind === 'destroyed' ? null : brnDrawerSelectedSnapPoint(state.snap, this.context());
	});
	public readonly swiping = computed(() => brnDrawerSwiping(this.state()));
	public readonly swipeMovement = computed(() => brnDrawerSwipeMovement(this.state(), this.context()));
	public readonly snapPointOffset = computed(() => brnDrawerSignedSnapPointOffset(this.state(), this.context()));
	public readonly swipeProgress = computed(() => brnDrawerSwipeProgress(this.state(), this.context()));
	public readonly swipeDismissed = computed(() => brnDrawerSwipeDismissed(this.state()));
	public readonly swipeStrength = computed(() => brnDrawerSwipeStrength(this.state()));

	constructor() {
		this._popover.behavior.use({
			announces: () => true,
			announced: (announcement) => {
				switch (announcement.type) {
					case 'announce-opened': {
						this.send({ type: 'opened' });
						return;
					}
					case 'announce-closed': {
						this.send({ type: 'closed' });
						return;
					}
					case 'announce-hidden': {
						this.send({ type: 'hidden' });
						return;
					}
				}
			},
		});
	}

	ngOnInit(): void {
		this.send({ type: 'snap-point-input', input: this._snapInput() });
	}

	ngOnChanges(changes: SimpleChanges<BrnDrawer>): void {
		if (changedLater(changes.snapPoint)) this.send({ type: 'snap-point-input', input: this._snapInput() });
		if (changedLater(changes.snapPoints) || changedLater(changes.defaultSnapPoint)) {
			this.send({ type: 'snap-points-input' });
		}
	}

	ngOnDestroy(): void {
		this.send({ type: 'destroyed' });
	}

	send(event: BrnDrawerProgramEvent): void {
		this._program.send(event);
	}

	setSnapPoint(value: BrnDrawerSnapPoint | null): void {
		this.send({ type: 'snap-point-requested', value });
	}

	private _snapInput(): BrnDrawerSnapInput {
		const value = this.snapPoint();
		return value === undefined ? { kind: 'unset' } : { kind: 'set', value };
	}
}
