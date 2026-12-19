import { type BrnScrollArea } from '@spartan-ng/brain/scroll-area-next';
import { HlmScrollArea, HlmScrollAreaImports } from '@spartan-ng/helm/scroll-area-next';
import { HlmSeparator } from '@spartan-ng/helm/separator-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnScrollArea>({
	title: 'Scroll Area Next',
	component: HlmScrollArea,
	imports: [HlmScrollAreaImports, HlmSeparator],
});

/** A vertical list of tags taller than its box. */
export const Default: Story<BrnScrollArea> = {
	notes: {
		try: 'Scroll the list with the wheel, drag the thumb, click the track above and below the thumb, then tab into the list and scroll it with the arrow keys.',
		expect:
			'The thumb follows the scroll position and is as tall as the visible part of the list. Clicking the track jumps there. The list takes focus with a ring and scrolls with the keyboard.',
	},
	render: () => ({
		template: `
    <div hlmScrollArea id="tags" class="h-72 w-48 rounded-md border">
      <div class="p-4">
        <h4 class="mb-4 text-sm leading-none font-medium">Tags</h4>
        @for (tag of [50, 49, 48, 47, 46, 45, 44, 43, 42, 41, 40, 39, 38, 37, 36, 35, 34, 33, 32, 31]; track tag) {
          <div class="text-sm">v1.2.0-beta.{{ tag }}</div>
          <hlm-separator class="my-2" />
        }
      </div>
    </div>
    `,
	}),
};

/** A row of cards wider than its box, with a horizontal scrollbar projected next to the vertical one. */
export const Horizontal: Story<BrnScrollArea> = {
	notes: {
		try: 'Scroll the row sideways with a trackpad or shift and the wheel, and drag the horizontal thumb.',
		expect:
			'Only the horizontal scrollbar shows, because the row does not overflow vertically. The thumb moves with the row and dragging it scrolls the row.',
	},
	render: () => ({
		template: `
    <div hlmScrollArea id="cards" class="w-96 rounded-md border whitespace-nowrap">
      <div class="flex w-max space-x-4 p-4">
        @for (card of ['Ornella Binni', 'Tom Byrom', 'Vladimir Malyavko', 'Mira Kova', 'Jonas Elm']; track card) {
          <div class="bg-muted flex h-40 w-44 shrink-0 items-end rounded-md p-3 text-xs">Photo by {{ card }}</div>
        }
      </div>
      <hlm-scroll-bar orientation="horizontal" />
    </div>
    `,
	}),
};
