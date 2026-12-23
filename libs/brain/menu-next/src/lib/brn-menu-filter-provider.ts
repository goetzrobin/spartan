import {
	Directive,
	Injector,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	computed,
	forwardRef,
	inject,
	input,
	output,
	untracked,
} from '@angular/core';
import {
	type BrnFilterMatching,
	type BrnFilterValueChangeReason,
	brnFilterClearShown,
	brnFilterContains,
	brnFilterEmpty,
	brnFilterGroupHidden,
	brnFilterInputHighlighted,
	brnFilterItemVisible,
} from '@spartan-ng/brain/core';
import { brnRevealInList } from './brn-menu-dom';
import { brnMenuFilterRead, brnMenuFilterUnreachable } from './brn-menu-filter-items';
import { BRN_MENU_FILTER } from './brn-menu-filter-token';
import {
	type BrnMenuAutoHighlight,
	type BrnMenuFilterChangeDetails,
	type BrnMenuFilterFn,
	brnMenuAutoHighlightInput,
} from './brn-menu-filter-types';
import { brnMenuWebKit } from './brn-menu-item-dom';
import { type BrnMenuItemRef, BrnMenuStore } from './brn-menu-store';
import type { BrnMenuFilterCommand } from './model/brn-menu-focus-state';

@Directive({
	selector: '[brnMenuFilterProvider]',
	exportAs: 'brnMenuFilterProvider',
	providers: [{ provide: BRN_MENU_FILTER, useExisting: forwardRef(() => BrnMenuFilterProvider) }],
})
export class BrnMenuFilterProvider implements OnChanges, OnInit {
	public readonly filter = input<BrnMenuFilterFn | null | undefined>(undefined);
	public readonly autoHighlight = input<BrnMenuAutoHighlight, unknown>(false, { transform: brnMenuAutoHighlightInput });
	public readonly locale = input<Intl.LocalesArgument>(undefined);
	public readonly value = input<string | undefined>(undefined);
	public readonly defaultValue = input<string>('');
	public readonly valueChange = output<string>();
	public readonly valueChangeDetails = output<BrnMenuFilterChangeDetails>();

	private readonly _injector = inject(Injector);
	private readonly _webkit = brnMenuWebKit();
	private readonly _contains = computed(() =>
		brnFilterContains(new Intl.Collator(this.locale(), { usage: 'search', sensitivity: 'base' })),
	);
	public readonly matching = computed<BrnFilterMatching>(() => {
		const filter = this.filter();
		if (filter === null) return { kind: 'off' };
		return { kind: 'test', test: filter === undefined ? this._contains() : (text, query) => filter(text, query) };
	});

	private readonly _state = computed(() => this._menu().filterState());
	public readonly inputValue = computed(() => this._menu().inputValue());
	public readonly inputHighlighted = computed(() => brnFilterInputHighlighted(this._state()));
	public readonly empty = computed(() => brnFilterEmpty(this._state()));
	public readonly clearable = computed(() => brnFilterClearShown(this._state()));

	ngOnChanges(changes: SimpleChanges<BrnMenuFilterProvider>): void {
		const value = this.value();
		if (changes.filter !== undefined || changes.locale !== undefined) {
			this._menu().send({ type: 'filter', event: { type: 'matching-input-changed', matching: this.matching() } });
		}
		if (changes.value !== undefined && value !== undefined) this._changed(value);
		if (changes.autoHighlight !== undefined) this._menu().send({ type: 'auto-highlight-changed' });
	}

	ngOnInit(): void {
		if (this.value() === undefined && this.defaultValue() !== '') this._changed(this.defaultValue());
	}

	public shows(item: BrnMenuItemRef): boolean {
		return brnFilterItemVisible(this._state(), item, null);
	}

	/**
	 * Whether an item says it is selected. That is no attribute of a menu item, but VoiceOver in Safari does not follow
	 * `aria-activedescendant` without it. Only while the input has the focus, so it is not read out otherwise.
	 */
	public marksSelected(item: BrnMenuItemRef): boolean {
		if (!this._webkit || this._menu().input() === null || this._menu().highlighted() !== item) return false;
		const state = this._state();
		return state.kind === 'open' && state.inputFocusVisible;
	}

	public groupHidden(key: string): boolean {
		return brnFilterGroupHidden(this._state(), key);
	}

	public unreachable(): readonly BrnMenuItemRef[] {
		return untracked(() => brnMenuFilterUnreachable(this._state(), this._menu().itemsPending()));
	}

	public run(command: BrnMenuFilterCommand<BrnMenuItemRef>): void {
		switch (command.type) {
			case 'propose-value': {
				this._propose(command.value, command.reason);
				return;
			}
			case 'scroll-into-view': {
				const menu = this._menu();
				brnRevealInList(untracked(menu.list)?.element ?? menu.content(), command.key.element);
				return;
			}
		}
	}

	public readItems(): void {
		const menu = this._menu();
		const { hidden, shown, changed, order } = untracked(() => brnMenuFilterRead(this._state(), menu.hiddenItems()));
		for (const item of hidden) menu.send({ type: 'item-hidden', item });
		for (const entry of shown) menu.send({ type: 'filter', event: { type: 'item-registered', entry } });
		for (const entry of changed) menu.send({ type: 'filter', event: { type: 'item-changed', entry } });
		if (order !== null) menu.send({ type: 'filter', event: { type: 'items-ordered', keys: order } });
	}

	private _menu(): BrnMenuStore {
		return this._injector.get(BrnMenuStore);
	}

	private _changed(value: string): void {
		this._menu().send({ type: 'filter', event: { type: 'value-changed', value } });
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
		if (untracked(this.value) === undefined) this._changed(value);
		this._menu().send({ type: 'filter', event: { type: 'change-accepted', value, reason } });
		this.valueChange.emit(value);
	}
}
