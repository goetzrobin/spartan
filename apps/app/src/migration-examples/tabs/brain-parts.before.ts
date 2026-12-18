import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnTabs, BrnTabsContent, BrnTabsContentLazy, BrnTabsList, BrnTabsTrigger } from '@spartan-ng/brain/tabs';

@Component({
	selector: 'spartan-tabs-parts',
	imports: [BrnTabs, BrnTabsContent, BrnTabsContentLazy, BrnTabsList, BrnTabsTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs>
			<div brnTabsList>
				<button brnTabsTrigger="one">One</button>
			</div>
			<div brnTabsContent="one">
				<ng-template brnTabsContentLazy>Details</ng-template>
			</div>
		</div>
	`,
})
export class TabsParts {}
