import { isPlatformBrowser } from '@angular/common';
import {
	afterNextRender,
	booleanAttribute,
	computed,
	contentChildren,
	DestroyRef,
	Directive,
	DOCUMENT,
	ElementRef,
	forwardRef,
	inject,
	input,
	numberAttribute,
	type OnChanges,
	output,
	PLATFORM_ID,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { BrnIds, brnProgram, brnPx, type BrnPx } from '@spartan-ng/brain/core';
import {
	brnAssertUniqueIds,
	brnEnvironmentsOf,
	type BrnLayoutStorage,
	brnLayoutStorageOf,
	brnMeasure,
	brnObserveSize,
	brnOffsetsOf,
	brnPointerPrecisionOf,
	brnReadingDirectionOf,
	brnRegionAt,
	brnSeparationAround,
} from './brn-resizable-dom';
import { BrnResizableHandle } from './brn-resizable-handle';
import { BrnResizablePanel } from './brn-resizable-panel';
import { brnRunResizableCommand } from './brn-resizable-runner';
import {
	BRN_RESIZABLE_GROUP,
	brnConsumed,
	type BrnResizableGroupRef,
	type BrnResizableHandleRef,
	type BrnResizablePanelRef,
} from './brn-resizable-token';
import { brnCurrentLayout, brnGroupCursor, brnPanelsOf } from './model/brn-resizable-derived';
import {
	BRN_RESIZE_TARGET_MINIMUM_SIZE,
	brnHitTargetSize,
	type BrnResizeTargetMinimumSize,
} from './model/brn-resizable-hit-regions';
import type { BrnLayout } from './model/brn-resizable-layout';
import {
	type BrnElementOffset,
	brnInitialResizableState,
	type BrnOrientation,
	type BrnResizableCommand,
	type BrnResizableContext,
	type BrnResizableDecision,
	type BrnResizableEvent,
	type BrnResizableState,
	type BrnSavedLayoutText,
	type BrnSeparation,
} from './model/brn-resizable-model';
import { brnStorageKey } from './model/brn-resizable-resolution';
import { nextBrnResizableState } from './model/brn-resizable-steps';

export type { BrnLayoutStorage } from './brn-resizable-dom';

export const BRN_RESIZABLE_KEYBOARD_STEP = 5;
const ADVANCED_CURSOR_QUERY = 'cursor: ew-resize';

type Panel = BrnResizablePanelRef;
type Handle = BrnResizableHandleRef;
type State = BrnResizableState<Panel, Handle>;
type Event = BrnResizableEvent<Panel, Handle>;
type Context = BrnResizableContext<Panel, Handle>;

@Directive({
	selector: 'brn-resizable-group, [brnResizableGroup]',
	exportAs: 'brnResizableGroup',
	providers: [{ provide: BRN_RESIZABLE_GROUP, useExisting: forwardRef(() => BrnResizableGroup) }],
	host: {
		'[id]': 'groupId()',
		'[attr.data-group]': 'groupId()',
		'[attr.data-testid]': 'groupId()',
		'[attr.data-panel-group-id]': 'groupId()',
		'[attr.data-panel-group-direction]': 'orientation()',
		'[attr.data-orientation]': 'orientation()',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'data-panel-group': '',
		'data-slot': 'resizable-panel-group',
		'[style.display]': '"flex"',
		'[style.flex-direction]': 'orientation() === "vertical" ? "column" : "row"',
		'[style.flex-wrap]': '"nowrap"',
		'[style.overflow]': '"hidden"',
		'[style.cursor]': '_cursor()',
		'(pointermove)': '_moved($event)',
		'(pointerdown)': '_pressed($event)',
		'(pointerup)': '_released($event)',
		'(pointercancel)': '_cancelled($event)',
		'(lostpointercapture)': '_captureLost($event)',
		'(pointerleave)': '_left()',
	},
})
export class BrnResizableGroup implements BrnResizableGroupRef, OnChanges {
	private readonly _destroyRef = inject(DestroyRef);
	protected readonly _teardown = this._destroyRef.onDestroy(() => this._program.send({ type: 'destroyed' }));
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _document = inject(DOCUMENT);
	private readonly _generatedId = inject(BrnIds).next('brn-resizable-group-');
	private readonly _advancedCursor =
		isPlatformBrowser(inject(PLATFORM_ID)) &&
		(this._document.defaultView?.CSS.supports(ADVANCED_CURSOR_QUERY) ?? false);

	public readonly id = input<string | null>(null);
	public readonly orientation = input<BrnOrientation>('horizontal');
	public readonly layout = input<readonly number[]>([]);
	public readonly defaultLayout = input<BrnLayout | null>(null);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly disableCursor = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly keyboardResizeBy = input<number, unknown>(BRN_RESIZABLE_KEYBOARD_STEP, {
		transform: numberAttribute,
	});
	public readonly resizeTargetMinimumSize = input<BrnResizeTargetMinimumSize>(BRN_RESIZE_TARGET_MINIMUM_SIZE);
	public readonly autoSaveId = input<string | null>(null);
	public readonly storage = input<BrnLayoutStorage | null>(null);

	public readonly layoutChange = output<readonly number[]>();
	public readonly layoutChanged = output<readonly number[]>();
	public readonly dragStart = output();
	public readonly dragEnd = output();

	private readonly _children = contentChildren(BrnResizablePanel);
	private readonly _handles = contentChildren(BrnResizableHandle);

	protected readonly _program = brnProgram<State, Event, BrnResizableCommand<Handle>, BrnResizableDecision>({
		initial: brnInitialResizableState<Panel, Handle>(brnPx(0)),
		update: (state, event) =>
			nextBrnResizableState(
				state,
				event,
				untracked(() => this._context()),
			),
		run: (command) => {
			this._run(command);
		},
	});
	public readonly state = this._program.state;
	public readonly send = this._program.send;
	public readonly groupId = computed(() => this.id() ?? this._generatedId);
	public readonly inertHandles = computed<readonly Handle[]>(() =>
		this._handles().filter((handle) => this.disabled() || handle.disabled()),
	);
	public readonly context = computed<Context>(() => {
		brnAssertUniqueIds(this._children(), this._handles());
		return this._context();
	});
	public readonly currentLayout = computed<BrnLayout>(() => brnCurrentLayout(this.state()));

	private readonly _saved = computed<BrnSavedLayoutText | null>(() => {
		const id = this.autoSaveId();
		if (id === null) return null;
		const key = brnStorageKey(
			id,
			this._children().map((panel) => panel.panelId()),
		);
		return { key, text: brnLayoutStorageOf(this.storage(), this._document).getItem(key) };
	});

	protected readonly _cursor = computed(() =>
		brnGroupCursor(this.state(), this.orientation(), this.disableCursor(), this._advancedCursor),
	);

	constructor() {
		afterNextRender(() => {
			brnObserveSize(this._element, this._destroyRef, () => {
				this._program.send({ type: 'measured', groupSize: this._measure() });
			});
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnResizableGroup>): void {
		if (changes.layout !== undefined && !changes.layout.firstChange) {
			this._program.send({ type: 'layout-input-changed', value: this.layout() });
		}
	}

	public getLayout(): BrnLayout {
		return this.currentLayout();
	}

	public setLayout(layout: BrnLayout): BrnLayout {
		this._program.send({ type: 'program-layout', layout });
		return this.currentLayout();
	}

	public offsetsWith(panel: Panel): readonly BrnElementOffset<Panel>[] {
		return brnOffsetsOf([...brnPanelsOf(untracked(() => this.state())), panel]);
	}

	public separationOf(handle: Handle): BrnSeparation<Panel, Handle> | null {
		return brnSeparationAround(brnPanelsOf(this.state()), handle);
	}

	protected _moved(event: PointerEvent): void {
		this._program.send({
			type: 'pointer-moved',
			pointerId: event.pointerId,
			position: this._position(event),
			region: this._regionAt(event),
		});
	}

	protected _pressed(event: PointerEvent): void {
		if (event.defaultPrevented) return;
		const outcome = this._program.send({
			type: 'pointer-pressed',
			pointerId: event.pointerId,
			button: event.button,
			position: this._position(event),
			region: this._regionAt(event),
		});
		if (brnConsumed(outcome)) event.preventDefault();
	}

	protected _released(event: PointerEvent): void {
		const outcome = this._program.send({
			type: 'pointer-released',
			pointerId: event.pointerId,
			region: this._regionAt(event),
		});
		if (brnConsumed(outcome)) event.preventDefault();
	}

	protected _cancelled(event: PointerEvent): void {
		this._program.send({ type: 'pointer-cancelled', pointerId: event.pointerId });
	}

	protected _captureLost(event: PointerEvent): void {
		this._program.send({ type: 'pointer-capture-lost', pointerId: event.pointerId });
	}

	protected _left(): void {
		this._program.send({ type: 'pointer-left' });
	}

	private _regionAt(event: PointerEvent): BrnSeparation<Panel, Handle> | null {
		const minimum = brnHitTargetSize(this.resizeTargetMinimumSize(), brnPointerPrecisionOf(this._document.defaultView));
		return brnRegionAt(this._element, brnPanelsOf(this.state()), this._handles(), this.orientation(), minimum, event);
	}

	private _position(event: PointerEvent): BrnPx {
		return brnPx(this.orientation() === 'vertical' ? event.clientY : event.clientX);
	}

	private _measure(): BrnPx {
		return brnMeasure(
			brnPanelsOf(untracked(() => this.state())),
			untracked(() => this.orientation()),
		);
	}

	private _context(): Context {
		const panels = this._children();
		return {
			environments: brnEnvironmentsOf(this._document, panels),
			handles: this._handles(),
			inert: this.inertHandles(),
			input: this.layout(),
			defaultLayout: this.defaultLayout(),
			autoSaveId: this.autoSaveId(),
			saved: this._saved(),
			orientation: this.orientation(),
			direction: brnReadingDirectionOf(this._document, this._element),
			disabled: this.disabled(),
			keyboardStep: this.keyboardResizeBy(),
		};
	}

	private _run(command: BrnResizableCommand<Handle>): void {
		brnRunResizableCommand(command, {
			element: this._element,
			dragStart: this.dragStart,
			dragEnd: this.dragEnd,
			layoutChange: this.layoutChange,
			layoutChanged: this.layoutChanged,
			storage: () => untracked(() => brnLayoutStorageOf(this.storage(), this._document)),
			panels: () => brnPanelsOf(untracked(() => this.state())),
		});
	}
}
