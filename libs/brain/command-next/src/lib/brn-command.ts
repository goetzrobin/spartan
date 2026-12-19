import { isPlatformBrowser } from '@angular/common';
import {
	booleanAttribute,
	computed,
	contentChild,
	contentChildren,
	DestroyRef,
	Directive,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	output,
	PLATFORM_ID,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
	BrnIds,
	brnOptional,
	brnOptionalBoolean,
	type BrnPointerType,
	brnProgram,
	type BrnUnset,
} from '@spartan-ng/brain/core';
import {
	brnFilterEmpty,
	brnFilterGroupHidden,
	brnFilterHighlighted,
	brnFilterInputValue,
	brnFilterItemVisible,
	type BrnFilterNormalizeQuery,
	BrnFilterProgram,
	brnFilterQuery,
	brnFilterTrimQuery,
} from '@spartan-ng/brain/filter-next';
import {
	brnCommandContextOf,
	brnCommandEntryKey,
	brnCommandEntryText,
	brnCommandListContext,
	brnCommandMatchingOf,
} from './brn-command-context';
import { brnCommandKeyPressOf } from './brn-command-dom';
import {
	type BrnCommandRunTarget,
	type BrnCommandSearchChangeDetails,
	type BrnCommandValueChangeDetails,
	brnRunCommandCommand,
	brnRunCommandListCommand,
} from './brn-command-runner';
import {
	BRN_COMMAND,
	BRN_COMMAND_ITEM,
	BRN_COMMAND_LIST,
	type BrnCommandFilter,
	type BrnCommandItemEntry,
	type BrnCommandRef,
	type BrnCommandScore,
	injectBrnCommandConfig,
} from './brn-command-token';
import { brnCommandContains } from './model/brn-command-match';
import {
	type BrnCommandChangeFn,
	type BrnCommandCommand,
	brnCommandDisabled,
	type BrnCommandEvent,
	type BrnCommandResult,
	type BrnCommandState,
	type BrnCommandTouchFn,
	brnInitialCommandState,
} from './model/brn-command-model';
import { nextBrnCommandState } from './model/brn-command-steps';

@Directive({
	selector: '[brnCommand]',
	exportAs: 'brnCommand',
	providers: [
		{ provide: BRN_COMMAND, useExisting: forwardRef(() => BrnCommand) },
		{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BrnCommand), multi: true },
	],
	host: {
		'[id]': 'id() ?? _generatedId',
		'[attr.data-disabled]': 'disabled() ? "" : null',
	},
})
export class BrnCommand implements BrnCommandRef, ControlValueAccessor, OnChanges, OnInit {
	private readonly _config = injectBrnCommandConfig();
	private readonly _browser = isPlatformBrowser(inject(PLATFORM_ID));
	protected readonly _generatedId = inject(BrnIds).next('brn-command-');

	public readonly id = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly search = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly value = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly filter = input<BrnCommandFilter | false | undefined, BrnUnset<BrnCommandFilter | false>>(undefined, {
		transform: brnOptional,
	});
	public readonly score = input<BrnCommandScore | undefined, BrnUnset<BrnCommandScore>>(undefined, {
		transform: brnOptional,
	});
	public readonly normalizeQuery = input<BrnFilterNormalizeQuery | undefined, BrnUnset<BrnFilterNormalizeQuery>>(
		undefined,
		{ transform: brnOptional },
	);
	public readonly loop = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly vimBindings = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });

	public readonly searchChange = output<string>();
	public readonly searchChangeDetails = output<BrnCommandSearchChangeDetails>();
	public readonly valueChange = output<string | null>();
	public readonly valueChangeDetails = output<BrnCommandValueChangeDetails>();

	private readonly _items = contentChildren(BRN_COMMAND_ITEM, { descendants: true });
	private readonly _list = contentChild(BRN_COMMAND_LIST, { descendants: true });

	private readonly _matching = computed(() =>
		brnCommandMatchingOf(
			this.filter() ?? this._config.filter ?? brnCommandContains,
			this.score() ?? this._config.score,
		),
	);
	private readonly _normalize = computed(
		() => this.normalizeQuery() ?? this._config.normalizeQuery ?? brnFilterTrimQuery,
	);

	private readonly _target: BrnCommandRunTarget = {
		list: new BrnFilterProgram<string>({
			matching: untracked(this._matching),
			context: () =>
				untracked(() => brnCommandListContext(this.loop() ?? this._config.loop ?? true, this._normalize())),
			run: (command) => {
				brnRunCommandListCommand(command, this._target);
			},
		}),
		browser: this._browser,
		searchChange: this.searchChange,
		searchChangeDetails: this.searchChangeDetails,
		valueChange: this.valueChange,
		valueChangeDetails: this.valueChangeDetails,
		item: (key) => untracked(this._items).find((item) => item.key === key) ?? null,
		textOf: (key) => this.textOf(key),
		send: (event) => {
			this._program.send(event);
		},
	};
	private readonly _listState = this._target.list.state;

	private readonly _program = brnProgram<BrnCommandState, BrnCommandEvent, BrnCommandCommand, BrnCommandResult>({
		initial: brnInitialCommandState(),
		update: (state, event) =>
			nextBrnCommandState(
				state,
				event,
				untracked(() => brnCommandContextOf(this._listState(), this.vimBindings() ?? this._config.vimBindings ?? true)),
			),
		run: (command) => {
			brnRunCommandCommand(command, this._target);
		},
	});

	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._program.send({ type: 'destroyed' });
		this._target.list.destroyed();
	});

	public readonly disabled = computed(() => brnCommandDisabled(this._program.state()));
	public readonly searching = computed(() => brnFilterQuery(this._listState(), this._normalize()) !== '');
	public readonly empty = computed(() => brnFilterEmpty(this._listState()));
	public readonly inputValue = computed(() => brnFilterInputValue(this._listState()));
	public readonly highlightedValue = computed(() => {
		const key = brnFilterHighlighted(this._listState());
		return key === null ? null : this.textOf(key);
	});
	public readonly listId = computed(() => this._list()?.id() ?? null);
	public readonly activeDescendant = computed(() => {
		const key = brnFilterHighlighted(this._listState());
		return (
			this._items()
				.find((item) => item.key === key)
				?.domId() ?? null
		);
	});

	public ngOnChanges(changes: SimpleChanges): void {
		if (changes['filter'] || changes['score']) this._target.list.matchingChanged(this._matching());
		if (changes['disabledInput']) {
			this._program.send({ type: 'disabled-input-changed', disabled: this.disabledInput() });
		}
		const search = this.search();
		if (changes['search'] && search !== undefined) this._program.send({ type: 'search-input-changed', value: search });
		const value = this.value();
		const key = value === undefined ? null : this._keyOfText(value);
		if (changes['value'] && !changes['value'].firstChange && key !== null) this._target.list.highlight(key, 'none');
	}

	public ngOnInit(): void {
		const value = this.value();
		const key = value === undefined ? null : this._keyOfText(value);
		this._target.list.opened('keyboard', key === null ? { kind: 'none' } : { kind: 'item', key });
	}

	public highlighted(key: string): boolean {
		return brnFilterHighlighted(this._listState()) === key;
	}

	public visible(key: string): boolean {
		return brnFilterItemVisible(this._listState(), key, null);
	}

	public groupHidden(key: string): boolean {
		return brnFilterGroupHidden(this._listState(), key);
	}

	public textOf(key: string): string | null {
		return brnCommandEntryText(this._listState(), key);
	}

	public itemRegistered(entry: BrnCommandItemEntry): void {
		this._target.list.itemRegistered({ ...entry, opensSubmenu: false });
		this._followValue(entry);
	}

	public itemChanged(entry: BrnCommandItemEntry): void {
		this._target.list.itemChanged({ ...entry, opensSubmenu: false });
		this._followValue(entry);
	}

	public itemRemoved(key: string): void {
		this._target.list.itemRemoved(key);
	}

	public itemsRendered(): void {
		this._target.list.itemsOrdered(untracked(this._items).map((item) => item.key));
	}

	public groupRegistered(key: string, parent: string | null, retained: boolean): void {
		this._target.list.groupRegistered({ key, parent, retained });
	}

	public groupRemoved(key: string): void {
		this._target.list.groupRemoved(key);
	}

	public itemPressed(key: string): void {
		this._program.send({ type: 'item-pressed', key });
	}

	public itemHovered(key: string, pointerType: BrnPointerType): void {
		if (!untracked(this.disabled)) this._target.list.itemHovered(key, pointerType, true);
	}

	public inputEdited(value: string, composing: boolean): void {
		this._target.list.inputEdited(value, composing);
	}

	public compositionEnded(value: string): void {
		this._target.list.compositionEnded(value);
	}

	public inputKeyPressed(event: KeyboardEvent): void {
		const outcome = this._program.send({ type: 'key-pressed', press: brnCommandKeyPressOf(event) });
		if (outcome.kind === 'stepped' && outcome.result.preventDefault) event.preventDefault();
	}

	public inputBlurred(): void {
		this._program.send({ type: 'input-blurred' });
	}

	public writeValue(value: unknown): void {
		this._program.send({ type: 'form-value-written', value: typeof value === 'string' ? value : '' });
	}

	public registerOnChange(listener: BrnCommandChangeFn): void {
		this._program.send({ type: 'form-change-registered', listener });
	}

	public registerOnTouched(listener: BrnCommandTouchFn): void {
		this._program.send({ type: 'form-touch-registered', listener });
	}

	public setDisabledState(disabled: boolean): void {
		this._program.send({ type: 'form-disabled-changed', disabled });
	}

	private _keyOfText(text: string): string | null {
		return brnCommandEntryKey(untracked(this._listState), text);
	}

	private _followValue(entry: BrnCommandItemEntry): void {
		const value = untracked(this.value);
		if (value !== undefined && entry.text === value && untracked(this.highlightedValue) !== value) {
			this._target.list.highlight(entry.key, 'none');
		}
	}
}
