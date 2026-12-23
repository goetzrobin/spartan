import {
	DestroyRef,
	Directive,
	ElementRef,
	type OnDestroy,
	afterNextRender,
	computed,
	inject,
	input,
} from '@angular/core';
import {
	BrnPopover,
	BrnPopoverPopupBase,
	BrnPopoverPortal,
	brnPopoverInstant,
	brnTabbables,
	injectBrnPopoverInstantRule,
	injectBrnPopoverPositionerClass,
	provideBrnPopoverFamily,
} from '@spartan-ng/brain/popover-next';
import { BRN_COMBOBOX_IN_POPUP, brnComboboxListId } from './brn-combobox-input';
import { brnComboboxIsTextField, brnComboboxKeyHandled, brnComboboxPressHighlighted } from './brn-combobox-keys';
import { type BrnComboboxListPart, BrnComboboxPartsRegistry } from './brn-combobox-parts-registry';
import { BrnComboboxStore } from './brn-combobox-store';

@Directive({
	selector: '[brnComboboxPopup]',
	exportAs: 'brnComboboxPopup',
	providers: [provideBrnPopoverFamily('brnCombobox'), { provide: BRN_COMBOBOX_IN_POPUP, useValue: true }],
	hostDirectives: [BrnPopoverPopupBase],
	host: {
		'[id]': '_popover.contentId()',
		'[attr.tabindex]': '_store.inputInsidePopup() ? -1 : null',
		'[attr.data-instant]': '_instant()',
		'[attr.role]': '_store.inputInsidePopup() ? "dialog" : "presentation"',
		'[attr.data-empty]': '_store.empty() ? "" : null',
		'(mousedown)': 'onMouseDown($event)',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnComboboxPopup implements OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly positionerClass = input<string>(injectBrnPopoverPositionerClass());

	protected readonly _store = inject(BrnComboboxStore);
	protected readonly _popover = inject(BrnPopover);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _rule = injectBrnPopoverInstantRule();
	protected readonly _instant = computed(() => brnPopoverInstant(this._popover.api.state(), this._rule));
	private readonly _unregister = this._popover.parts.registerContent(this._element, {
		id: this.id,
		instant: this._instant,
		positionerClass: this.positionerClass,
		initialFocus: null,
	});

	private readonly _unregisterFocus = this._store.control.focusRegions.register(this._element);

	ngOnDestroy(): void {
		this._unregister();
		this._unregisterFocus();
	}

	protected onMouseDown(event: MouseEvent): void {
		if (brnComboboxIsTextField(event.target)) return;
		event.preventDefault();
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.key !== 'Tab' || event.defaultPrevented) return;
		const inside = brnTabbables(this._element);
		const edge = event.shiftKey ? inside[0] : inside.at(-1);
		const active = this._element.ownerDocument.activeElement;
		if (active !== this._element && active !== (edge ?? this._element)) return;
		event.preventDefault();
		this._popover.send({ type: 'focus-guard', guard: event.shiftKey ? 'before-popup' : 'after-popup' }, event);
	}
}

@Directive({
	selector: '[brnComboboxList]',
	exportAs: 'brnComboboxList',
	host: {
		role: 'listbox',
		'[id]': 'listId()',
		'[attr.aria-multiselectable]': '_store.multiple() ? "true" : null',
		'[attr.aria-readonly]': '_store.control.readonly() ? "true" : null',
		'[attr.data-empty]': '_store.empty() ? "" : null',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnComboboxList implements BrnComboboxListPart {
	public readonly id = input<string | undefined>(undefined);
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _store = inject(BrnComboboxStore);
	private readonly _popover = inject(BrnPopover);
	public readonly listId = computed(() => {
		const own = this.id() ?? '';
		return own === '' ? brnComboboxListId(this._popover.contentId()) : own;
	});

	constructor() {
		inject(DestroyRef).onDestroy(inject(BrnComboboxPartsRegistry).lists.register(this));
		afterNextRender(() => this._store.send({ type: 'list-rendered' }));
		inject(DestroyRef).onDestroy(() => this._store.send({ type: 'list-removed' }));
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.key !== 'Enter') return;
		const result = this._store.send({ type: 'list-enter-pressed', cause: event });
		brnComboboxKeyHandled(result, event);
		brnComboboxPressHighlighted(result);
	}
}

@Directive({
	selector: '[brnComboboxPortal]',
	exportAs: 'brnComboboxPortal',
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: brnComboboxPortalContext',
				'brnPopoverPortalContainer: brnComboboxPortalContainer',
			],
		},
	],
})
export class BrnComboboxPortal {}
