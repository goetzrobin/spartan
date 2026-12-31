import { Directive, ElementRef, type OnDestroy, computed, contentChild, inject, input } from '@angular/core';
import { brnCompositeRootReads } from '@spartan-ng/brain/composite-next';
import { brnFocusStaysInside, brnIsTextField } from '@spartan-ng/brain/core';
import {
	BrnPopover,
	BrnPopoverPopupBase,
	BrnPopoverPortal,
	brnPopoverInstant,
	injectBrnPopoverInstantRule,
	injectBrnPopoverPositionerClass,
	provideBrnPopoverFamily,
} from '@spartan-ng/brain/popover-next';
import { BrnSelectInput } from './brn-select-input';
import { brnSelectKeyHandled, brnSelectKeyPress } from './brn-select-keys';
import { injectBrnSelectStore } from './brn-select-parent';

/** The popup of a select. Keys pressed in a text field inside it stay in the field, except Tab and Escape. */
@Directive({
	selector: '[brnSelectPopup]',
	exportAs: 'brnSelectPopup',
	providers: [provideBrnPopoverFamily('brnSelect')],
	hostDirectives: [BrnPopoverPopupBase],
	host: {
		tabindex: '-1',
		'[id]': '_popover.contentId()',
		'[attr.role]': '_role()',
		'[attr.aria-labelledby]': '_labelledBy()',
		'[attr.aria-multiselectable]': '_listbox() && _select.multiple() ? "true" : null',
		'[attr.aria-readonly]': '_listbox() && _select.control.readonly() ? "true" : null',
		'[attr.data-instant]': '_instant()',
		'[style.height]': '_select.aligned() ? "100%" : null',
		'[style.position]': '_scrolls() ? "relative" : null',
		'[style.max-height]': '_scrolls() ? "100%" : null',
		'[style.scrollbar-width]': '_scrolls() ? "none" : null',
		'(keydown)': 'onKeyDown($event)',
		'(keyup)': 'onKeyUp($event)',
		'(scroll)': 'onScroll()',
		'(window:resize)': 'onWindowResize($event)',
		'(focusout)': 'onFocusOut($event)',
	},
})
export class BrnSelectPopup implements OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly positionerClass = input<string>(injectBrnPopoverPositionerClass());

	protected readonly _select = injectBrnSelectStore('brnSelectPopup');
	protected readonly _popover = inject(BrnPopover);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _rule = injectBrnPopoverInstantRule();
	private readonly _input = contentChild(BrnSelectInput, { descendants: true });
	protected readonly _listbox = computed(() => !this._select.filterable && this._select.listbox() === 'popup');
	protected readonly _role = computed(() => {
		if (this._select.filterable) return 'dialog';
		return this._listbox() ? 'listbox' : 'presentation';
	});
	protected readonly _labelledBy = computed(() => {
		if (!this._select.filterable) return null;
		const label = this._select.control.labelId() ?? (this._select.labelled() ? this._select.labelId() : null);
		return label ?? this._popover.parts.triggerElements()[0]?.id ?? null;
	});
	protected readonly _scrolls = computed(() => this._listbox() && this._select.aligned());
	protected readonly _instant = computed(() => brnPopoverInstant(this._popover.api.state(), this._rule));
	private readonly _unregister = this._popover.parts.registerContent(this._element, {
		id: this.id,
		instant: this._instant,
		positionerClass: this.positionerClass,
		initialFocus: null,
	});

	constructor() {
		if (!this._select.filterable) return;
		this._popover.behavior.add({
			initialFocus: () => (input) => (input === 'touch' || input === 'pen' ? false : (this._input()?.element ?? false)),
		});
	}

	ngOnDestroy(): void {
		this._unregister();
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (brnCompositeRootReads(event, this._element)) event.stopPropagation();
		if (event.defaultPrevented) return;
		const [target = null] = event.composedPath();
		const press = brnSelectKeyPress(event, { kind: brnIsTextField(target) ? 'text-field' : 'popup' });
		const result = this._select.send({ type: 'key-pressed', press, cause: event });
		brnSelectKeyHandled(result, event);
		if (result.request === 'close') this._popover.send({ type: 'item-press' }, event);
		if (result.request === 'tab-forward' || result.request === 'tab-backward') {
			this._popover.send({ type: 'popup-tab', backward: result.request === 'tab-backward' }, event);
		}
	}

	protected onKeyUp(event: KeyboardEvent): void {
		this._select.send({ type: 'key-released', key: event.key });
	}

	protected onWindowResize(event: UIEvent): void {
		const result = this._select.send({ type: 'window-resized' });
		if (result.request === 'close') this._popover.send({ type: 'window-resize' }, event);
	}

	protected onScroll(): void {
		this._select.scrolled({ kind: 'popup' });
	}

	protected onFocusOut(event: FocusEvent): void {
		if (brnFocusStaysInside(this._element, event)) return;
		const trigger = this._popover.parts.triggerElements()[0];
		if (trigger !== undefined && event.relatedTarget === trigger) return;
		this._select.send({ type: 'focus-left' });
	}
}

@Directive({
	selector: '[brnSelectPortal]',
	exportAs: 'brnSelectPortal',
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: brnSelectPortalContext',
				'brnPopoverPortalContainer: brnSelectPortalContainer',
			],
		},
	],
})
export class BrnSelectPortal {}
