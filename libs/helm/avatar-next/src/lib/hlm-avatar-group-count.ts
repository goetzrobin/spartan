import { Directive } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAvatarGroupCount],hlm-avatar-group-count',
	exportAs: 'hlmAvatarGroupCount',
	host: {
		'data-slot': 'avatar-group-count',
	},
})
export class HlmAvatarGroupCount {
	constructor() {
		classes(
			() =>
				'bg-muted ring-background relative flex size-8 shrink-0 items-center justify-center rounded-full text-sm text-[color-mix(in_oklab,var(--color-muted-foreground)_80%,var(--color-foreground))] ring-2 group-has-data-[size=lg]/avatar-group:size-10 group-has-data-[size=sm]/avatar-group:size-6 [&>ng-icon]:text-base group-has-data-[size=lg]/avatar-group:[&>ng-icon]:text-xl group-has-data-[size=sm]/avatar-group:[&>ng-icon]:text-xs',
		);
	}
}
