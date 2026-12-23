import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';

@Component({
	selector: 'spartan-tabs-basic',
	imports: [HlmTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-tabs tab="home">
			<hlm-tabs-list aria-label="Pages">
				<button hlmTabsTrigger="home">Home</button>
				<button hlmTabsTrigger="settings">Settings</button>
			</hlm-tabs-list>
			<div hlmTabsContent="home">Your latest activity.</div>
			<div hlmTabsContent="settings">Your account and preferences.</div>
		</hlm-tabs>
	`,
})
export class TabsBasicPreview {}
