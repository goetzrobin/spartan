import {
	afterNextRender,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	numberAttribute,
	type OnInit,
} from '@angular/core';
import { BRN_SCROLL_AREA_DISABLE_SCROLLBAR_CLASS, brnObserveScrollAreaResize } from './brn-scroll-area-dom';
import { injectBrnScrollArea, provideBrnScrollAreaViewport } from './brn-scroll-area-token';
import { brnScrollAreaFocusable, brnScrollAreaOverflow } from './model/brn-scroll-area-derived';

function optionalTabIndex(value: unknown): number | undefined {
	return value === undefined || value === null || value === '' ? undefined : numberAttribute(value);
}

function pixels(value: number | null): string | null {
	return value === null ? null : `${value}px`;
}

@Directive({
	selector: '[brnScrollAreaViewport],brn-scroll-area-viewport',
	exportAs: 'brnScrollAreaViewport',
	providers: [provideBrnScrollAreaViewport(BrnScrollAreaViewport)],
	host: {
		class: BRN_SCROLL_AREA_DISABLE_SCROLLBAR_CLASS,
		'[attr.data-id]': '_root.rootId + "-viewport"',
		'[attr.tabindex]': '_tabIndex()',
		'[style.overflow]': '"scroll"',
		'[style.--scroll-area-overflow-x-start]': '_variables().xStart',
		'[style.--scroll-area-overflow-x-end]': '_variables().xEnd',
		'[style.--scroll-area-overflow-y-start]': '_variables().yStart',
		'[style.--scroll-area-overflow-y-end]': '_variables().yEnd',
		'[attr.data-scrolling]': '_root.scrolling() ? "" : null',
		'[attr.data-has-overflow-x]': '_root.hidden().horizontal ? null : ""',
		'[attr.data-has-overflow-y]': '_root.hidden().vertical ? null : ""',
		'[attr.data-overflow-x-start]': '_root.edges().xStart ? "" : null',
		'[attr.data-overflow-x-end]': '_root.edges().xEnd ? "" : null',
		'[attr.data-overflow-y-start]': '_root.edges().yStart ? "" : null',
		'[attr.data-overflow-y-end]': '_root.edges().yEnd ? "" : null',
		'(scroll)': '_scrolled()',
		'(wheel)': '_interacted()',
		'(pointermove)': '_interacted()',
		'(pointerenter)': '_interacted()',
		'(keydown)': '_interacted()',
	},
})
export class BrnScrollAreaViewport implements OnInit {
	protected readonly _root = injectBrnScrollArea('Viewport');
	private readonly _destroyRef = inject(DestroyRef);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly tabIndex = input<number | undefined, unknown>(undefined, {
		alias: 'tabindex',
		transform: optionalTabIndex,
	});

	protected readonly _tabIndex = computed(
		() => this.tabIndex() ?? (brnScrollAreaFocusable(this._root.machine()) ? 0 : -1),
	);

	protected readonly _variables = computed(() => {
		const overflow = brnScrollAreaOverflow(this._root.machine());
		return overflow.kind === 'unset'
			? { xStart: null, xEnd: null, yStart: null, yEnd: null }
			: {
					xStart: pixels(overflow.xStart),
					xEnd: pixels(overflow.xEnd),
					yStart: pixels(overflow.yStart),
					yEnd: pixels(overflow.yEnd),
				};
	});

	constructor() {
		afterNextRender({
			mixedReadWrite: () => {
				this._root.send({ type: 'viewport-mounted', viewport: this.element });
			},
		});
		brnObserveScrollAreaResize(
			this.element,
			(stop) => this._destroyRef.onDestroy(stop),
			() => {
				this.remeasure();
			},
		);
		this._destroyRef.onDestroy(() => {
			this._root.send({ type: 'part-detached', name: 'viewport', part: this.element });
		});
	}

	ngOnInit(): void {
		this._root.send({ type: 'part-attached', name: 'viewport', part: this.element });
	}

	public remeasure(): void {
		this._root.send({ type: 'measured', measurement: this._root.measure() });
	}

	protected _scrolled(): void {
		this._root.send({ type: 'scrolled', measurement: this._root.measure() });
	}

	protected _interacted(): void {
		this._root.send({ type: 'viewport-interacted' });
	}
}
