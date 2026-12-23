import { Component, input } from '@angular/core';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';

@Component({
	selector: 'spartan-tabs-paginated',
	imports: [HlmTabsImports],
	host: {
		class: 'block w-full max-w-lg min-h-[150px]',
	},
	template: `
		<hlm-tabs [tab]="activeTab()" class="w-full">
			<hlm-paginated-tabs-list>
				@for (tab of lotsOfTabs; track tab.value) {
					<button [hlmTabsTrigger]="tab.value">{{ tab.label }}</button>
				}
			</hlm-paginated-tabs-list>
			@for (tab of lotsOfTabs; track tab.value) {
				<div [hlmTabsContent]="tab.value">{{ tab.label }}</div>
			}
		</hlm-tabs>
	`,
})
export class TabsPaginatedPreview {
	public readonly activeTab = input('tab-0');

	public readonly lotsOfTabs = Array.from({ length: 30 })
		.fill(0)
		.map((_, index) => ({ value: `tab-${index}`, label: `Tab ${index}` }));
}
