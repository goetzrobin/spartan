import { BrnProgress, BrnProgressImports } from '@spartan-ng/brain/progress';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmProgressImports } from '@spartan-ng/helm/progress';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories<BrnProgress>({
	title: 'Progress',
	component: BrnProgress,
	args: {
		value: 30,
	},
	imports: [BrnProgressImports, HlmProgressImports, HlmLabel],
});

export const LoadingNotStarted: Story<BrnProgress> = {
	args: {
		value: 0,
	},
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <h2 hlmLabel id='loading'>Loading (not started)</h2>
    <hlm-progress class='mt-2 mb-8' aria-labelledby='loading' ${argsToTemplate(args)}>
      <hlm-progress-indicator />
    </hlm-progress>
    `,
	}),
};

export const LoadingStarted: Story<BrnProgress> = {
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <h2 hlmLabel id='loading'>Loading (started)</h2>
    <hlm-progress class='mt-2 mb-8' aria-labelledby='loading' ${argsToTemplate(args)}>
      <hlm-progress-indicator />
    </hlm-progress>
    `,
	}),
};

export const Indeterminate: Story<BrnProgress> = {
	args: {
		value: null,
	},
	render: ({ ...args }) => ({
		props: args,
		template: `
    <h2 hlmLabel id='indeterminate'>Indeterminate</h2>
    <hlm-progress class='mt-2 mb-8' aria-labelledby='indeterminate' ${argsToTemplate(args)}>
      <hlm-progress-indicator />
    </hlm-progress>
    `,
	}),
};

export const Complete: Story<BrnProgress> = {
	args: {
		value: 100,
	},
	render: ({ ...args }) => ({
		props: args,
		template: `
    <h2 hlmLabel id='complete'>Complete</h2>
    <hlm-progress class='mt-2 mb-8' aria-labelledby='complete' ${argsToTemplate(args)}>
      <hlm-progress-indicator />
    </hlm-progress>
    `,
	}),
};
