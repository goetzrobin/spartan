import { HlmTabs } from './lib/hlm-tabs';
import { HlmTabsContent } from './lib/hlm-tabs-content';
import { HlmTabsContentLazy } from './lib/hlm-tabs-content-lazy';
import { HlmTabsIndicator } from './lib/hlm-tabs-indicator';
import { HlmTabsList } from './lib/hlm-tabs-list';
import { HlmTabsPaginatedList } from './lib/hlm-tabs-paginated-list';
import { HlmTabsPresence } from './lib/hlm-tabs-presence';
import { HlmTabsTrigger } from './lib/hlm-tabs-trigger';

export * from './lib/hlm-tabs';
export * from './lib/hlm-tabs-content';
export * from './lib/hlm-tabs-content-lazy';
export * from './lib/hlm-tabs-indicator';
export * from './lib/hlm-tabs-list';
export * from './lib/hlm-tabs-paginated-list';
export * from './lib/hlm-tabs-presence';
export * from './lib/hlm-tabs-trigger';

export const HlmTabsImports = [
	HlmTabs,
	HlmTabsList,
	HlmTabsTrigger,
	HlmTabsContent,
	HlmTabsContentLazy,
	HlmTabsPresence,
	HlmTabsIndicator,
	HlmTabsPaginatedList,
] as const;
