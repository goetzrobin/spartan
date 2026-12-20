import { Directive } from '@angular/core';
import { BrnTooltipProvider } from '@spartan-ng/brain/tooltip-next';
import { provideHlmTooltipProviderDefaults } from './hlm-tooltip.token';

@Directive({
	selector: '[hlmTooltipProvider]',
	exportAs: 'hlmTooltipProvider',
	providers: [provideHlmTooltipProviderDefaults()],
	hostDirectives: [{ directive: BrnTooltipProvider, inputs: ['delay', 'closeDelay', 'timeout'] }],
})
export class HlmTooltipProvider {}
