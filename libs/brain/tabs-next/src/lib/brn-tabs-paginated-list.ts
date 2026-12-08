import {
	afterNextRender,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	Injector,
	input,
	NgZone,
	type OnChanges,
	output,
	type Signal,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import {
	BRN_TEXT_DIRECTION,
	brnMs,
	brnProgram,
	brnPx,
	type BrnPx,
	type BrnTextDirection,
} from '@spartan-ng/brain/core';
import { BrnTimeExecutor } from '@spartan-ng/brain/popover-next';
import { BrnTabsList, brnTabsOptionalBoolean } from './brn-tabs-list';
import {
	brnObserveTabsPaging,
	brnTabsLabelAt,
	brnTabsPagingDirectionOf,
	brnTabsPagingElementsOf,
	brnTabsPagingMetricsOf,
} from './brn-tabs-paging-dom';
import {
	brnRunTabsPagingCommand,
	type BrnTabsPagingRunTarget,
	type BrnTabsPagingTimeCommand,
} from './brn-tabs-paging-runner';
import { BRN_TABS_PAGING, type BrnTabsPagingRef, brnTabsParent } from './brn-tabs-token';
import { brnTabsActiveTab, brnTabsRegistered, brnTabsTabDisabled } from './model/brn-tabs-derived';
import {
	brnInitialTabsPagingState,
	type BrnTabsPagingCommand,
	type BrnTabsPagingEvent,
	type BrnTabsPagingMetrics,
	type BrnTabsPagingState,
	type BrnTabsScrollDirection,
} from './model/brn-tabs-paging-model';
import {
	brnTabsPagingAtEnd,
	brnTabsPagingAtStart,
	brnTabsPagingOffset,
	type BrnTabsPagingTiming,
	nextBrnTabsPagingState,
} from './model/brn-tabs-paging-steps';

const ENTER = 'Enter';
const SPACE = ' ';
const TIMING: BrnTabsPagingTiming = { holdDelay: brnMs(650), holdInterval: brnMs(100) };

type Event = BrnTabsPagingEvent<HTMLElement>;
type Command = BrnTabsPagingCommand<HTMLElement>;

@Directive({
	selector: '[brnTabsPaginatedList]',
	exportAs: 'brnTabsPaginatedList',
	providers: [{ provide: BRN_TABS_PAGING, useExisting: forwardRef(() => BrnTabsPaginatedList) }],
	hostDirectives: [BrnTabsList],
	host: {
		'(mouseleave)': 'stopScrolling()',
		'(focusin)': '_focusedIn($event)',
		'(keydown)': '_keyDown($event)',
	},
})
export class BrnTabsPaginatedList implements BrnTabsPagingRef, OnChanges {
	private readonly _root = brnTabsParent('paginated list');
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _providedDirection = inject(BRN_TEXT_DIRECTION, { optional: true });

	public readonly disablePagination = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly activateOnFocus = input<boolean | null, unknown>(null, { transform: brnTabsOptionalBoolean });

	public readonly selectFocusedIndex = output<number>();
	public readonly indexFocused = output<number>();

	private readonly _time: BrnTimeExecutor<BrnTabsPagingTimeCommand> = new BrnTimeExecutor<BrnTabsPagingTimeCommand>({
		destroyRef: this._destroyRef,
		zone: inject(NgZone),
		finished: (ended) => {
			const metrics = this.metrics();
			if (metrics !== null) this._program.send({ type: 'hold-elapsed', hold: ended.token, metrics });
		},
	});
	private readonly _target: BrnTabsPagingRunTarget = {
		injector: inject(Injector),
		destroyRef: this._destroyRef,
		host: this._element,
		time: this._time,
		selectFocusedIndex: this.selectFocusedIndex,
		indexFocused: this.indexFocused,
		direction: () => this._direction(),
		send: (event) => {
			this._program.send(event);
		},
	};
	private readonly _program = brnProgram<BrnTabsPagingState, Event, Command, null>({
		initial: brnInitialTabsPagingState(brnPx(0)),
		update: (state, event) => ({ ...nextBrnTabsPagingState(state, event, TIMING), result: null }),
		run: (command) => {
			brnRunTabsPagingCommand(command, this._target);
		},
	});

	public readonly state = this._program.state;
	public readonly showPaginationControls: Signal<boolean> = computed(() => this.state().paginated);
	public readonly disableScrollBefore: Signal<boolean> = computed(() => brnTabsPagingAtStart(this.state()));
	public readonly disableScrollAfter: Signal<boolean> = computed(() => brnTabsPagingAtEnd(this.state()));
	public readonly scrollDistance: Signal<BrnPx> = computed(() => this.state().distance);
	public readonly offset: Signal<number> = computed(() => brnTabsPagingOffset(this.state()));

	constructor() {
		this._destroyRef.onDestroy(() => {
			this._program.send({ type: 'destroyed' });
		});
		afterNextRender(() => {
			const elements = brnTabsPagingElementsOf(this._element);
			if (elements === null) return;
			brnObserveTabsPaging(elements, this._destroyRef, () => {
				this.updatePagination();
			});
			this.updatePagination();
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnTabsPaginatedList>): void {
		if (changes.activateOnFocus !== undefined) {
			this._root.send({ type: 'activate-on-focus-input-changed', value: this.activateOnFocus() });
		}
		if (changes.disablePagination !== undefined) {
			this._program.send({ type: 'disabled-input-changed', disabled: this.disablePagination() });
		}
	}

	public updatePagination(): void {
		this._program.send({ type: 'layout-changed' });
	}

	public scrollTo(position: number): void {
		const metrics = this.metrics();
		if (metrics !== null) this._program.send({ type: 'program-scroll', position: brnPx(position), metrics });
	}

	public reveal(label: HTMLElement): void {
		this._program.send({ type: 'label-activated', label });
	}

	public page(toward: BrnTabsScrollDirection): void {
		const metrics = this.metrics();
		if (metrics !== null) this._program.send({ type: 'paginator-clicked', toward, metrics });
	}

	public startScrolling(toward: BrnTabsScrollDirection, primary: boolean): void {
		this._program.send({ type: 'paginator-pressed', toward, primary });
	}

	public stopScrolling(): void {
		this._program.send({ type: 'hold-released' });
	}

	public metrics(): BrnTabsPagingMetrics | null {
		const elements = brnTabsPagingElementsOf(this._element);
		return elements === null ? null : brnTabsPagingMetricsOf(elements, this._direction());
	}

	protected _focusedIn(event: FocusEvent): void {
		const label = brnTabsLabelAt(event.target, this._element);
		if (label === null) return;
		this._program.send({ type: 'label-focused', label, index: this._indexOf(label) });
	}

	protected _keyDown(event: KeyboardEvent): void {
		if (event.key !== ENTER && event.key !== SPACE) return;
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		const label = brnTabsLabelAt(event.target, this._element);
		if (label === null) return;
		const machine = untracked(() => this._root.machine());
		const tab = brnTabsRegistered(machine).find((candidate) => candidate.element === label);
		if (tab === undefined) return;
		this._program.send({
			type: 'label-key-activated',
			index: this._indexOf(label),
			selected: brnTabsActiveTab(machine) === tab,
			disabled: brnTabsTabDisabled(machine, tab),
		});
	}

	private _indexOf(label: HTMLElement): number {
		return brnTabsRegistered(untracked(() => this._root.machine())).findIndex((tab) => tab.element === label);
	}

	private _direction(): BrnTextDirection {
		return untracked(() => this._providedDirection?.()) ?? brnTabsPagingDirectionOf(this._element);
	}
}
