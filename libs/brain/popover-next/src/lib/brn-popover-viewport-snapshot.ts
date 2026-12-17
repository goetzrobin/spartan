import { Directive, ElementRef, type OnChanges, inject, input } from '@angular/core';

export type BrnPopoverViewportNodes = readonly Node[];

@Directive({ selector: '[brnPopoverViewportSnapshot]' })
export class BrnPopoverViewportSnapshot implements OnChanges {
	public readonly snapshot = input.required<BrnPopoverViewportNodes>({ alias: 'brnPopoverViewportSnapshot' });
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	ngOnChanges(): void {
		this._element.replaceChildren(...this.snapshot());
	}
}
