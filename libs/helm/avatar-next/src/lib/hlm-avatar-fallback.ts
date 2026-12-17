import { Directive } from '@angular/core';
import { BrnAvatarFallback } from '@spartan-ng/brain/avatar-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAvatarFallback]',
	exportAs: 'hlmAvatarFallback',
	hostDirectives: [{ directive: BrnAvatarFallback, inputs: ['delay'] }],
	host: {
		'data-slot': 'avatar-fallback',
	},
})
export class HlmAvatarFallback {
	constructor() {
		classes(
			() =>
				'spartan-avatar-fallback flex size-full items-center justify-center text-sm group-data-[size=sm]/avatar:text-xs',
		);
	}
}
