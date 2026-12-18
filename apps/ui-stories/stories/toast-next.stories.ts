import { HlmButton } from '@spartan-ng/helm/button';
import { HlmToaster, HlmToastImports } from '@spartan-ng/helm/toast-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmToaster>({
	title: 'Toast Next',
	component: HlmToaster,
	imports: [HlmToastImports, HlmButton],
});

/** A toast added from a button: it stacks, expands on hover or focus, and closes on its own after 5 seconds. */
export const Default: Story<HlmToaster> = {
	notes: {
		try: 'Press "Show toast" a few times. Hover the stack, press F6, swipe a toast down or right, or press its close button.',
		expect:
			'Toasts stack at the bottom right with the newest in front. Hovering or focusing expands the stack and pauses the timers. A swipe past 40px or the close button removes a toast; otherwise each closes after 5 seconds.',
	},
	render: () => ({
		template: `
    <hlm-toaster #toaster="hlmToaster" />
    <button hlmBtn data-testid="show" (click)="toaster.add({ title: 'Event has been created', description: 'Sunday, December 03, 2023 at 9:00 AM' })">
      Show toast
    </button>
    `,
	}),
};

/** A toast that stays until it is closed, with an action button. */
export const WithAction: Story<HlmToaster> = {
	notes: {
		try: 'Press "Show toast", then press "Undo" or the close button.',
		expect: 'The toast stays open until it is closed. "Undo" is a button inside the toast.',
	},
	render: () => ({
		template: `
    <hlm-toaster #toaster="hlmToaster" />
    <button hlmBtn data-testid="show" (click)="toaster.add({ title: 'Message archived', timeout: 0, data: { action: { label: 'Undo', onClick: toaster.close } } })">
      Show toast
    </button>
    `,
	}),
};
