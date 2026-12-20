import { computed, DestroyRef, Directive, ElementRef, inject, type OnInit } from '@angular/core';
import { injectBrnScrollArea } from './brn-scroll-area-token';
import { brnScrollAreaCornerRendered } from './model/brn-scroll-area-derived';

@Directive({
	selector: '[brnScrollAreaCorner],brn-scroll-area-corner',
	exportAs: 'brnScrollAreaCorner',
	host: {
		'aria-hidden': 'true',
		'[attr.hidden]': 'rendered() ? null : ""',
		'[style.display]': 'rendered() ? null : "none"',
		'[style.position]': '"absolute"',
		'[style.bottom]': '"0"',
		'[style.inset-inline-end]': '"0"',
		'[style.width]': '_root.cornerSize().width + "px"',
		'[style.height]': '_root.cornerSize().height + "px"',
	},
})
export class BrnScrollAreaCorner implements OnInit {
	protected readonly _root = injectBrnScrollArea('Corner');
	private readonly _destroyRef = inject(DestroyRef);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly rendered = computed(() => brnScrollAreaCornerRendered(this._root.machine()));

	constructor() {
		this._destroyRef.onDestroy(() => {
			this._root.send({ type: 'part-detached', name: 'corner', part: this.element });
		});
	}

	ngOnInit(): void {
		this._root.send({ type: 'part-attached', name: 'corner', part: this.element });
	}
}
