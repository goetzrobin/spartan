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
	numberAttribute,
	type OnChanges,
	output,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import {
	BRN_TEXT_DIRECTION,
	brnBooleanOrTrue,
	brnOptional,
	brnProgram,
	type BrnTextDirection,
} from '@spartan-ng/brain/core';
import {
	brnCompositeCaretOf,
	brnCompositeFieldOf,
	brnCompositeInDocumentOrder,
	brnCompositeItemAt,
	brnCompositeKeyOf,
	brnCompositeLabelOf,
	brnCompositeMeasureOf,
	brnCompositeModifiersOf,
	brnCompositeTargetOf,
	brnCompositeTextDirectionOf,
	brnCompositeVisible,
} from './brn-composite-dom';
import { brnRunCompositeCommand } from './brn-composite-runner';
import {
	BRN_COMPOSITE_CONFIG,
	BRN_COMPOSITE_ROOT,
	type BrnCompositeConfig,
	type BrnCompositeField,
	type BrnCompositeItemRef,
	type BrnCompositeRootRef,
} from './brn-composite-token';
import { brnCompositeHighlighted, brnCompositeItems, brnCompositeRegistered } from './model/brn-composite-derived';
import {
	type BrnCompositeCommand,
	type BrnCompositeContext,
	type BrnCompositeEvent,
	type BrnCompositeGridItemSize,
	type BrnCompositeLoopTarget,
	type BrnCompositeModifierKey,
	type BrnCompositeOrientation,
	type BrnCompositeResult,
	type BrnCompositeState,
	brnInitialCompositeState,
} from './model/brn-composite-model';
import { nextBrnCompositeState } from './model/brn-composite-steps';

type Item = BrnCompositeItemRef;
type State = BrnCompositeState<Item>;
type Event = BrnCompositeEvent<Item, BrnCompositeField>;
type Command = BrnCompositeCommand<Item, BrnCompositeField>;

const NO_GRID_COLS = 1;
const NO_CONFIG: BrnCompositeConfig = {};

@Directive({
	selector: '[brnCompositeRoot]',
	exportAs: 'brnCompositeRoot',
	providers: [{ provide: BRN_COMPOSITE_ROOT, useExisting: forwardRef(() => BrnCompositeRoot) }],
	host: {
		'[attr.dir]': 'dir()',
		'(keydown)': 'relayKeyboardEvent($event)',
		'(focusin)': '_focusedIn($event)',
		'(focusout)': '_focusedOut($event)',
		'(click)': '_clicked($event)',
	},
})
export class BrnCompositeRoot implements BrnCompositeRootRef, OnChanges {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _injector = inject(Injector);
	private readonly _providedDirection = inject(BRN_TEXT_DIRECTION, { optional: true });
	private readonly _config = computed(
		() => this._injector.get(BRN_COMPOSITE_CONFIG, null, { self: true, optional: true }) ?? NO_CONFIG,
	);

	public readonly orientation = input<BrnCompositeOrientation>('both');
	public readonly dir = input<BrnTextDirection | undefined, BrnTextDirection | null | undefined>(undefined, {
		transform: brnOptional,
	});
	public readonly loopFocus = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly enableHomeAndEndKeys = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly stopEventPropagation = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly modifierKeys = input<readonly BrnCompositeModifierKey[]>([]);
	public readonly highlightItemOnHover = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly disabledIndices = input<readonly number[] | undefined, readonly number[] | null | undefined>(
		undefined,
		{ transform: brnOptional },
	);
	public readonly cols = input<number, unknown>(NO_GRID_COLS, { transform: numberAttribute });
	public readonly dense = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly itemSizes = input<
		readonly BrnCompositeGridItemSize[] | undefined,
		readonly BrnCompositeGridItemSize[] | null | undefined
	>(undefined, { transform: brnOptional });
	public readonly loopTarget = input<BrnCompositeLoopTarget | undefined, BrnCompositeLoopTarget | null | undefined>(
		undefined,
		{ transform: brnOptional },
	);
	public readonly highlightedIndex = input<number | undefined, number | null | undefined>(undefined, {
		transform: brnOptional,
	});

	public readonly highlightedIndexChange = output<number>();

	protected readonly _program = brnProgram<State, Event, Command, BrnCompositeResult>({
		initial: brnInitialCompositeState<Item>(),
		update: (state, event) =>
			nextBrnCompositeState(
				state,
				event,
				untracked(() => this._context()),
			),
		run: (command) => {
			brnRunCompositeCommand(command, {
				element: this._element,
				highlightedIndexChange: this.highlightedIndexChange,
				direction: () => untracked(() => this._direction()),
				orientation: () => untracked(() => this._orientation()),
				loopTarget: () => untracked(() => this._loopTarget()),
				loopResolved: (index) => {
					this._program.send({ type: 'loop-target-resolved', index });
				},
			});
		},
	});
	public readonly state = this._program.state;
	public readonly send = this._program.send;
	public readonly items = computed(() => brnCompositeItems(this.state()));
	public readonly highlightedItem = computed(() => brnCompositeHighlighted(this.state()));
	public readonly currentIndex = computed(() => this.state().index);
	public readonly inert = computed(() => this._config().disabled?.() ?? this.disabled());

	private readonly _indexes = computed<ReadonlyMap<Item, number>>(
		() => new Map(this.items().flatMap((item, index) => (item === null ? [] : [[item, index] as const]))),
	);
	private readonly _orientation = computed(() => this._config().orientation?.() ?? this.orientation());

	constructor() {
		const zone = inject(NgZone);
		const destroyRef = inject(DestroyRef);
		destroyRef.onDestroy(() => {
			this._program.send({ type: 'destroyed' });
		});
		afterNextRender(() => {
			this.observe();
			const observer = new MutationObserver(() => {
				this.observe();
			});
			observer.observe(this._element, { childList: true, subtree: true });
			const hovered = (event: MouseEvent): void => {
				this._hovered(event);
			};
			zone.runOutsideAngular(() => {
				this._element.addEventListener('mousemove', hovered);
			});
			destroyRef.onDestroy(() => {
				observer.disconnect();
				this._element.removeEventListener('mousemove', hovered);
			});
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnCompositeRoot>): void {
		if (changes.disabledIndices !== undefined) {
			this._program.send({ type: 'disabled-indices-input-changed', indices: this.disabledIndices() ?? null });
		}
		const index = this.highlightedIndex();
		if (changes.highlightedIndex !== undefined && index !== undefined) {
			this._program.send({ type: 'highlight-input-changed', index });
		}
	}

	public indexOf(item: Item): number {
		return this._indexes().get(item) ?? -1;
	}

	public connected(): boolean {
		return this._element.isConnected;
	}

	public observe(): void {
		const items = brnCompositeRegistered(untracked(() => this.state()));
		if (items.length === 0) return;
		this._program.send({
			type: 'items-observed',
			observed: brnCompositeInDocumentOrder(items).map((item) => ({
				item,
				measure: brnCompositeMeasureOf(item.element),
			})),
			rootVisible: brnCompositeVisible(this._element),
		});
	}

	public syncTabStop(): void {
		this.observe();
		this._program.send({ type: 'tab-stop-sync-requested' });
	}

	public highlight(index: number): void {
		this._program.send({ type: 'highlight-requested', index });
	}

	public relayKeyboardEvent(event: KeyboardEvent): void {
		const key = brnCompositeKeyOf(event.key);
		if (key === null) return;
		this.observe();
		const outcome = this._program.send({
			type: 'key-pressed',
			key,
			modifiers: brnCompositeModifiersOf(event),
			caret: brnCompositeCaretOf(event),
			direction: untracked(() => this._direction()),
			cancelled: event.defaultPrevented,
		});
		if (outcome.kind === 'queued') return;
		if (outcome.result.stopPropagation) event.stopPropagation();
		if (outcome.result.preventDefault) event.preventDefault();
	}

	public labels(): readonly (string | null)[] {
		return this.items().map((item) => (item === null ? null : brnCompositeLabelOf(item)));
	}

	protected _focusedIn(event: FocusEvent): void {
		const target = brnCompositeTargetOf(event);
		const item = this._itemAt(target);
		if (item !== null) this._program.send({ type: 'item-focused', item });
		const field = brnCompositeFieldOf(target);
		if (field !== null) this._program.send({ type: 'field-focused', field });
	}

	protected _focusedOut(event: FocusEvent): void {
		if (this._itemAt(event.relatedTarget) !== null) return;
		this.observe();
		this._program.send({ type: 'focus-left' });
	}

	protected _clicked(event: MouseEvent): void {
		const item = this._itemAt(brnCompositeTargetOf(event));
		if (item !== null) this._program.send({ type: 'item-pressed', item });
	}

	private _hovered(event: MouseEvent): void {
		const item = this._itemAt(brnCompositeTargetOf(event));
		if (item !== null) this._program.send({ type: 'item-hovered', item });
	}

	private _loopTarget(): BrnCompositeLoopTarget | null {
		return this._config().loopTarget?.() ?? this.loopTarget() ?? null;
	}

	private _itemAt(target: EventTarget | null): Item | null {
		return brnCompositeItemAt(brnCompositeRegistered(untracked(() => this.state())), target);
	}

	private _direction(): BrnTextDirection {
		return (
			this._config().direction?.() ??
			this.dir() ??
			this._providedDirection?.() ??
			brnCompositeTextDirectionOf(this._element)
		);
	}

	private _context(): BrnCompositeContext {
		const config = this._config();
		const cols = config.cols?.() ?? this.cols();
		return {
			orientation: this._orientation(),
			loopFocus: config.loopFocus?.() ?? this.loopFocus(),
			enableHomeAndEndKeys: config.enableHomeAndEndKeys?.() ?? this.enableHomeAndEndKeys(),
			stopEventPropagation: config.stopEventPropagation?.() ?? this.stopEventPropagation(),
			modifierKeys: config.modifierKeys?.() ?? this.modifierKeys(),
			highlightItemOnHover: config.highlightItemOnHover?.() ?? this.highlightItemOnHover(),
			disabled: this.inert(),
			grid:
				cols > NO_GRID_COLS
					? {
							cols,
							dense: config.dense?.() ?? this.dense(),
							itemSizes: config.itemSizes?.() ?? this.itemSizes() ?? null,
						}
					: null,
			asksLoopTarget: this._loopTarget() !== null,
		};
	}
}
