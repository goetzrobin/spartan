import {
	afterNextRender,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	Injector,
	input,
	type OnChanges,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_FORM_CONTROL_GOVERNOR,
	BRN_FORM_CONTROL_OWN,
	BrnFormControl,
	type BrnFormControlGovernor,
	provideBrnFormControl,
} from '@spartan-ng/brain/form-control-next';
import {
	brnPaginationControlsInOrder,
	brnPaginationFocusControl,
	brnPaginationFocusIdle,
	brnPaginationFocusStaysInside,
} from './brn-pagination-focus';
import {
	BRN_PAGINATION,
	BRN_PAGINATION_CONTROL,
	type BrnPaginationControlHandle,
	type BrnPaginationRef,
} from './brn-pagination-token';
import {
	BRN_PAGINATION_NO_PAGES,
	brnInitialPaginationState,
	type BrnPaginationCommand,
	type BrnPaginationContext,
	type BrnPaginationEdge,
	type BrnPaginationEvent,
	type BrnPaginationResult,
	type BrnPaginationState,
} from './model/brn-pagination-model';
import { nextBrnPaginationState } from './model/brn-pagination-update';
import {
	brnPaginationControls,
	brnPaginationFirstPage,
	brnPaginationFocusPlan,
	brnPaginationLastPage,
	brnPaginationMark,
	brnPaginationPageCount,
	brnParsePageCount,
} from './model/brn-pagination-views';

type Control = BrnPaginationControlHandle;

const ID_PREFIX = 'brn-pagination-';

@Directive({
	selector: '[brnPagination],brn-pagination',
	exportAs: 'brnPagination',
	providers: [
		provideBrnFormControl<number>({ idPrefix: ID_PREFIX, equalProposal: 'refused', ...BRN_PAGINATION_CONTROL }),
		{ provide: BRN_PAGINATION, useExisting: forwardRef(() => BrnPagination) },
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useFactory: () => inject(BrnPagination).governor },
	],
	hostDirectives: [
		{
			directive: BrnFormControl,
			inputs: ['value: page', 'defaultValue: defaultPage', 'disabled'],
			outputs: ['valueChange: pageChange', 'valueChangeDetails: pageChangeDetails'],
		},
	],
	host: {
		role: 'navigation',
		'[attr.data-page]': 'page()',
		'[attr.data-page-count]': 'pageCount()',
		'[attr.data-first-page]': '_firstPageMark()',
		'[attr.data-last-page]': '_lastPageMark()',
		'[attr.data-disabled]': '_disabledMark()',
		'(document:focusin)': '_documentFocusedIn($event)',
	},
})
export class BrnPagination implements BrnPaginationRef, OnChanges {
	private readonly _control = inject<BrnFormControl<number>>(BrnFormControl, { self: true });
	private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _injector = inject(Injector);
	private readonly _program = brnProgram<
		BrnPaginationState<Control>,
		BrnPaginationEvent<Event, Control>,
		BrnPaginationCommand<Event, Control>,
		BrnPaginationResult
	>({
		initial: brnInitialPaginationState<Control>(BRN_PAGINATION_NO_PAGES),
		update: (state, event) =>
			nextBrnPaginationState(
				state,
				event,
				untracked(() => this._context()),
			),
		run: (command) => {
			this._run(command);
		},
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => this._program.send({ type: 'destroyed' }));

	public readonly pageCountInput = input<number, unknown>(BRN_PAGINATION_NO_PAGES, {
		alias: 'pageCount',
		transform: brnParsePageCount,
	});

	public readonly pageChange = this._control.valueChange;
	public readonly pageChangeDetails = this._control.valueChangeDetails;

	public readonly governor: BrnFormControlGovernor<number> = {
		governance: computed(() => BRN_FORM_CONTROL_OWN),
		propose: (_value, _reason, _cause, settle) => {
			settle('refused');
		},
		valueChanged: () => {
			this._program.send({ type: 'page-changed' });
		},
		formWritten: () => undefined,
		disabledChanged: () => {
			this._program.send({ type: 'disabled-changed' });
		},
	};
	public readonly state = this._program.state;
	public readonly page = this._control.value;
	public readonly disabled = this._control.disabled;
	public readonly pageCount = computed(() => brnPaginationPageCount(this.state()));
	public readonly firstPage = computed(() => brnPaginationFirstPage(this.page()));
	public readonly lastPage = computed(() => brnPaginationLastPage(this.page(), this.pageCount()));
	protected readonly _firstPageMark = computed(() => brnPaginationMark(this.firstPage()));
	protected readonly _lastPageMark = computed(() => brnPaginationMark(this.lastPage()));
	protected readonly _disabledMark = computed(() => brnPaginationMark(this.disabled()));

	ngOnChanges(changes: SimpleChanges<BrnPagination>): void {
		if (changes.pageCountInput !== undefined) {
			this._program.send({ type: 'page-count-changed', pageCount: this.pageCountInput() });
		}
	}

	public goToPage(page: number): void {
		this._program.send({ type: 'program-page-requested', page });
	}

	public requestPage(page: number, cause: Event, ownDisabled: boolean): void {
		this._program.send({ type: 'page-requested', page, cause, ownDisabled });
	}

	public requestEdge(edge: BrnPaginationEdge, cause: Event, ownDisabled: boolean): void {
		this._program.send({ type: 'edge-requested', edge, cause, ownDisabled });
	}

	public controlDisabledChanged(): void {
		this._program.send({ type: 'control-disabled-changed' });
	}

	public controlAdded(control: Control): void {
		this._program.send({ type: 'control-added', control });
	}

	public controlRemoved(control: Control): void {
		this._program.send({ type: 'control-removed', control });
	}

	public focusEntered(control: Control): void {
		this._program.send({ type: 'focus-entered', target: control });
	}

	public focusBlurred(control: Control): void {
		this._program.send({ type: 'focus-blurred', target: control });
	}

	protected _documentFocusedIn(event: FocusEvent): void {
		if (!brnPaginationFocusStaysInside(this._host, event)) this._program.send({ type: 'focus-left' });
	}

	private _context(): BrnPaginationContext {
		return { page: this.page(), disabled: this.disabled() };
	}

	private _keepFocus(target: Control): void {
		const controls = brnPaginationControlsInOrder(brnPaginationControls(untracked(() => this.state())));
		const plan = brnPaginationFocusPlan<Control>({
			target,
			controls,
			focusIdle: brnPaginationFocusIdle(this._host, target),
			available: (control) => control.element.isConnected && !control.disabled(),
			current: (control) => control.selected(),
		});
		brnPaginationFocusControl(plan);
	}

	private _run(command: BrnPaginationCommand<Event, Control>): void {
		switch (command.type) {
			case 'propose-page': {
				this._control.propose(command.page, 'none', command.cause);
				return;
			}
			case 'keep-focus': {
				afterNextRender(
					() => {
						this._keepFocus(command.target);
					},
					{ injector: this._injector },
				);
				return;
			}
		}
	}
}
