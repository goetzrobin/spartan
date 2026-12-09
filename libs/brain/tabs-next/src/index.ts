import { BrnTabs } from './lib/brn-tabs';
import { BrnTabsContent } from './lib/brn-tabs-content';
import { BrnTabsContentLazy } from './lib/brn-tabs-content-lazy';
import { BrnTabsIndicator } from './lib/brn-tabs-indicator';
import { BrnTabsList } from './lib/brn-tabs-list';
import { BrnTabsPaginatedList } from './lib/brn-tabs-paginated-list';
import {
	BrnTabsPaginatedContent,
	BrnTabsPaginatedTrack,
	BrnTabsPaginatedViewport,
	BrnTabsPaginator,
} from './lib/brn-tabs-paginated-parts';
import { BrnTabsPresence } from './lib/brn-tabs-presence';
import { BrnTabsTrigger } from './lib/brn-tabs-trigger';

export * from './lib/brn-tabs';
export * from './lib/brn-tabs-content';
export * from './lib/brn-tabs-content-lazy';
export * from './lib/brn-tabs-indicator';
export * from './lib/brn-tabs-list';
export * from './lib/brn-tabs-paginated-list';
export * from './lib/brn-tabs-paginated-parts';
export * from './lib/brn-tabs-presence';
export * from './lib/brn-tabs-token';
export * from './lib/brn-tabs-trigger';
export * from './lib/model/brn-tabs-derived';
export * from './lib/model/brn-tabs-events';
export * from './lib/model/brn-tabs-model';
export * from './lib/model/brn-tabs-paging-model';
export * from './lib/model/brn-tabs-paging-steps';
export * from './lib/model/brn-tabs-steps';

export const BrnTabsImports = [
	BrnTabs,
	BrnTabsList,
	BrnTabsTrigger,
	BrnTabsContent,
	BrnTabsContentLazy,
	BrnTabsPresence,
	BrnTabsIndicator,
	BrnTabsPaginatedList,
	BrnTabsPaginatedViewport,
	BrnTabsPaginatedTrack,
	BrnTabsPaginatedContent,
	BrnTabsPaginator,
] as const;
