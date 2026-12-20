import { HlmTooltip } from './lib/hlm-tooltip';
import { HlmTooltipArrow, HlmTooltipContent, HlmTooltipPortal, HlmTooltipTrigger } from './lib/hlm-tooltip-parts';
import { HlmTooltipProvider } from './lib/hlm-tooltip-provider';

export * from './lib/hlm-tooltip';
export * from './lib/hlm-tooltip-parts';
export * from './lib/hlm-tooltip-provider';
export * from './lib/hlm-tooltip.token';

export const HlmTooltipImports = [
	HlmTooltipProvider,
	HlmTooltip,
	HlmTooltipTrigger,
	HlmTooltipPortal,
	HlmTooltipContent,
	HlmTooltipArrow,
] as const;
