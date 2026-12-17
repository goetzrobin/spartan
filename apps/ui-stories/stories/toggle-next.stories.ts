import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideItalic } from '@ng-icons/lucide';

import { HlmToggle } from '@spartan-ng/helm/toggle-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmToggle>({
	title: 'Toggle Next',
	component: HlmToggle,
	imports: [HlmToggle, NgIcon],
	providers: [provideIcons({ lucideItalic })],
});

/** Every size and variant, and a disabled toggle. */
export const Default: Story<HlmToggle> = {
	notes: {
		try: 'Click each toggle, then Tab to one and press Space or Enter.',
		expect:
			'A toggle switches between pressed and not pressed and shows it. The last one is disabled and never changes.',
	},
	render: () => ({
		template: `
    <div class='space-x-3'>
    <button id='small' aria-label='Italic small' size='sm' hlmToggle><ng-icon name='lucideItalic'/></button>
    <button id='regular' aria-label='Italic' hlmToggle><ng-icon name='lucideItalic'/></button>
    <button id='large' aria-label='Italic large' size='lg' hlmToggle><ng-icon name='lucideItalic'/></button>
    <button id='outline' aria-label='Italic outline' variant='outline' hlmToggle><ng-icon name='lucideItalic'/></button>
    <button id='disabled' aria-label='Italic disabled' disabled hlmToggle><ng-icon name='lucideItalic'/></button>
    </div>
    `,
	}),
};

export const WithText: Story<HlmToggle> = {
	notes: {
		try: 'Click a toggle with a label.',
		expect: 'It switches between pressed and not pressed, as an icon-only toggle does.',
	},
	render: () => ({
		template: `
    <div class='space-x-3'>
    <button size='sm' hlmToggle><ng-icon name='lucideItalic'/> <span class='ml-2'>Italic</span></button>
    <button hlmToggle><ng-icon name='lucideItalic'/> <span class='ml-2'>Italic</span></button>
    <button size='lg' hlmToggle><ng-icon name='lucideItalic'/> <span class='ml-2'>Italic</span></button>
    <button variant='outline' hlmToggle><ng-icon name='lucideItalic'/> <span class='ml-2'>Italic</span></button>
    <button disabled hlmToggle><ng-icon name='lucideItalic'/> <span class='ml-2'>Italic</span></button>
    </div>
`,
	}),
};

/** A toggle that starts pressed, and one whose changes are cancelled. */
export const PressedAndCancelled: Story<HlmToggle> = {
	notes: {
		try: 'Click "Starts on", then click "Locked".',
		expect:
			'"Starts on" is pressed at first and switches off. "Locked" asks for each change and the answer is no, so it never changes.',
	},
	render: () => ({
		template: `
    <div class='space-x-3'>
    <button id='starts-on' defaultPressed hlmToggle>Starts on</button>
    <button id='locked' hlmToggle (pressedChangeDetails)='$event.cancel()'>Locked</button>
    <button id='locked-on' defaultPressed hlmToggle (pressedChangeDetails)='$event.cancel()'>Locked on</button>
    </div>
    `,
	}),
};
