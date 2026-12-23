import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';

@Component({
	selector: 'spartan-tabs-line',
	imports: [HlmTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-tabs tab="line-home">
			<hlm-tabs-list variant="line" aria-label="Pages">
				<button hlmTabsTrigger="line-home">Home</button>
				<button hlmTabsTrigger="line-settings">Settings</button>
			</hlm-tabs-list>
			<div hlmTabsContent="line-home">Your latest activity.</div>
			<div hlmTabsContent="line-settings">Your account and preferences.</div>
		</hlm-tabs>
	`,
})
export class TabsLinePreview {}
