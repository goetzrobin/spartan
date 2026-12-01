import { HlmBadge } from '@spartan-ng/helm/badge';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories<HlmBadge>({
	title: 'Badge',
	component: HlmBadge,
	imports: [HlmBadge],
	render: ({ ...args }) => ({
		props: args,
		template: `
    <span hlmBadge ${argsToTemplate(args)}>I am a badge</span>
    `,
	}),
});

export const Default: Story<HlmBadge> = {
	args: {
		variant: 'default',
	},
};

export const Destructive: Story<HlmBadge> = {
	args: {
		variant: 'destructive',
	},
};

export const Outline: Story<HlmBadge> = {
	args: {
		variant: 'outline',
	},
};

export const Secondary: Story<HlmBadge> = {
	args: {
		variant: 'secondary',
	},
};
