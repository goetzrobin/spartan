import { Directive } from '@angular/core';
import { BrnTabsContentLazy } from '@spartan-ng/brain/tabs-next';

@Directive({
	selector: 'ng-template[hlmTabsContentLazy]',
	exportAs: 'hlmTabsContentLazy',
	hostDirectives: [BrnTabsContentLazy],
})
export class HlmTabsContentLazy {}
