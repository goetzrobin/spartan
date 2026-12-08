import { Directive, inject } from '@angular/core';
import { BrnAvatarImage } from '@spartan-ng/brain/avatar-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'img[hlmAvatarImage]',
	exportAs: 'hlmAvatarImage',
	hostDirectives: [{ directive: BrnAvatarImage, inputs: ['hostStyles'], outputs: ['loadingStatusChange'] }],
	host: {
		'data-slot': 'avatar-image',
	},
})
export class HlmAvatarImage {
	public readonly canShow = inject(BrnAvatarImage).canShow;

	constructor() {
		classes(() => 'spartan-avatar-image aspect-square size-full object-cover');
	}
}
