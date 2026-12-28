import { computed, Directive, ElementRef, inject, input } from '@angular/core';
import { brnDefaultButtonType } from '@spartan-ng/brain/core';
import { injectBrnMessageScrollerEngine } from './brn-message-scroller-engine';
import {
	brnMessageScrollerBehavior,
	brnMessageScrollerEdge,
	injectBrnMessageScroller,
} from './brn-message-scroller-token';
import {
	brnMessageScrollerDefaultLabel,
	brnMessageScrollerEdgeActive,
	brnMessageScrollerPainted,
} from './model/brn-message-scroller-derived';
import type { BrnMessageScrollerBehavior, BrnMessageScrollerEdge } from './model/brn-message-scroller-model';

@Directive({
	selector: 'button[brnMessageScrollerButton]',
	exportAs: 'brnMessageScrollerButton',
	host: {
		'[attr.aria-label]': 'resolvedAriaLabel()',
		'[attr.data-active]': 'active() ? "true" : "false"',
		'[attr.data-direction]': '_direction()',
		'[attr.inert]': 'active() ? null : ""',
		'[attr.tabindex]': 'active() ? null : -1',
		'[style.opacity]': '_painted() ? null : "0"',
		'[style.transition]': '_painted() ? null : "none"',
		'(click)': '_clicked($event)',
	},
})
export class BrnMessageScrollerButton {
	private readonly _engine = injectBrnMessageScrollerEngine('Button');
	private readonly _scroller = injectBrnMessageScroller();
	public readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;

	public readonly direction = input<BrnMessageScrollerEdge | undefined, unknown>(undefined, {
		transform: brnMessageScrollerEdge,
	});
	public readonly behavior = input<BrnMessageScrollerBehavior | undefined, unknown>(undefined, {
		transform: brnMessageScrollerBehavior,
	});
	public readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

	protected readonly _direction = computed(() => this.direction() ?? 'end');
	protected readonly _painted = computed(() => brnMessageScrollerPainted(this._engine.machine()));

	public readonly active = computed(() => brnMessageScrollerEdgeActive(this._scroller.scrollable(), this._direction()));
	public readonly resolvedAriaLabel = computed(
		() => this.ariaLabel() ?? brnMessageScrollerDefaultLabel(this._direction()),
	);

	constructor() {
		brnDefaultButtonType();
	}

	protected _clicked(event: MouseEvent): void {
		if (!this.active() || event.defaultPrevented) return;
		this.element.blur();
		const behavior = this.behavior() ?? 'smooth';
		if (this._direction() === 'start') this._scroller.scrollToStart({ behavior });
		else this._scroller.scrollToEnd({ behavior });
	}
}
