import { type BrnCollapsible } from '@spartan-ng/brain/collapsible-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmCollapsible, HlmCollapsibleImports } from '@spartan-ng/helm/collapsible-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnCollapsible>({
	title: 'Collapsible Next',
	component: HlmCollapsible,
	imports: [HlmButton, HlmCollapsibleImports],
});

/** The shadcn example: the panel stays in the DOM and is hidden while closed. */
export const Default: Story<BrnCollapsible> = {
	notes: {
		try: 'Press the toggle, then Tab to it and press Enter and Space.',
		expect: 'The two extra repositories show and hide. The button says whether it is expanded.',
	},
	render: () => ({
		template: `
    <hlm-collapsible id='default' class='flex w-[350px] flex-col gap-2'>
      <div class='flex items-center justify-between gap-4 px-4'>
        <h4 class='text-sm font-semibold'>&#64;peduarte starred 3 repositories</h4>
        <button id='default-trigger' hlmCollapsibleTrigger hlmBtn variant='ghost' size='sm'>Toggle</button>
      </div>
      <div class='rounded-md border px-4 py-2 font-mono text-sm'>&#64;radix-ui/primitives</div>
      <hlm-collapsible-content id='default-content' class='flex flex-col gap-2'>
        <div class='rounded-md border px-4 py-2 font-mono text-sm'>&#64;radix-ui/colors</div>
        <div class='rounded-md border px-4 py-2 font-mono text-sm'>&#64;stitches/react</div>
      </hlm-collapsible-content>
    </hlm-collapsible>
    `,
	}),
};

/** A height transition between 0 and the measured height, with the Base UI style hooks. */
export const Animated: Story<BrnCollapsible> = {
	notes: {
		try: 'Press the toggle, and press it again while the panel is still moving.',
		expect:
			'The panel slides open and closed. A press in the middle of a move turns it around from where it is, without a jump.',
	},
	render: () => ({
		template: `
    <hlm-collapsible id='animated' class='flex w-[350px] flex-col gap-2'>
      <button id='animated-trigger' hlmCollapsibleTrigger hlmBtn variant='outline'>Recovery keys</button>
      <hlm-collapsible-content
        id='animated-content'
        class='h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-300 ease-out data-[ending-style]:h-0 data-[starting-style]:h-0'
      >
        <div class='flex flex-col gap-2 rounded-md border p-4 font-mono text-sm'>
          <div>alien-bean-pasta</div>
          <div>wild-irish-burrito</div>
          <div>horse-battery-staple</div>
        </div>
      </hlm-collapsible-content>
    </hlm-collapsible>
    `,
	}),
};

/** The panel is removed from the DOM while it is closed. */
export const Unmounted: Story<BrnCollapsible> = {
	notes: {
		try: 'Press the toggle twice and look at the DOM.',
		expect: 'The panel element exists only while the collapsible is open.',
	},
	render: () => ({
		template: `
    <hlm-collapsible id='unmounted' class='flex w-[350px] flex-col gap-2'>
      <button id='unmounted-trigger' hlmCollapsibleTrigger hlmBtn variant='outline'>Details</button>
      <div *hlmCollapsiblePresence hlmCollapsibleContent id='unmounted-content' class='rounded-md border p-4 text-sm'>
        Rendered only while open.
      </div>
    </hlm-collapsible>
    `,
	}),
};

/** The closed panel can be found with the browser's find-in-page, which opens it. */
export const HiddenUntilFound: Story<BrnCollapsible> = {
	notes: {
		try: 'Use find-in-page (Ctrl or Cmd + F) and search for "marmalade", or add #found-match to the address.',
		expect: 'The collapsible opens at once, without its transition, and the match is shown.',
	},
	render: () => ({
		template: `
    <hlm-collapsible id='found' class='flex w-[350px] flex-col gap-2'>
      <button id='found-trigger' hlmCollapsibleTrigger hlmBtn variant='outline'>Ingredients</button>
      <hlm-collapsible-content
        id='found-content'
        hiddenUntilFound
        class='h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-300 ease-out data-[ending-style]:h-0 data-[starting-style]:h-0'
      >
        <div id='found-match' class='rounded-md border p-4 text-sm'>Two spoons of marmalade.</div>
      </hlm-collapsible-content>
    </hlm-collapsible>
    `,
	}),
};

/** A disabled collapsible ignores its trigger. */
export const Disabled: Story<BrnCollapsible> = {
	notes: {
		try: 'Press the toggle.',
		expect: 'Nothing happens. The button is disabled.',
	},
	render: () => ({
		template: `
    <hlm-collapsible id='disabled' disabled class='flex w-[350px] flex-col gap-2'>
      <button id='disabled-trigger' hlmCollapsibleTrigger hlmBtn variant='outline'>Locked</button>
      <hlm-collapsible-content id='disabled-content' class='rounded-md border p-4 text-sm'>Never shown.</hlm-collapsible-content>
    </hlm-collapsible>
    `,
	}),
};
