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
	output,
	untracked,
} from '@angular/core';
import { BrnIds, brnProgram, brnPx, type BrnPx } from '@spartan-ng/brain/core';
import {
	brnAssertUniqueIds,
	type BrnLayoutStorage,
	brnLayoutStorageOf,
	brnMeasure,
	brnObserveSize,
	brnPivotsOf,
	brnReadingDirectionOf,
	brnSizeContextOf,
} from './brn-resizable-dom';
import { BrnResizableHandle } from './brn-resizable-handle';
import { BrnResizablePanel } from './brn-resizable-panel';
import { brnRunResizableCommand } from './brn-resizable-runner';
import {
	BRN_RESIZABLE_GROUP,
	type BrnResizableGroupRef,
	type BrnResizableHandleRef,
	type BrnResizablePanelRef,
} from './brn-resizable-token';
import type { BrnCursorLimit } from './model/brn-resizable-cursor';
import {
	brnCursorLimitOf,
	brnPanelConstraintsOf,
	brnResolveLayout,
	brnStorageKey,
} from './model/brn-resizable-derived';
import {
	type BrnLayout,
	type BrnPanelConstraints,
	brnSeparatorAria,
	type BrnSeparatorAria,
} from './model/brn-resizable-layout';
import {
	brnInitialResizableState,
	type BrnOrientation,
	type BrnPivots,
	type BrnResizableCommand,
	type BrnResizableContext,
	type BrnResizableEvent,
	type BrnResizableState,
	type BrnSeparatorState,
} from './model/brn-resizable-model';
import { brnSeparatorState, nextBrnResizableState } from './model/brn-resizable-steps';
import type { BrnSizeContext } from './model/brn-resizable-units';

export type { BrnLayoutStorage } from './brn-resizable-dom';

export const BRN_RESIZABLE_KEYBOARD_STEP = 5;
export const BRN_RESIZABLE_STORAGE_PREFIX = 'spartan-resizable';

type Panel = BrnResizablePanelRef;
type Handle = BrnResizableHandleRef;
type State = BrnResizableState<Panel, Handle>;
type Event = BrnResizableEvent<Panel, Handle>;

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
	},
})
export class BrnResizableGroup implements BrnResizableGroupRef {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _document = inject(DOCUMENT);
	private readonly _generatedId = inject(BrnIds).next('brn-resizable-group-');
	private readonly _destroyRef = inject(DestroyRef);

	public readonly id = input<string | null>(null);
	public readonly orientation = input<BrnOrientation>('horizontal');
	public readonly layout = input<readonly number[]>([]);
	public readonly defaultLayout = input<BrnLayout | null>(null);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly disableCursor = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly keyboardResizeBy = input<number, unknown>(BRN_RESIZABLE_KEYBOARD_STEP, {
		transform: numberAttribute,
	});
	public readonly autoSaveId = input<string | null>(null);
	public readonly storage = input<BrnLayoutStorage | null>(null);

	public readonly layoutChange = output<readonly number[]>();
	public readonly layoutChanged = output<readonly number[]>();
	public readonly dragStart = output();
	public readonly dragEnd = output();

	private readonly _program = brnProgram<State, Event, BrnResizableCommand<Handle>>({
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
	public readonly groupId = computed(() => this.id() ?? this._generatedId);

	private readonly _children = contentChildren(BrnResizablePanel);
	private readonly _handles = contentChildren(BrnResizableHandle);
	public readonly handles = computed<readonly Handle[]>(() => this._handles());
	public readonly inertHandles = computed<readonly Handle[]>(() =>
		this._handles().filter((handle) => this.disabled() || handle.disabled()),
	);

	public readonly panels = computed<readonly BrnResizablePanel[]>(() => {
		const removed = this.state().removed;
		return this._children().filter((panel) => !removed.includes(panel));
	});

	public readonly constraints = computed<readonly BrnPanelConstraints[]>(() => {
		const panels = this.panels();
		brnAssertUniqueIds(panels, this._handles());
		return panels.map((panel) =>
			brnPanelConstraintsOf(
				{
					panelId: panel.panelId(),
					collapsible: panel.collapsible(),
					defaultSize: panel.defaultSize(),
					minSize: panel.minSize(),
					maxSize: panel.maxSize(),
					collapsedSize: panel.collapsedSize(),
				},
				this.sizeContext(panel.element),
			),
		);
	});

	private readonly _storageKey = computed(() => {
		const id = this.autoSaveId();
		return id === null ? null : brnStorageKey(BRN_RESIZABLE_STORAGE_PREFIX, id, this.constraints());
	});

	private readonly _saved = computed<BrnLayout | null>(() => {
		const key = this._storageKey();
		const value = key === null ? null : this._layoutStorage().getItem(key);
		return value === null ? null : (JSON.parse(value) as BrnLayout);
	});

	public readonly currentLayout = computed<BrnLayout>(() =>
		brnResolveLayout(this.state(), {
			constraints: this.constraints(),
			input: this.layout(),
			defaultLayout: this.defaultLayout(),
			saved: this._saved(),
		}),
	);

	constructor() {
		afterNextRender(() => {
			brnObserveSize(this._element, this._destroyRef, () => {
				this._measure();
			});
		});
	}

	public getLayout(): BrnLayout {
		return this.currentLayout();
	}

	public setLayout(layout: BrnLayout): BrnLayout {
		this.send({ type: 'program-layout', layout });
		return this.currentLayout();
	}

	public send(event: Event): readonly BrnResizableCommand<Handle>[] {
		if (this._destroyRef.destroyed) return [];
		const commands = this._program.send(event);
		const resolved = this._program.send({ type: 'layout-resolved', layout: untracked(() => this.currentLayout()) });
		return [...commands, ...resolved];
	}

	public panelIndex(panel: Panel): number {
		return this.panels().findIndex((candidate) => candidate === panel);
	}

	public explicitPanelId(index: number): boolean {
		return this.panels()[index]?.explicitId() ?? false;
	}

	public pivots(handle: Handle): BrnPivots {
		return brnPivotsOf(this.panels(), handle);
	}

	public separatorAria(handle: Handle): BrnSeparatorAria | null {
		const [first] = this.pivots(handle);
		if (first < 0) return null;
		return brnSeparatorAria(this.currentLayout(), this.constraints(), first);
	}

	public separatorState(handle: Handle): BrnSeparatorState {
		return brnSeparatorState(this.state(), handle);
	}

	public cursorLimit(): BrnCursorLimit {
		return brnCursorLimitOf(this.state(), this.orientation());
	}

	public position(event: PointerEvent): BrnPx {
		return brnPx(this.orientation() === 'vertical' ? event.clientY : event.clientX);
	}

	public sizeContext(element: HTMLElement): BrnSizeContext {
		return brnSizeContextOf(this._document, element, this.state().groupSize);
	}

	private _layoutStorage(): BrnLayoutStorage {
		return brnLayoutStorageOf(this.storage(), this._document);
	}

	private _context(): BrnResizableContext<Panel, Handle> {
		return {
			panels: this._children(),
			handles: this.handles(),
			inert: this.inertHandles(),
			constraints: this.constraints(),
			layout: this.currentLayout(),
			input: this.layout(),
			orientation: this.orientation(),
			direction: brnReadingDirectionOf(this._document, this._element),
			disabled: this.disabled(),
			keyboardStep: this.keyboardResizeBy(),
		};
	}

	private _run(command: BrnResizableCommand<Handle>): void {
		brnRunResizableCommand(command, {
			dragStart: this.dragStart,
			dragEnd: this.dragEnd,
			layoutChange: this.layoutChange,
			layoutChanged: this.layoutChanged,
			storageKey: () => untracked(() => this._storageKey()),
			storage: () => untracked(() => this._layoutStorage()),
			panels: () => untracked(() => this.panels()),
		});
	}

	private _measure(): void {
		const size = brnMeasure(
			untracked(() => this.panels()),
			untracked(() => this.orientation()),
		);
		this.send({ type: 'measured', groupSize: size });
	}
}
