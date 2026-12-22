import { DOCUMENT } from '@angular/common';
import {
	Directive,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
	booleanAttribute,
	computed,
	inject,
	input,
	output,
} from '@angular/core';
import { type BrnUnset, brnOptional, brnProgram } from '@spartan-ng/brain/core';
import { BrnDialog } from '@spartan-ng/brain/dialog-next';
import { type BrnInitialFocus, BrnPopover } from '@spartan-ng/brain/popover-next';
import { brnDrawerAndroid } from './brn-drawer-dom';
import { BRN_DRAWER_PROVIDER, type BrnDrawerVisualSource } from './brn-drawer-provider';
import {
	BRN_DRAWER_UNSET_CONTEXT,
	brnDrawerChangedLater,
	brnDrawerRunTarget,
	brnRunDrawerCommand,
} from './brn-drawer-runner';
import { brnDrawerGuardReleaseClicks, brnRunDrawerSwipeAreaCommand } from './brn-drawer-swipe-area-runner';
import { BRN_DRAWER_ROOT, type BrnDrawerRootRef, type BrnDrawerSnapPointChangeDetails } from './brn-drawer-token';
import { BrnDrawerTouchArbiter } from './brn-drawer-touch-part';
import {
	brnDrawerPopupHeight,
	brnDrawerRelayedSwipeProgress,
	brnDrawerSelectedSnapPoint,
	brnDrawerSignedSnapPointOffset,
	brnDrawerSwipeDismissed,
	brnDrawerSwipeEnabled,
	brnDrawerSwipeStrength,
	brnDrawerSwiping,
	brnDrawerSwipingWithProgress,
} from './model/brn-drawer-derived';
import {
	type BrnDrawerContext,
	type BrnDrawerSnapInput,
	type BrnDrawerSwipeDirection,
	brnInitialDrawerState,
} from './model/brn-drawer-model';
import {
	type BrnDrawerNestedReport,
	type BrnDrawerNestingCommand,
	type BrnDrawerNestingEvent,
	type BrnDrawerNestingState,
	brnDrawerFrontmostHeight,
	brnDrawerNestedOpenCount,
	brnDrawerNestedPresent,
	brnDrawerNestedReport,
	brnDrawerNestedSwipeProgress,
	brnDrawerNestedSwiping,
	brnInitialDrawerNestingState,
	nextBrnDrawerNestingState,
} from './model/brn-drawer-nesting';
import {
	type BrnDrawerProgramCommand,
	type BrnDrawerProgramEvent,
	type BrnDrawerProgramState,
	brnInitialDrawerProgramState,
	nextBrnDrawerProgramState,
} from './model/brn-drawer-program';
import { brnDrawerOwnVisual } from './model/brn-drawer-provider';
import type { BrnDrawerSnapPoint } from './model/brn-drawer-snap-points';
import type {
	BrnDrawerSwipeAreaCommand,
	BrnDrawerSwipeAreaContext,
	BrnDrawerSwipeAreaEvent,
} from './model/brn-drawer-swipe-area';
import { brnDrawerSwipeAreaContextOf } from './model/brn-drawer-swipe-area-derived';
import {
	type BrnDrawerSwipeAreasState,
	brnInitialDrawerSwipeAreas,
	nextBrnDrawerSwipeAreas,
} from './model/brn-drawer-swipe-areas';
import {
	brnDrawerDriverBackdropProgress,
	brnDrawerDriverMovement,
	brnDrawerSwipeDriver,
} from './model/brn-drawer-swipe-driver';
import type { BrnDrawerTouchEvent } from './model/brn-drawer-touch-model';

@Directive({
	selector: '[brnDrawer],brn-drawer',
	exportAs: 'brnDrawer',
	providers: [{ provide: BRN_DRAWER_ROOT, useExisting: BrnDrawer }],
	hostDirectives: [
		{
			directive: BrnDialog,
			inputs: ['disablePointerDismissal', 'closeOnEscape', 'dialogRole', 'triggerRemoved'],
		},
	],
})
export class BrnDrawer implements OnChanges, OnInit, OnDestroy, BrnDrawerRootRef, BrnDrawerVisualSource {
	private readonly _dialog = inject(BrnDialog);
	private readonly _popover = inject(BrnPopover);
	private readonly _view = inject(DOCUMENT).defaultView;
	private readonly _parent = inject(BRN_DRAWER_ROOT, { skipSelf: true, optional: true });
	private readonly _provider = inject(BRN_DRAWER_PROVIDER, { optional: true });
	private readonly _nesting = brnProgram<
		BrnDrawerNestingState<BrnDrawerRootRef>,
		BrnDrawerNestingEvent<BrnDrawerRootRef>,
		BrnDrawerNestingCommand,
		null
	>({
		initial: brnInitialDrawerNestingState(),
		update: (state, event) => ({ ...nextBrnDrawerNestingState(state, event), result: null }),
		run: (command) => {
			this.send(command);
		},
	});
	private readonly _parentReport = this._parent?.attachNestedDrawer(this) ?? null;
	private readonly _providerReport = this._provider?.attachDrawer(this) ?? null;

	public readonly initialFocus = input<BrnInitialFocus | undefined, BrnUnset<BrnInitialFocus>>(undefined, {
		transform: brnOptional,
	});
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
	public readonly nested = this._parent !== null;
	private readonly _active = computed(() => this._popover.isOpen() && !this.nested);
	public readonly nestedCount = computed(() =>
		brnDrawerNestedOpenCount(this._nesting.state(), (child) => child.nestedCount()),
	);
	public readonly nestedPresent = computed(() => brnDrawerNestedPresent(this._nesting.state()));
	public readonly nestedSwiping = computed(() =>
		brnDrawerNestedSwiping(
			this._nesting.state(),
			(child) => child.swipingWithProgress(),
			(child) => child.nestedSwiping(),
		),
	);
	public readonly nestedSwipeProgress = computed(() =>
		brnDrawerNestedSwipeProgress(this._nesting.state(), (child) => child.relayedSwipeProgress()),
	);

	public readonly context = computed((): BrnDrawerContext => {
		const snapPoints = this.snapPoints() ?? [];
		const fallback = this.defaultSnapPoint();
		return {
			swipeDirection: this.swipeDirection(),
			snapPoints,
			defaultSnapPoint: fallback === undefined ? (snapPoints[0] ?? null) : fallback,
			snapToSequentialPoints: this.snapToSequentialPoints(),
			swipeEnabled: brnDrawerSwipeEnabled(this._popover.isOpen(), this.nestedCount()),
		};
	});

	private readonly _touch = new BrnDrawerTouchArbiter({
		view: this._view,
		context: () => ({ swipeDirection: this.swipeDirection(), swipeEnabled: this.context().swipeEnabled }),
		popup: () => this._popover.parts.content(),
		send: (event) => {
			this.send(event);
		},
	});

	private readonly _target = brnDrawerRunTarget(this, this._popover, this._touch);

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
	private readonly _areaContext = computed((): BrnDrawerSwipeAreaContext =>
		brnDrawerSwipeAreaContextOf(this.state(), this._popover.isOpen()),
	);
	private readonly _swipeArea = brnProgram<
		BrnDrawerSwipeAreasState,
		BrnDrawerSwipeAreaEvent,
		BrnDrawerSwipeAreaCommand,
		null
	>({
		initial: brnInitialDrawerSwipeAreas(),
		update: (state, event) => ({ ...nextBrnDrawerSwipeAreas(state, event, this._areaContext()), result: null }),
		run: (command) => {
			brnRunDrawerSwipeAreaCommand(command, this._popover);
		},
	});
	public readonly swipeAreas = this._swipeArea.state;
	public readonly swipeDriver = computed(() =>
		brnDrawerSwipeDriver(this.state(), this._swipeArea.state(), this._areaContext()),
	);
	public readonly swipeMovement = computed(() =>
		brnDrawerDriverMovement(this.swipeDriver(), this.state(), this.context()),
	);
	public readonly snapPointOffset = computed(() => brnDrawerSignedSnapPointOffset(this.state(), this.context()));
	public readonly swipeProgress = computed(() =>
		brnDrawerDriverBackdropProgress(this.swipeDriver(), this.state(), this.context(), this._active()),
	);
	public readonly relayedSwipeProgress = computed(() =>
		brnDrawerRelayedSwipeProgress(this.state(), this.context(), this.nestedSwipeProgress()),
	);
	public readonly swipeDismissed = computed(() => brnDrawerSwipeDismissed(this.state()));
	public readonly popupHeight = computed(() => brnDrawerPopupHeight(this.state()));
	public readonly frontmostHeight = computed(() =>
		brnDrawerFrontmostHeight(this._nesting.state(), this.popupHeight(), (child) => child.frontmostHeight()),
	);
	public readonly swipingWithProgress = computed(() => brnDrawerSwipingWithProgress(this.state()));
	public readonly visual = computed(() =>
		brnDrawerOwnVisual(this.state(), this.context(), !this._active(), this.frontmostHeight(), this.swipeDriver()),
	);
	public readonly swipeStrength = computed(() => brnDrawerSwipeStrength(this.state()));

	constructor() {
		brnDrawerGuardReleaseClicks(this._popover);
		this._popover.behavior.add({
			closeWatcher: () => brnDrawerAndroid(this._view),
			initialFocus: () => this.initialFocus() ?? (() => this._popover.parts.content()),
			announces: () => true,
			announced: (announcement) => {
				switch (announcement.type) {
					case 'announce-opened': {
						this._parentReport?.opened();
						this._providerReport?.opened();
						this.send({ type: 'opened' });
						this.sendSwipeArea({ type: 'drawer-opened' });
						return;
					}
					case 'announce-closed': {
						this._parentReport?.closed();
						this._providerReport?.closed();
						this.send({ type: 'closed', reason: this._popover.api.reason() ?? 'none' });
						return;
					}
					case 'announce-hidden': {
						this._parentReport?.hidden();
						this._providerReport?.hidden();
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
		if (brnDrawerChangedLater(changes.snapPoint)) this.send({ type: 'snap-point-input', input: this._snapInput() });
		if (brnDrawerChangedLater(changes.snapPoints) || brnDrawerChangedLater(changes.defaultSnapPoint)) {
			this.send({ type: 'snap-points-input' });
		}
	}

	ngOnDestroy(): void {
		this.send({ type: 'destroyed' });
	}

	send(event: BrnDrawerProgramEvent): void {
		this._program.send(event);
	}

	sendSwipeArea(event: BrnDrawerSwipeAreaEvent): void {
		this._swipeArea.send(event);
	}

	sendTouch(event: BrnDrawerTouchEvent): void {
		this._touch.send(event);
	}

	attachNestedDrawer(child: BrnDrawerRootRef): BrnDrawerNestedReport {
		return brnDrawerNestedReport(child, (event) => this._nesting.send(event));
	}

	setSnapPoint(value: BrnDrawerSnapPoint | null): void {
		this.send({ type: 'snap-point-requested', value });
	}

	private _snapInput(): BrnDrawerSnapInput {
		const value = this.snapPoint();
		return value === undefined ? { kind: 'unset' } : { kind: 'set', value };
	}
}
