import {
	DestroyRef,
	Directive,
	Injector,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	afterNextRender,
	computed,
	forwardRef,
	inject,
	input,
	output,
	untracked,
} from '@angular/core';
import { type BrnHighlightReason, type BrnPointerType, brnProgram } from '@spartan-ng/brain/core';
import {
	type BrnFilterCommand,
	type BrnFilterContext,
	type BrnFilterKeyPress,
	type BrnFilterKeyResult,
	type BrnFilterMatching,
	type BrnFilterModality,
	type BrnFilterPointerExit,
	BrnFilterProgram,
	type BrnFilterValueChangeReason,
	brnFilterClearShown,
	brnFilterContains,
	brnFilterEmpty,
	brnFilterGroupHidden,
	brnFilterHighlightOfState,
	brnFilterHighlighted,
	brnFilterInputHighlighted,
	brnFilterInputValue,
	brnFilterItemMatched,
	brnFilterTrimQuery,
} from '@spartan-ng/brain/filter-next';
import { brnRevealInList } from './brn-menu-dom';
import { brnMenuFilterEntryOf, brnMenuFilterRead } from './brn-menu-filter-items';
import { BRN_MENU_FILTER } from './brn-menu-filter-token';
import { type BrnMenuItemRef, BrnMenuStore } from './brn-menu-store';
import {
	BRN_MENU_FILTER_WITHOUT_INPUT,
	type BrnMenuFilterCommand,
	type BrnMenuFilterEvent,
	type BrnMenuFilterState,
	brnMenuFilterInputOf,
	nextBrnMenuFilterState,
} from './model/brn-menu-filter-model';

export type BrnMenuFilterFn = (itemText: string, query: string) => boolean;

export type BrnMenuAutoHighlight = boolean | 'always';

export interface BrnMenuFilterChangeDetails {
	readonly value: string;
	readonly reason: BrnFilterValueChangeReason;
	cancel(): void;
}

export interface BrnMenuInputRef {
	readonly element: HTMLElement;
	focus(): void;
	write(value: string): void;
}

function autoHighlightInput(value: unknown): BrnMenuAutoHighlight {
	if (value === 'always') return value;
	return value === true || value === '' || value === 'true';
}

/** Filters the items of the menu it is placed on by the text typed into its `brnMenuInput`. */
@Directive({
	selector: '[brnMenuFilter]',
	exportAs: 'brnMenuFilter',
	providers: [{ provide: BRN_MENU_FILTER, useExisting: forwardRef(() => BrnMenuFilter) }],
})
export class BrnMenuFilter implements OnChanges, OnInit {
	/** Decides whether an item matches the query; `null` shows every item, for a list filtered outside. */
	public readonly filter = input<BrnMenuFilterFn | null | undefined>(undefined);
	public readonly autoHighlight = input<BrnMenuAutoHighlight, unknown>(false, { transform: autoHighlightInput });
	public readonly locale = input<Intl.LocalesArgument>(undefined);
	public readonly value = input<string | undefined>(undefined);
	public readonly defaultValue = input<string>('');
	public readonly valueChange = output<string>();
	public readonly valueChangeDetails = output<BrnMenuFilterChangeDetails>();

	private readonly _injector = inject(Injector);
	private readonly _contains = computed(() =>
		brnFilterContains(new Intl.Collator(this.locale(), { usage: 'search', sensitivity: 'base' })),
	);
	private readonly _matching = computed<BrnFilterMatching>(() => {
		const filter = this.filter();
		return filter === null ? { kind: 'off' } : { kind: 'test', test: filter ?? this._contains() };
	});

	private readonly _list = new BrnFilterProgram<BrnMenuItemRef>({
		matching: untracked(this._matching),
		context: () => untracked(() => this._context()),
		run: (command) => {
			this._runList(command);
		},
	});
	private readonly _program = brnProgram<
		BrnMenuFilterState<BrnMenuInputRef>,
		BrnMenuFilterEvent<BrnMenuInputRef>,
		BrnMenuFilterCommand,
		null
	>({
		initial: BRN_MENU_FILTER_WITHOUT_INPUT,
		update: nextBrnMenuFilterState,
		run: (command) => {
			this._run(command);
		},
	});

	public readonly input = computed(() => brnMenuFilterInputOf(this._program.state()));
	public readonly highlighted = computed(() => brnFilterHighlighted(this._list.state()));
	public readonly highlightReason = computed<BrnHighlightReason>(() => {
		const highlight = brnFilterHighlightOfState(this._list.state());
		return highlight.kind === 'item' ? highlight.reason : 'none';
	});
	public readonly inputValue = computed(() => brnFilterInputValue(this._list.state()));
	public readonly inputHighlighted = computed(() => brnFilterInputHighlighted(this._list.state()));
	public readonly empty = computed(() => brnFilterEmpty(this._list.state()));
	public readonly clearable = computed(() => brnFilterClearShown(this._list.state()));

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._program.send({ type: 'destroyed' });
			this._list.destroyed();
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnMenuFilter>): void {
		const menu = this._injector.get(BrnMenuStore);
		const value = this.value();
		menu.reporting(null, 'none', () => {
			if (changes.filter !== undefined || changes.locale !== undefined) this._list.matchingChanged(this._matching());
			if (changes.value !== undefined && value !== undefined) this._list.valueChanged(value);
		});
	}

	ngOnInit(): void {
		if (this.value() === undefined && this.defaultValue() !== '') this._list.valueChanged(this.defaultValue());
	}

	public shows(item: BrnMenuItemRef): boolean {
		return brnFilterItemMatched(this._list.state(), item);
	}

	public groupHidden(key: string): boolean {
		return brnFilterGroupHidden(this._list.state(), key);
	}

	public groupAdded(key: string): void {
		this._list.groupRegistered({ key, parent: null, retained: false });
	}

	public groupRemoved(key: string): void {
		this._list.groupRemoved(key);
	}

	public itemAdded(item: BrnMenuItemRef): void {
		this._list.itemRegistered(untracked(() => brnMenuFilterEntryOf(item)));
		this._program.send({ type: 'items-changed' });
	}

	public itemChanged(): void {
		this._program.send({ type: 'items-changed' });
	}

	public itemRemoved(item: BrnMenuItemRef): void {
		this._list.itemRemoved(item);
	}

	public contentMutated(): void {
		this._program.send({ type: 'content-mutated' });
	}

	public inputRendered(ref: BrnMenuInputRef): void {
		this._program.send({ type: 'input-rendered', input: ref });
	}

	public inputRemoved(ref: BrnMenuInputRef): void {
		this._program.send({ type: 'input-removed', input: ref });
	}

	public edited(value: string, composing: boolean): void {
		this._list.inputEdited(value, composing);
		if (!composing) this._program.send({ type: 'input-edited' });
	}

	public compositionEnded(value: string): void {
		this._list.compositionEnded(value);
		this._program.send({ type: 'input-edited' });
	}

	public keyPressed(press: BrnFilterKeyPress): BrnFilterKeyResult {
		return this._list.keyPressed(press);
	}

	public inputFocused(fromItem: boolean): void {
		this._list.inputFocused(fromItem ? 'item' : 'elsewhere', false);
	}

	public inputBlurred(): void {
		this._list.inputBlurred();
	}

	public inputPressed(): void {
		this._list.inputPressed();
	}

	public inputHovered(): void {
		this._list.inputHovered();
	}

	public clearPressed(): void {
		this._list.clearPressed();
	}

	public highlight(item: BrnMenuItemRef, reason: BrnHighlightReason): void {
		this._list.highlight(item, reason);
	}

	public itemHovered(item: BrnMenuItemRef, pointerType: BrnPointerType): void {
		this._list.itemHovered(item, pointerType, true);
	}

	public itemsLeft(pointerType: BrnPointerType, to: BrnFilterPointerExit): void {
		this._list.itemsLeft(pointerType, to);
	}

	public opened(modality: BrnFilterModality): void {
		this._list.opened(modality, { kind: 'none' });
	}

	public closed(): void {
		this._list.closed();
	}

	public popupHidden(): void {
		this._list.hidden();
	}

	private _context(): BrnFilterContext {
		const menu = this._injector.get(BrnMenuStore);
		const autoHighlight = this.autoHighlight();
		return {
			autoHighlight,
			keepHighlight: autoHighlight === 'always',
			highlightItemOnHover: menu.highlightItemOnHover(),
			loopFocus: menu.loopsFocus(),
			skipDisabled: menu.skipsDisabled(),
			orientation: menu.orientation(),
			direction: menu.direction(),
			limit: null,
			normalizeQuery: brnFilterTrimQuery,
			highlightFollows: 'position',
		};
	}

	private _propose(value: string, reason: BrnFilterValueChangeReason): void {
		const decision = new AbortController();
		this.valueChangeDetails.emit({
			value,
			reason,
			cancel: () => {
				decision.abort();
			},
		});
		if (decision.signal.aborted) return;
		if (untracked(this.value) === undefined) this._list.valueChanged(value);
		this._list.accepted(value, reason);
		this.valueChange.emit(value);
	}

	private _runList(command: BrnFilterCommand<BrnMenuItemRef>): void {
		switch (command.type) {
			case 'propose-value': {
				this._propose(command.value, command.reason);
				return;
			}
			case 'scroll-into-view': {
				const menu = this._injector.get(BrnMenuStore);
				brnRevealInList(untracked(menu.list)?.element ?? menu.content(), command.key.element);
				return;
			}
			case 'focus-input': {
				untracked(this.input)?.focus();
				return;
			}
			case 'report-highlight':
			case 'activate-item':
			case 'release-item': {
				return;
			}
		}
	}

	private _run(command: BrnMenuFilterCommand): void {
		switch (command.type) {
			case 'await-render': {
				afterNextRender(
					() => {
						this._program.send({ type: 'render-passed' });
					},
					{ injector: this._injector },
				);
				return;
			}
			case 'read-items': {
				this._injector.get(BrnMenuStore).reporting(null, 'none', () => {
					const { changed, order } = untracked(() => brnMenuFilterRead(this._list.state()));
					for (const entry of changed) this._list.itemChanged(entry);
					this._list.itemsOrdered(order);
				});
				return;
			}
			case 'write-input': {
				untracked(this.input)?.write(untracked(this.inputValue));
				return;
			}
		}
	}
}
