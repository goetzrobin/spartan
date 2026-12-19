import {
	ApplicationRef,
	DestroyRef,
	EnvironmentInjector,
	type Injector,
	createEnvironmentInjector,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { brnAfterNextRender } from './after-next-render';

describe(brnAfterNextRender.name, () => {
	function scope(): { readonly injector: Injector; readonly destroyRef: DestroyRef; destroy(): void } {
		const injector = createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));
		return { injector, destroyRef: injector.get(DestroyRef), destroy: () => injector.destroy() };
	}

	it('runs the callback after the next render', () => {
		const calls: string[] = [];
		brnAfterNextRender(scope(), () => calls.push('rendered'));
		expect(calls).toEqual([]);
		TestBed.inject(ApplicationRef).tick();
		expect(calls).toEqual(['rendered']);
	});

	it('runs the callback once', () => {
		const calls: string[] = [];
		brnAfterNextRender(scope(), () => calls.push('rendered'));
		TestBed.inject(ApplicationRef).tick();
		TestBed.inject(ApplicationRef).tick();
		expect(calls).toEqual(['rendered']);
	});

	it('does not schedule the callback when the scope is already destroyed', () => {
		const calls: string[] = [];
		const destroyed = scope();
		destroyed.destroy();
		brnAfterNextRender(destroyed, () => calls.push('rendered'));
		TestBed.inject(ApplicationRef).tick();
		expect(calls).toEqual([]);
	});
});
