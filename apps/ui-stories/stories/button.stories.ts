import { HlmButton } from '@spartan-ng/helm/button';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories<HlmButton>({
	title: 'Button',
	component: HlmButton,
	args: {
		variant: 'default',
		size: 'default',
	},
	imports: [HlmButton],
	render: ({ ...args }) => ({
		props: args,
		template: `<button hlmBtn ${argsToTemplate(args)}>Click me</button>`,
	}),
});

export const Default: Story<HlmButton> = {
	args: {
		variant: 'default',
		size: 'default',
	},
};

export const Destructive: Story<HlmButton> = {
	args: {
		variant: 'destructive',
		size: 'default',
	},
};

export const Outline: Story<HlmButton> = {
	args: {
		variant: 'outline',
		size: 'default',
	},
};

export const Secondary: Story<HlmButton> = {
	args: {
		variant: 'secondary',
		size: 'default',
	},
};

export const Ghost: Story<HlmButton> = {
	args: {
		variant: 'ghost',
		size: 'default',
	},
};

export const Link: Story<HlmButton> = {
	args: {
		variant: 'link',
		size: 'default',
	},
};
