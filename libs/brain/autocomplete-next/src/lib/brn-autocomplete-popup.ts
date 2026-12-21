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
import { brnComboboxKeyHandled, brnComboboxListId } from '@spartan-ng/brain/combobox-next';
import { brnClickFromKey } from '@spartan-ng/brain/core';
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
		'[id]': '_popover.contentId()',
		'[attr.data-instant]': '_instant()',
		'[attr.role]': '_store.inputInsidePopup() ? "dialog" : "presentation"',
		'[attr.data-empty]': '_store.empty() ? "" : null',
		'(mousedown)': 'onMouseDown($event)',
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
	});

	ngOnDestroy(): void {
		this._unregister();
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
		'[id]': '_id()',
		'[attr.aria-readonly]': '_store.control.readonly() ? "true" : null',
		'[attr.data-empty]': '_store.empty() ? "" : null',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnAutocompleteList {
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

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.key !== 'Enter') return;
		const result = this._store.send({ type: 'list-enter-pressed', cause: event });
		brnComboboxKeyHandled(result, event);
		const pressing = this._store.pressing();
		if (result.request.kind === 'press-highlighted' && pressing !== null) brnClickFromKey(pressing.element, event);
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
