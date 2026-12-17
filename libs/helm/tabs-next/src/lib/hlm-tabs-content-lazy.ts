import { Directive } from '@angular/core';
import { BrnTabsPanelLazy } from '@spartan-ng/brain/tabs-next';

@Directive({
	selector: 'ng-template[hlmTabsContentLazy]',
	exportAs: 'hlmTabsContentLazy',
	hostDirectives: [BrnTabsPanelLazy],
})
export class HlmTabsContentLazy {}
