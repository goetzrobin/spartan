import {
	DestroyRef,
	Directive,
	ElementRef,
	type OnDestroy,
	afterNextRender,
	computed,
	inject,
	input,
	untracked,
} from '@angular/core';
import { brnComboboxKeyHandled, brnComboboxListId, brnComboboxPressHighlighted } from '@spartan-ng/brain/combobox-next';
import {
	BrnPopover,
	BrnPopoverPopupBase,
	BrnPopoverPortal,
	brnPopoverInstant,
	injectBrnPopoverInstantRule,
	injectBrnPopoverPositionerClass,
	provideBrnPopoverFamily,
} from '@spartan-ng/brain/popover-next';
import { BRN_AUTOCOMPLETE_IN_POPUP } from './brn-autocomplete-input';
import { BrnAutocompleteStore } from './brn-autocomplete-store';

@Directive({
	selector: '[brnAutocompletePopup]',
	exportAs: 'brnAutocompletePopup',
	providers: [provideBrnPopoverFamily('brnAutocomplete'), { provide: BRN_AUTOCOMPLETE_IN_POPUP, useValue: true }],
	hostDirectives: [BrnPopoverPopupBase],
	host: {
		tabindex: '-1',
		'[id]': '_popover.contentId()',
		'[attr.data-instant]': '_instant()',
		'[attr.role]': '_store.inputInsidePopup() ? "dialog" : "presentation"',
		'[attr.data-empty]': '_store.empty() ? "" : null',
		'(mousedown)': 'onMouseDown($event)',
		'(focusin)': 'onFocusIn($event)',
	},
})
export class BrnAutocompletePopup implements OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly positionerClass = input<string>(injectBrnPopoverPositionerClass());

	protected readonly _store = inject(BrnAutocompleteStore);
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
	private readonly _leaveControl = untracked(this._store.inputInsidePopup)
		? this._store.control.focusRegions.register(this._element)
		: () => undefined;

	ngOnDestroy(): void {
		this._leaveControl();
		this._unregister();
	}

	protected onFocusIn(event: FocusEvent): void {
		if (event.target === this._element) this._store.send({ type: 'popup-focused', openInput: this._store.openInput() });
	}

	protected onMouseDown(event: MouseEvent): void {
		if (event.target instanceof HTMLInputElement) return;
		event.preventDefault();
	}
}

@Directive({
	selector: '[brnAutocompleteList]',
	exportAs: 'brnAutocompleteList',
	host: {
		role: 'listbox',
		tabindex: '-1',
		'[id]': '_id()',
		'[attr.aria-readonly]': '_store.control.readonly() ? "true" : null',
		'[attr.data-empty]': '_store.empty() ? "" : null',
		'(keydown)': 'onKeyDown($event)',
		'(focusin)': 'onFocusIn()',
	},
})
export class BrnAutocompleteList {
	private readonly _popup = inject(BRN_AUTOCOMPLETE_IN_POPUP, { optional: true });
	protected readonly _store = inject(BrnAutocompleteStore);
	private readonly _popover = inject(BrnPopover);
	protected readonly _id = computed(() => brnComboboxListId(this._popover.contentId()));

	constructor() {
		const element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		const destroyRef = inject(DestroyRef);
		afterNextRender(() => {
			const observer = new MutationObserver(() => {
				this._store.send({ type: 'items-ordered', order: this._store.documentOrder() });
			});
			observer.observe(element, { childList: true, subtree: true });
			destroyRef.onDestroy(() => {
				observer.disconnect();
			});
		});
	}

	protected onFocusIn(): void {
		if (this._popup !== null) this._store.send({ type: 'popup-focused', openInput: this._store.openInput() });
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.key !== 'Enter') return;
		const result = this._store.send({ type: 'list-enter-pressed', cause: event });
		brnComboboxKeyHandled(result, event);
		brnComboboxPressHighlighted(result);
	}
}

@Directive({
	selector: '[brnAutocompletePortal]',
	exportAs: 'brnAutocompletePortal',
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: brnAutocompletePortalContext',
				'brnPopoverPortalContainer: brnAutocompletePortalContainer',
			],
		},
	],
})
export class BrnAutocompletePortal {}
