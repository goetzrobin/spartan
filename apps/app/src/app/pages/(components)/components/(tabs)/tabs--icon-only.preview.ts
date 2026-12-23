import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideHome, lucideSearch, lucideSettings } from '@ng-icons/lucide';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';

@Component({
	selector: 'spartan-tabs-icons-only',
	imports: [HlmTabsImports, NgIcon],
	providers: [provideIcons({ lucideHome, lucideSearch, lucideSettings })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-tabs tab="icon-home">
			<hlm-tabs-list aria-label="Pages">
				<button hlmTabsTrigger="icon-home" aria-label="Home">
					<ng-icon name="lucideHome" />
				</button>
				<button hlmTabsTrigger="icon-search" aria-label="Search">
					<ng-icon name="lucideSearch" />
				</button>
				<button hlmTabsTrigger="icon-settings" aria-label="Settings">
					<ng-icon name="lucideSettings" />
				</button>
			</hlm-tabs-list>
			<div hlmTabsContent="icon-home">Your latest activity.</div>
			<div hlmTabsContent="icon-search">Search your projects.</div>
			<div hlmTabsContent="icon-settings">Your account and preferences.</div>
		</hlm-tabs>
	`,
})
export class TabsIconsOnlyPreview {}
