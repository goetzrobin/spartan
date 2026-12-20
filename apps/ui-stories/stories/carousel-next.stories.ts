import { HlmCard, HlmCardContent } from '@spartan-ng/helm/card';
import { HlmCarousel, HlmCarouselImports } from '@spartan-ng/helm/carousel-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmCarousel>({
	title: 'Carousel Next',
	component: HlmCarousel,
	imports: [HlmCarouselImports, HlmCard, HlmCardContent],
});

/** Five square cards, one at a time, with the previous and next buttons beside them. */
export const Default: Story<HlmCarousel> = {
	notes: {
		try: 'Click next and previous, drag the cards sideways with the pointer, then focus a button and press ArrowRight and ArrowLeft.',
		expect:
			'Each click, drag or arrow key moves one card. Previous is disabled on the first card and next on the last.',
	},
	render: () => ({
		template: `
    <div class="flex w-full items-center justify-center p-12">
      <hlm-carousel id="default" class="w-full max-w-xs">
        <hlm-carousel-content>
          @for (slide of [1, 2, 3, 4, 5]; track slide) {
            <hlm-carousel-item>
              <div class="p-1">
                <section hlmCard>
                  <p hlmCardContent class="flex aspect-square items-center justify-center p-6">
                    <span class="text-4xl font-semibold">{{ slide }}</span>
                  </p>
                </section>
              </div>
            </hlm-carousel-item>
          }
        </hlm-carousel-content>
        <button hlmCarouselPrevious></button>
        <button hlmCarouselNext></button>
      </hlm-carousel>
    </div>
    `,
	}),
};

/** The same cards stacked on the y axis, the buttons above and below. */
export const Orientation: Story<HlmCarousel> = {
	notes: {
		try: 'Click the buttons above and below, and drag the cards up and down.',
		expect: 'The cards move vertically, one per click or drag. The buttons are disabled at the two ends.',
	},
	render: () => ({
		template: `
    <div class="flex w-full items-center justify-center p-16">
      <hlm-carousel id="vertical" class="w-full max-w-xs" orientation="vertical">
        <hlm-carousel-content class="-mt-1 h-[200px]">
          @for (slide of [1, 2, 3, 4, 5]; track slide) {
            <hlm-carousel-item class="pt-1 md:basis-1/2">
              <div class="p-1">
                <section hlmCard>
                  <p hlmCardContent class="flex items-center justify-center p-6">
                    <span class="text-3xl font-semibold">{{ slide }}</span>
                  </p>
                </section>
              </div>
            </hlm-carousel-item>
          }
        </hlm-carousel-content>
        <button hlmCarouselPrevious></button>
        <button hlmCarouselNext></button>
      </hlm-carousel>
    </div>
    `,
	}),
};

/** A looping carousel (Embla's loop option) with the slide count under it. */
export const Loop: Story<HlmCarousel> = {
	notes: {
		try: 'Click previous on the first card, then next on the last.',
		expect: 'Both buttons stay enabled; the carousel wraps around. The count below reads the current card.',
	},
	render: () => ({
		template: `
    <div class="flex w-full flex-col items-center justify-center gap-2 p-12">
      <hlm-carousel id="loop" class="w-full max-w-xs" [opts]="{ loop: true }">
        <hlm-carousel-content>
          @for (slide of [1, 2, 3]; track slide) {
            <hlm-carousel-item>
              <div class="p-1">
                <section hlmCard>
                  <p hlmCardContent class="flex aspect-square items-center justify-center p-6">
                    <span class="text-4xl font-semibold">{{ slide }}</span>
                  </p>
                </section>
              </div>
            </hlm-carousel-item>
          }
        </hlm-carousel-content>
        <button hlmCarouselPrevious></button>
        <button hlmCarouselNext></button>
        <hlm-carousel-slide-display class="mt-2 block text-center" />
      </hlm-carousel>
    </div>
    `,
	}),
};

/** Right to left: Embla follows the dir attribute around the carousel. */
export const Rtl: Story<HlmCarousel> = {
	notes: {
		try: 'Click next and drag the cards.',
		expect: 'Card 2 comes in from the left, as text flows right to left.',
	},
	render: () => ({
		template: `
    <div dir="rtl" class="flex w-full items-center justify-center p-12">
      <hlm-carousel id="rtl" class="w-full max-w-xs">
        <hlm-carousel-content>
          @for (slide of [1, 2, 3]; track slide) {
            <hlm-carousel-item>
              <div class="p-1">
                <section hlmCard>
                  <p hlmCardContent class="flex aspect-square items-center justify-center p-6">
                    <span class="text-4xl font-semibold">{{ slide }}</span>
                  </p>
                </section>
              </div>
            </hlm-carousel-item>
          }
        </hlm-carousel-content>
        <button hlmCarouselPrevious></button>
        <button hlmCarouselNext></button>
      </hlm-carousel>
    </div>
    `,
	}),
};
