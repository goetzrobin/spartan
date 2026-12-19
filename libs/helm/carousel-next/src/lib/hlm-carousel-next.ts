import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronRight } from '@ng-icons/lucide';
import { BrnButton } from '@spartan-ng/brain/button-next';
import { HlmButton, provideHlmButtonConfig } from '@spartan-ng/helm/button-next';
import { classes } from '@spartan-ng/helm/utils';
import { HlmCarousel } from './hlm-carousel';

@Component({
	selector: 'button[hlmCarouselNext],button[hlm-carousel-next]',
	exportAs: 'hlmCarouselNext',
	imports: [NgIcon],
	providers: [provideIcons({ lucideChevronRight }), provideHlmButtonConfig({ variant: 'outline', size: 'icon-sm' })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: HlmButton, inputs: ['variant', 'size'] }],
	host: {
		'data-slot': 'carousel-next',
		'(click)': '_carousel.scrollNext()',
	},
	template: `
		<ng-icon name="lucideChevronRight" class="spartan-rtl-flip" />
		<span class="sr-only">Next slide</span>
	`,
})
export class HlmCarouselNext {
	protected readonly _carousel = inject(HlmCarousel);

	constructor() {
		inject(BrnButton).registerDisabledSource(() => !this._carousel.canScrollNext());
		classes(() => [
			'spartan-carousel-next absolute touch-manipulation',
			this._carousel.orientation() === 'horizontal'
				? 'inset-y-0 -right-12 my-auto'
				: '-bottom-12 left-1/2 -translate-x-1/2 rotate-90',
		]);
	}
}
