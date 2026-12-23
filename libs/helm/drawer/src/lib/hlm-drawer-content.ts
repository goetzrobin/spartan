import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { BrnDrawer, BrnDrawerHandle } from '@spartan-ng/brain/drawer';
import { classes } from '@spartan-ng/helm/utils';

@Component({
	selector: 'hlm-drawer-content',
	exportAs: 'hlmDrawerContent',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnDrawerHandle, inputs: ['closeThreshold'] }],
	host: {
		'data-slot': 'drawer-content',
		'[attr.data-vaul-drawer-direction]': '_drawer.direction()',
		'[attr.data-state]': 'state()',
	},
	template: `
		<div class="spartan-drawer-handle"></div>
		<ng-content />
	`,
})
export class HlmDrawerContent {
	private readonly _dialogRef = inject(BrnDialogRef);
	protected readonly _drawer = inject(BrnDrawer);

	public readonly state = this._dialogRef.state;

	constructor() {
		classes(
			'spartan-drawer-content group/drawer-content data-open:animate-in data-closed:animate-out data-[vaul-drawer-direction=bottom]:data-closed:slide-out-to-bottom data-[vaul-drawer-direction=bottom]:data-open:slide-in-from-bottom data-[vaul-drawer-direction=top]:data-closed:slide-out-to-top data-[vaul-drawer-direction=top]:data-open:slide-in-from-top data-[vaul-drawer-direction=left]:data-closed:slide-out-to-left data-[vaul-drawer-direction=left]:data-open:slide-in-from-left data-[vaul-drawer-direction=right]:data-closed:slide-out-to-right data-[vaul-drawer-direction=right]:data-open:slide-in-from-right',
		);
	}
}
