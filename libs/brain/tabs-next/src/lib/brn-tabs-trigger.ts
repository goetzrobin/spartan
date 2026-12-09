import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { BrnCompositeItem } from '@spartan-ng/brain/composite-next';
import { BrnIds } from '@spartan-ng/brain/core';
import { brnTabsDropNativeDisabled, brnTabsNativeButton, brnTabsNativeClickKeys } from './brn-tabs-dom';
import { brnTabsListParent, brnTabsParent, type BrnTabsTabRef } from './brn-tabs-token';
import { brnTabsPanelIdOfTab, brnTabsTabSelected } from './model/brn-tabs-derived';

const ENTER = 'Enter';
const SPACE = ' ';

@Directive({
	selector: '[brnTabsTrigger]',
	exportAs: 'brnTabsTrigger',
	hostDirectives: [BrnCompositeItem],
	host: {
		role: 'tab',
		'[id]': 'tabId()',
		'[attr.type]': '_native ? "button" : null',
		'[attr.aria-selected]': 'selected()',
		'[attr.aria-controls]': '_panelId()',
		'[attr.aria-disabled]': 'disabled() ? "true" : null',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'[attr.data-active]': 'selected() ? "" : null',
		'[attr.data-state]': 'selected() ? "active" : "inactive"',
		'[attr.data-orientation]': '_orientation()',
		'[attr.data-activation-direction]': '_direction()',
		'(click)': '_clicked($event)',
		'(focus)': '_focused($event)',
		'(pointerdown)': '_pointerDown($event)',
		'(keydown)': '_keyDown($event)',
		'(keyup)': '_keyUp($event)',
	},
})
export class BrnTabsTrigger<T = unknown> implements BrnTabsTabRef, OnChanges, OnInit {
	protected readonly _list = brnTabsListParent('trigger');
	private readonly _root = brnTabsParent('trigger');
	private readonly _item = inject(BrnCompositeItem);
	private readonly _generatedId = inject(BrnIds).next('brn-tabs-trigger-');
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _native = brnTabsNativeButton(this.element);

	public readonly value = input.required<T>({ alias: 'brnTabsTrigger' });
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly id = input<string | null>(null);

	public readonly tabId = computed(() => this.id() ?? this._generatedId);
	public readonly selected = computed(() => brnTabsTabSelected(this._root.machine(), this));
	protected readonly _panelId = computed(() => brnTabsPanelIdOfTab(this._root.machine(), this));
	protected readonly _orientation = computed(() => this._root.machine().orientation);
	protected readonly _direction = computed(() => this._root.machine().direction);

	constructor() {
		brnTabsDropNativeDisabled(this.element);
		inject(DestroyRef).onDestroy(() => {
			this._root.send({ type: 'tab-removed', tab: this });
		});
	}

	ngOnInit(): void {
		this._item.changeInputs({ disabled: this.disabled(), focusableWhenDisabled: true });
		this._root.send({
			type: 'tab-added',
			tab: this,
			value: this.value(),
			disabled: this.disabled(),
			id: this.tabId(),
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnTabsTrigger<T>>): void {
		if (changes.disabled !== undefined) this._item.changeInputs({ disabled: this.disabled() });
		this._root.send({
			type: 'tab-input-changed',
			tab: this,
			value: this.value(),
			disabled: this.disabled(),
			id: this.tabId(),
		});
	}

	public markActive(active: boolean): void {
		this._item.changeInputs({ active });
	}

	protected _clicked(event: MouseEvent): void {
		if (event.button !== 0) return;
		this._pressed(event, event.detail > 0);
	}

	protected _focused(event: FocusEvent): void {
		this._root.send({ type: 'tab-focused', tab: this, source: event, placements: this._root.placements() });
	}

	protected _pointerDown(event: PointerEvent): void {
		this._root.send({ type: 'tab-pointer-down', tab: this, primary: event.button === 0 });
	}

	protected _keyDown(event: KeyboardEvent): void {
		if (event.target !== this.element) return;
		switch (brnTabsNativeClickKeys(this.element)) {
			case 'enter-and-space': {
				return;
			}
			case 'enter': {
				if (event.key === SPACE) event.preventDefault();
				return;
			}
			case 'none': {
				if (event.key === SPACE) event.preventDefault();
				if (event.key === ENTER) this._pressed(event, false);
				return;
			}
		}
	}

	protected _keyUp(event: KeyboardEvent): void {
		if (event.target !== this.element || event.key !== SPACE) return;
		switch (brnTabsNativeClickKeys(this.element)) {
			case 'enter-and-space': {
				return;
			}
			case 'enter':
			case 'none': {
				this._pressed(event, false);
				return;
			}
		}
	}

	private _pressed(source: KeyboardEvent | MouseEvent, pointer: boolean): void {
		this._root.send({
			type: 'tab-pressed',
			tab: this,
			source,
			pointer,
			modified: source.altKey || source.ctrlKey || source.metaKey || source.shiftKey,
			placements: this._root.placements(),
		});
	}
}
