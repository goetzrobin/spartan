import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft } from '@ng-icons/lucide';
import { BrnButton } from '@spartan-ng/brain/button-next';
import { HlmButton, provideHlmButtonConfig } from '@spartan-ng/helm/button-next';
import { classes } from '@spartan-ng/helm/utils';
import { HlmCarousel } from './hlm-carousel';

@Component({
	selector: 'button[hlmCarouselPrevious],button[hlm-carousel-previous]',
	exportAs: 'hlmCarouselPrevious',
	imports: [NgIcon],
	providers: [provideIcons({ lucideChevronLeft }), provideHlmButtonConfig({ variant: 'outline', size: 'icon-sm' })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: HlmButton, inputs: ['variant', 'size'] }],
	host: {
		'data-slot': 'carousel-previous',
		'(click)': '_carousel.scrollPrev()',
	},
	template: `
		<ng-icon name="lucideChevronLeft" class="spartan-rtl-flip" />
		<span class="sr-only">Previous slide</span>
	`,
})
export class HlmCarouselPrevious {
	protected readonly _carousel = inject(HlmCarousel);

	constructor() {
		inject(BrnButton).registerDisabledSource(() => !this._carousel.canScrollPrev());
		classes(() => [
			'spartan-carousel-previous absolute touch-manipulation',
			this._carousel.orientation() === 'horizontal'
				? 'inset-y-0 -left-12 my-auto'
				: '-top-12 left-1/2 -translate-x-1/2 rotate-90',
		]);
	}
}
