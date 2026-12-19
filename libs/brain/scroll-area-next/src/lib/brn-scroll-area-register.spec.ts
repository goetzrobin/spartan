import { afterNextRender, ChangeDetectionStrategy, Component, inject, InjectionToken } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnScrollAreaImports } from '../index';

const READ = new InjectionToken<() => void>('READ');

@Component({
	selector: 'brn-test-layout-reader',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '',
})
class LayoutReader {
	private readonly _read = inject(READ);
	protected readonly _rendered = afterNextRender({ earlyRead: () => this._read() });
}

@Component({
	imports: [BrnScrollAreaImports, LayoutReader],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-test-layout-reader />
		<div brnScrollArea><div brnScrollAreaViewport></div></div>
	`,
})
class RegisterHost {}

describe('BrnScrollArea CSS property registration', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('registers its CSS properties before layout effects in the same commit run [sa-113]', () => {
		const native = globalThis.CSS;
		const registerProperty = vi.fn();
		vi.stubGlobal('CSS', {
			registerProperty,
			escape: (value: string) => native.escape(value),
			supports: (condition: string) => condition !== '(-webkit-backdrop-filter:none)' && native.supports(condition),
		});
		const reads: number[] = [];
		TestBed.configureTestingModule({
			providers: [{ provide: READ, useValue: () => reads.push(registerProperty.mock.calls.length) }],
		});
		TestBed.createComponent(RegisterHost).detectChanges();
		TestBed.tick();
		expect(reads[0]).toBe(4);
	});
});
