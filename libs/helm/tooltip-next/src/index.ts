import { HlmTooltip } from './lib/hlm-tooltip';
import { HlmTooltipArrow, HlmTooltipContent, HlmTooltipPortal, HlmTooltipTrigger } from './lib/hlm-tooltip-parts';

export * from './lib/hlm-tooltip';
export * from './lib/hlm-tooltip-parts';

export const HlmTooltipImports = [
	HlmTooltip,
	HlmTooltipTrigger,
	HlmTooltipPortal,
	HlmTooltipContent,
	HlmTooltipArrow,
] as const;
