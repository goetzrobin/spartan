import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideItalic } from '@ng-icons/lucide';

import { HlmToggle } from '@spartan-ng/helm/toggle';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmToggle>({
	title: 'Toggle',
	component: HlmToggle,
	imports: [HlmToggle, NgIcon],
	providers: [provideIcons({ lucideItalic })],
});

export const Default: Story<HlmToggle> = {
	render: () => ({
		template: `
    <div class='space-x-3'>
    <button aria-label='Italic Toggle' size='sm' hlmToggle><ng-icon name='lucideItalic'/></button>
    <button aria-label='Italic Toggle' hlmToggle><ng-icon name='lucideItalic'/></button>
    <button aria-label='Italic Toggle' size='lg' hlmToggle><ng-icon name='lucideItalic'/></button>
    <button aria-label='Italic Toggle' variant='outline' hlmToggle><ng-icon name='lucideItalic'/></button>
    <button aria-label='Italic Toggle' disabled hlmToggle><ng-icon name='lucideItalic'/></button>
    </div>
    `,
	}),
};

export const WithText: Story<HlmToggle> = {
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
