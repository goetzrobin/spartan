import { Directive, ElementRef, type OnDestroy, computed, inject, input } from '@angular/core';
import { type BrnSequenceMove, brnFocusStaysInside } from '@spartan-ng/brain/core';
import {
	BrnPopover,
	BrnPopoverPopupBase,
	BrnPopoverPortal,
	brnPopoverInstant,
	injectBrnPopoverInstantRule,
	injectBrnPopoverPositionerClass,
	provideBrnPopoverFamily,
} from '@spartan-ng/brain/popover-next';
import { BrnSelectStore } from './brn-select-store';

const MOVES: Readonly<Record<string, BrnSequenceMove>> = {
	ArrowDown: 'next',
	ArrowUp: 'previous',
	Home: 'first',
	End: 'last',
};

@Directive({
	selector: '[brnSelectPopup]',
	exportAs: 'brnSelectPopup',
	providers: [provideBrnPopoverFamily('brnSelect')],
	hostDirectives: [BrnPopoverPopupBase],
	host: {
		role: 'listbox',
		tabindex: '-1',
		'[id]': '_popover.contentId()',
		'[attr.aria-readonly]': '_select.control.readonly() ? "true" : null',
		'[attr.data-instant]': '_instant()',
		'(keydown)': 'onKeyDown($event)',
		'(scroll)': 'onScroll()',
		'(focusout)': 'onFocusOut($event)',
	},
})
export class BrnSelectPopup implements OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly positionerClass = input<string>(injectBrnPopoverPositionerClass());

	protected readonly _select = inject(BrnSelectStore);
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

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.defaultPrevented) return;
		if (event.key === 'Tab') {
			event.preventDefault();
			this._popover.send({ type: 'focus-guard', guard: 'before-popup' }, event);
			this._popover.send({ type: 'popup-tab', backward: event.shiftKey }, event);
			return;
		}
		const move = MOVES[event.key];
		if (move !== undefined) {
			event.preventDefault();
			this._select.list.move(move);
			return;
		}
		if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
		const result = this._select.send({
			type: 'typed',
			key: event.key,
			at: event.timeStamp,
			highlighted: this._select.highlighted(),
		});
		if (!result.handled) return;
		event.preventDefault();
		event.stopPropagation();
	}

	protected onScroll(): void {
		this._select.scrolled(this._element);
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
