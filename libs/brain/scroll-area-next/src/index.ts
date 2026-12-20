import { BrnScrollArea } from './lib/brn-scroll-area';
import { BrnScrollAreaContent } from './lib/brn-scroll-area-content';
import { BrnScrollAreaCorner } from './lib/brn-scroll-area-corner';
import { BrnScrollAreaScrollbar } from './lib/brn-scroll-area-scrollbar';
import { BrnScrollAreaThumb } from './lib/brn-scroll-area-thumb';
import { BrnScrollAreaViewport } from './lib/brn-scroll-area-viewport';

export * from './lib/brn-scroll-area';
export * from './lib/brn-scroll-area-content';
export * from './lib/brn-scroll-area-corner';
export { BRN_SCROLL_AREA_CONTENT_CLASS, BRN_SCROLL_AREA_DISABLE_SCROLLBAR_CLASS } from './lib/brn-scroll-area-dom';
export * from './lib/brn-scroll-area-scrollbar';
export * from './lib/brn-scroll-area-thumb';
export * from './lib/brn-scroll-area-token';
export * from './lib/brn-scroll-area-viewport';
export * from './lib/model/brn-scroll-area-derived';
export * from './lib/model/brn-scroll-area-model';
export * from './lib/model/brn-scroll-area-probe';
export * from './lib/model/brn-scroll-area-steps';

export const BrnScrollAreaImports = [
	BrnScrollArea,
	BrnScrollAreaViewport,
	BrnScrollAreaContent,
	BrnScrollAreaScrollbar,
	BrnScrollAreaThumb,
	BrnScrollAreaCorner,
] as const;
