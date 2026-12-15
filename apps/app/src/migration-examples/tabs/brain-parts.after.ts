import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnTabs, BrnTabsList, BrnTabsPanel, BrnTabsPanelLazy, BrnTabsTrigger } from '@spartan-ng/brain/tabs-next';

@Component({
	selector: 'spartan-tabs-parts',
	imports: [BrnTabs, BrnTabsPanel, BrnTabsPanelLazy, BrnTabsList, BrnTabsTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs activationMode="automatic">
			<div brnTabsList>
				<button brnTabsTrigger value="one">One</button>
			</div>
			<div brnTabsPanel value="one">
				<ng-template brnTabsPanelLazy>Details</ng-template>
			</div>
		</div>
	`,
})
export class TabsParts {}
