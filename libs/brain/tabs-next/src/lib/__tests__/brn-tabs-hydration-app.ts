import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnTabsImports } from '../../index';

@Component({
	selector: 'brn-tabs-hydration-app',
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="1">
			<div brnTabsList id="list" style="display: flex; position: relative; width: 300px">
				<button brnTabsTrigger [value]="0" id="tab-zero" style="width: 100px; height: 40px; padding: 0; border: 0">
					Zero
				</button>
				<button brnTabsTrigger [value]="1" id="tab-one" style="width: 100px; height: 40px; padding: 0; border: 0">
					One
				</button>
				<span brnTabsIndicator renderBeforeHydration id="indicator"></span>
				<span id="after">after</span>
			</div>
		</div>
	`,
})
export class BrnTabsHydrationApp {}

export const HYDRATION_DOCUMENT =
	'<html><head></head><body><brn-tabs-hydration-app></brn-tabs-hydration-app></body></html>';
