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
	type Signal,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { BrnIds, brnOptional, type BrnOrientation, brnProgram, brnPx, type BrnPx } from '@spartan-ng/brain/core';
import {
	brnAssertUniqueIds,
	type BrnLayoutStorage,
	brnLayoutStorageOf,
	brnMeasure,
	brnMeasuresOf,
	brnObserveSize,
	brnOffsetsOf,
	brnSeparationAround,
} from './brn-resizable-dom';
import { brnListenToGroupPointer } from './brn-resizable-group-pointer';
import { BrnResizableHandle } from './brn-resizable-handle';
import { BrnResizablePanel } from './brn-resizable-panel';
import { brnRunResizableCommand } from './brn-resizable-runner';
import { brnWarnGroupStyle } from './brn-resizable-style-warning';
import {
	BRN_RESIZABLE_GROUP,
	type BrnResizableGroupRef,
	type BrnResizableHandleRef,
	type BrnResizablePanelRef,
	type BrnSetLayoutResult,
} from './brn-resizable-token';
import { type BrnCursorMember, brnTreeCursor } from './model/brn-resizable-cursor';
import { brnCurrentLayout, brnCursorMemberOf, brnPanelsOf } from './model/brn-resizable-derived';
import { BRN_RESIZE_TARGET_MINIMUM_SIZE, type BrnResizeTargetMinimumSize } from './model/brn-resizable-hit-regions';
import type { BrnLayout } from './model/brn-resizable-layout';
import {
	BRN_RESIZABLE_KEYBOARD_STEP,
	type BrnElementOffset,
	type BrnGroupOptions,
	brnInitialResizableState,
	type BrnResizableCommand,
	type BrnResizableContext,
	type BrnResizableEvent,
	type BrnResizableResult,
	type BrnResizableState,
	type BrnSeparation,
} from './model/brn-resizable-model';
import { nextBrnResizableState } from './model/brn-resizable-steps';
import { brnOptionsOf } from './model/brn-resizable-views';

export type { BrnLayoutStorage } from './brn-resizable-dom';

const OPTION_INPUTS = ['orientation', 'disabled', 'keyboardResizeBy', 'autoSaveId', 'defaultLayout'] as const;
const ADVANCED_CURSOR_QUERY = 'cursor: ew-resize';

type Panel = BrnResizablePanelRef;
type Handle = BrnResizableHandleRef;
type State = BrnResizableState<Panel, Handle>;
type Event = BrnResizableEvent<Panel, Handle>;
type Context = BrnResizableContext<Handle>;

@Directive({
	selector: 'brn-resizable-group, [brnResizableGroup]',
	exportAs: 'brnResizableGroup',
	providers: [{ provide: BRN_RESIZABLE_GROUP, useExisting: forwardRef(() => BrnResizableGroup) }],
	host: {
		'[id]': 'groupId()',
		'[attr.data-group]': 'groupId()',
		'[attr.data-testid]': 'groupId()',
		'[attr.data-panel-group-id]': 'groupId()',
		'[attr.data-panel-group-direction]': 'options().orientation',
		'[attr.data-orientation]': 'options().orientation',
		'[attr.data-disabled]': 'options().disabled ? "" : null',
		'data-panel-group': '',
		'[style.display]': '"flex"',
		'[style.flex-direction]': 'options().orientation === "vertical" ? "column" : "row"',
		'[style.flex-wrap]': '"nowrap"',
		'[style.overflow]': '"hidden"',
		'[style.cursor]': '_cursor()',
	},
})
export class BrnResizableGroup implements BrnResizableGroupRef, OnChanges {
	private readonly _destroyRef = inject(DestroyRef);
	protected readonly _teardown = this._destroyRef.onDestroy(() => this._program.send({ type: 'destroyed' }));
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _document = inject(DOCUMENT);
	private readonly _ancestor = inject(BrnResizableGroup, { optional: true, skipSelf: true });
	private readonly _generatedId = inject(BrnIds).next('brn-resizable-group-');
	private readonly _advancedCursor =
		isPlatformBrowser(inject(PLATFORM_ID)) &&
		(this._document.defaultView?.CSS.supports(ADVANCED_CURSOR_QUERY) ?? false);

	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptional });
	public readonly orientation = input<BrnOrientation>('horizontal');
	public readonly layout = input<readonly number[]>([]);
	public readonly defaultLayout = input<BrnLayout | undefined, BrnLayout | null | undefined>(undefined, {
		transform: brnOptional,
	});
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly disableCursor = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly keyboardResizeBy = input<number, unknown>(BRN_RESIZABLE_KEYBOARD_STEP, {
		transform: numberAttribute,
	});
	public readonly resizeTargetMinimumSize = input<BrnResizeTargetMinimumSize>(BRN_RESIZE_TARGET_MINIMUM_SIZE);
	public readonly autoSaveId = input<string | undefined, string | null | undefined>(undefined, {
		transform: brnOptional,
	});
	public readonly storage = input<BrnLayoutStorage | undefined, BrnLayoutStorage | null | undefined>(undefined, {
		transform: brnOptional,
	});

	public readonly layoutChange = output<readonly number[]>();
	public readonly layoutChanged = output<readonly number[]>();
	public readonly dragStart = output();
	public readonly dragEnd = output();

	private readonly _children = contentChildren(BrnResizablePanel);
	private readonly _handles = contentChildren(BrnResizableHandle);
	public readonly nestedGroups: Signal<readonly BrnResizableGroup[]> = contentChildren(BrnResizableGroup, {
		descendants: true,
	});

	protected readonly _program = brnProgram<State, Event, BrnResizableCommand<Handle>, BrnResizableResult>({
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
	public readonly context = computed<Context>(() => {
		brnAssertUniqueIds(this._children(), this._handles());
		return this._context();
	});
	public readonly currentLayout = computed<BrnLayout>(() => brnCurrentLayout(this.state()));
	public readonly options = computed<BrnGroupOptions>(() => brnOptionsOf(this.state()));
	private readonly _orientation = computed(() => this.options().orientation);

	public readonly pointerRoot: Signal<BrnResizableGroup> = computed(() => {
		const ancestor = this._ancestor;
		return ancestor?.nestedGroups().includes(this) ? ancestor.pointerRoot() : this;
	});
	public readonly cursorMember: Signal<BrnCursorMember> = computed(() =>
		brnCursorMemberOf(this.state(), this._orientation(), this.disableCursor()),
	);
	protected readonly _cursor: Signal<string | null> = computed(() =>
		this.pointerRoot() === this
			? brnTreeCursor(
					[this, ...this.nestedGroups()].map((group) => group.cursorMember()),
					this._advancedCursor,
				)
			: null,
	);

	constructor() {
		afterNextRender(() => {
			brnListenToGroupPointer({
				document: this._document,
				element: this._element,
				pointerHost: untracked(() => this.pointerRoot())._element,
				destroyRef: this._destroyRef,
				send: this._program.send,
				orientation: this._orientation,
				panels: () => brnPanelsOf(this.state()),
				handles: this._handles,
				minimumSize: this.resizeTargetMinimumSize,
			});
			brnObserveSize(this._element, this._destroyRef, () => {
				const panels = brnPanelsOf(untracked(() => this.state()));
				this._program.send({
					type: 'measured',
					groupSize: this._measure(),
					metrics: brnMeasuresOf(this._document, panels),
				});
			});
			if (typeof ngDevMode === 'undefined' || ngDevMode) {
				brnWarnGroupStyle(
					this._document,
					this._element,
					untracked(() => this._orientation()),
				);
			}
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnResizableGroup>): void {
		if (OPTION_INPUTS.some((name) => changes[name] !== undefined)) {
			this._program.send({ type: 'options-changed', options: this._inputOptions() });
		}
		if (changes.storage !== undefined && !changes.storage.firstChange) {
			this._program.send({ type: 'storage-changed' });
		}
		if (changes.layout !== undefined) {
			this._program.send({ type: 'layout-input-changed', value: this.layout() });
		}
	}

	public getLayout(): BrnLayout {
		return this.currentLayout();
	}

	public setLayout(layout: BrnLayout): BrnSetLayoutResult {
		const outcome = this._program.send({ type: 'program-layout', layout });
		switch (outcome.kind) {
			case 'queued': {
				return { kind: 'queued' };
			}
			case 'disposed': {
				return { kind: 'disposed' };
			}
			case 'stepped': {
				return { kind: 'applied', layout: outcome.result.layout };
			}
		}
	}

	public offsetsWith(panel: Panel): readonly BrnElementOffset<Panel>[] {
		return brnOffsetsOf([...brnPanelsOf(untracked(() => this.state())), panel]);
	}

	public separationOf(handle: Handle): BrnSeparation<Panel, Handle> | null {
		return brnSeparationAround(brnPanelsOf(this.state()), handle);
	}

	private _measure(): BrnPx {
		return brnMeasure(
			brnPanelsOf(untracked(() => this.state())),
			untracked(() => this._orientation()),
		);
	}

	private _context(): Context {
		const handles = this._handles();
		return { handles, inert: handles.filter((handle) => handle.disabled()) };
	}

	private _inputOptions(): BrnGroupOptions {
		return {
			orientation: this.orientation(),
			disabled: this.disabled(),
			keyboardStep: this.keyboardResizeBy(),
			autoSaveId: this.autoSaveId() ?? null,
			defaultLayout: this.defaultLayout() ?? null,
		};
	}

	private _run(command: BrnResizableCommand<Handle>): void {
		brnRunResizableCommand(command, {
			pointerHost: untracked(() => this.pointerRoot())._element,
			dragStart: this.dragStart,
			dragEnd: this.dragEnd,
			layoutChange: this.layoutChange,
			layoutChanged: this.layoutChanged,
			storage: () => untracked(() => brnLayoutStorageOf(this.storage() ?? null, this._document)),
			loaded: (key, text) => {
				this._program.send({ type: 'layout-loaded', key, text });
			},
			panels: () => brnPanelsOf(untracked(() => this.state())),
		});
	}
}
