import { Component } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmToaster } from '@spartan-ng/helm/sonner';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmToaster>({
	title: 'Sonner',
	component: HlmToaster,
	imports: [HlmToaster, HlmButton],
});

@Component({
	selector: 'sonner-story',
	imports: [HlmToaster, HlmButton],
	template: `
		<hlm-toaster />
		<button hlmBtn (click)="showToast()">Show Toast</button>
	`,
})
class SonnerStory {
	showToast() {
		toast('Event has been created', {
			description: 'Sunday, December 03, 2023 at 9:00 AM',
			action: {
				label: 'Undo',
				onClick: () => console.log('Undo'),
			},
		});
	}
}

export const Default: Story<HlmToaster> = {
	imports: [SonnerStory],
	render: () => ({
		template: '<sonner-story />',
	}),
};
