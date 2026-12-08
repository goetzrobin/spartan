export { brnIsCoarsePointer, type BrnLayoutStorage } from './lib/brn-resizable-dom';
export * from './lib/brn-resizable-group';
export * from './lib/brn-resizable-handle';
export * from './lib/brn-resizable-panel';
export * from './lib/brn-resizable-token';
export * from './lib/model/brn-resizable-cursor';
export * from './lib/model/brn-resizable-derived';
export * from './lib/model/brn-resizable-hit-regions';
export * from './lib/model/brn-resizable-layout';
export * from './lib/model/brn-resizable-model';
export * from './lib/model/brn-resizable-numbers';
export * from './lib/model/brn-resizable-resolution';
export * from './lib/model/brn-resizable-units';
export * from './lib/model/brn-resizable-views';

import { BrnResizableGroup } from './lib/brn-resizable-group';
import { BrnResizableHandle } from './lib/brn-resizable-handle';
import { BrnResizablePanel } from './lib/brn-resizable-panel';

export const BrnResizableImports = [BrnResizableGroup, BrnResizablePanel, BrnResizableHandle] as const;
