import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmSpinner>({
	title: 'Spinner',
	component: HlmSpinner,
	imports: [HlmSpinner],
	render: ({ ...args }) => ({
		props: args,
		template: `
    		<hlm-spinner  class="size-8" />
		`,
	}),
});

export const Default: Story<HlmSpinner> = {};
