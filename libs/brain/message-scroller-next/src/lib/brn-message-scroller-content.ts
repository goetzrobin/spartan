import {
	afterNextRender,
	DestroyRef,
	Directive,
	DOCUMENT,
	ElementRef,
	inject,
	input,
	type OnChanges,
	Renderer2,
	untracked,
} from '@angular/core';
import {
	BRN_MESSAGE_SCROLLER_SPACER_ATTRIBUTE,
	brnObserveMessageScrollerChildren,
	brnObserveMessageScrollerResize,
} from './brn-message-scroller-dom';
import { injectBrnMessageScrollerEngine } from './brn-message-scroller-engine';

@Directive({
	selector: '[brnMessageScrollerContent],brn-message-scroller-content',
	exportAs: 'brnMessageScrollerContent',
	host: {
		role: 'log',
		'[attr.aria-relevant]': 'ariaRelevant() ?? "additions"',
	},
})
export class BrnMessageScrollerContent implements OnChanges {
	private readonly _scroller = injectBrnMessageScrollerEngine('Content');
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _renderer = inject(Renderer2);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	public readonly spacer: HTMLElement = inject(DOCUMENT).createElement('div');

	public readonly ariaRelevant = input<string | undefined>(undefined, { alias: 'aria-relevant' });
	public readonly spacerClassName = input<string | undefined>(undefined);

	constructor() {
		this._renderer.setAttribute(this.spacer, 'aria-hidden', 'true');
		this._renderer.setAttribute(this.spacer, BRN_MESSAGE_SCROLLER_SPACER_ATTRIBUTE, '');
		this._renderer.setAttribute(this.spacer, 'hidden', '');
		this._scroller.send({ type: 'content-attached', content: this.element });
		afterNextRender({
			mixedReadWrite: () => {
				this._mount();
			},
		});
		this._destroyRef.onDestroy(() => {
			if (this._spacerPlaced()) this._renderer.removeChild(this.element, this.spacer);
			this._scroller.send({ type: 'content-detached', content: this.element });
		});
	}

	private _spacerPlaced(): boolean {
		const state = untracked(this._scroller.machine);
		return state.kind !== 'destroyed' && state.content?.spacer === this.spacer;
	}

	ngOnChanges(): void {
		const className = this.spacerClassName();
		if (className) this._renderer.setAttribute(this.spacer, 'class', className);
		else this._renderer.removeAttribute(this.spacer, 'class');
	}

	private _mount(): void {
		this._renderer.appendChild(this.element, this.spacer);
		this._scroller.send({
			type: 'spacer-mounted',
			content: this.element,
			spacer: this.spacer,
			measurement: this._scroller.measure(),
		});
		const onDestroy = (stop: () => void) => this._destroyRef.onDestroy(stop);
		brnObserveMessageScrollerChildren(this.element, onDestroy, () => {
			this._scroller.send({ type: 'content-changed', measurement: this._scroller.measure() });
		});
		brnObserveMessageScrollerResize(this.element, onDestroy, () => {
			this._scroller.send({ type: 'resize-observed' });
		});
	}
}
