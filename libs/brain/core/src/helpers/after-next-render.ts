import { afterNextRender, type DestroyRef, type Injector } from '@angular/core';

export interface BrnRenderScope {
	readonly injector: Injector;
	readonly destroyRef: DestroyRef;
}

export function brnAfterNextRender(scope: BrnRenderScope, then: () => void): void {
	if (scope.destroyRef.destroyed) return;
	afterNextRender({ mixedReadWrite: then }, { injector: scope.injector });
}
