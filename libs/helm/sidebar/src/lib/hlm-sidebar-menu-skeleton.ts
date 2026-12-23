import { type BooleanInput } from '@angular/cdk/coercion';
import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { classes } from '@spartan-ng/helm/utils';

@Component({
	selector: 'hlm-sidebar-menu-skeleton,div[hlmSidebarMenuSkeleton]',
	exportAs: 'hlmSidebarMenuSkeleton',
	imports: [HlmSkeletonImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'data-slot': 'sidebar-menu-skeleton',
		'data-sidebar': 'menu-skeleton',
	},
	template: `
		@if (showIcon()) {
			<hlm-skeleton data-sidebar="menu-skeleton-icon" class="spartan-sidebar-menu-skeleton-icon" />
		} @else {
			<hlm-skeleton
				data-sidebar="menu-skeleton-text"
				class="spartan-sidebar-menu-skeleton-text max-w-(--skeleton-width) flex-1"
				[style.--skeleton-width]="_width"
			/>
		}
	`,
})
export class HlmSidebarMenuSkeleton {
	public readonly showIcon = input<boolean, BooleanInput>(false, { transform: booleanAttribute });
	protected readonly _width = `${Math.floor(Math.random() * 40) + 50}%`;

	constructor() {
		classes('spartan-sidebar-menu-skeleton flex items-center');
	}
}
