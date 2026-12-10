import { type BrnSeparator } from '@spartan-ng/brain/separator-next';
import { HlmSeparator } from '@spartan-ng/helm/separator-next';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories<BrnSeparator>({
	title: 'Separator Next',
	component: HlmSeparator,
	args: {
		orientation: 'horizontal',
		decorative: false,
	},
	imports: [HlmSeparator],
});

/** A horizontal separator between two blocks, and decorative vertical ones between links. */
export const Default: Story<BrnSeparator> = {
	notes: {
		try: 'Read the page with a screen reader.',
		expect:
			'The horizontal line is announced as a separator. The two vertical lines between the links are decorative and are not announced.',
	},
	render: ({ ...args }) => ({
		props: args,
		template: `
    <div>
      <div class='space-y-1'>
        <h4 class='text-sm font-medium leading-none'>Radix Primitives</h4>
        <p class='text-sm text-muted-foreground'>
          An open-source UI component library.
        </p>
      </div>
      <hlm-separator id='line' ${argsToTemplate(args)} class='my-4' />
      <div class='flex items-center h-5 text-sm space-x-4'>
        <div>Blog</div>
        <hlm-separator decorative orientation='vertical' />
        <div>Docs</div>
        <hlm-separator decorative orientation='vertical' />
        <div>Source</div>
      </div>
    </div>
       `,
	}),
};

/** Separators that are not decorative, in both orientations. */
export const Semantic: Story<BrnSeparator> = {
	notes: {
		try: 'Inspect the separators.',
		expect: 'Each has the separator role and an aria-orientation that matches its direction.',
	},
	render: () => ({
		template: `
    <div class='flex h-10 items-center gap-4 text-sm'>
      <div>One</div>
      <hlm-separator id='upright' orientation='vertical' />
      <div>Two</div>
      <div hlmSeparator id='flat' class='max-w-10'></div>
      <div>Three</div>
    </div>
       `,
	}),
};
