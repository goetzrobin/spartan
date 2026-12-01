import type { BrnCalendar } from '@spartan-ng/brain/calendar';
import { HlmCalendar } from '@spartan-ng/helm/calendar';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmCalendar<Date>>({
	title: 'Calendar',
	component: HlmCalendar,
	args: {},
	imports: [HlmCalendar],
	render: ({ ...args }) => ({
		props: args,
		template: `
		<div class="preview flex min-h-[350px] w-full justify-center p-10 items-center">
			<hlm-calendar [(date)]="date" [min]="min" [max]="max" />
		</div>
		`,
	}),
});

export const Default: Story<BrnCalendar<Date>> = {
	args: {
		date: new Date(2024, 5, 1),
		min: new Date(2024, 4, 1),
		max: new Date(2024, 6, 1),
	},
};
