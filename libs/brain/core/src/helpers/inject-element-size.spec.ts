import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { injectElementSize } from './inject-element-size';

@Component({
	selector: 'brn-test-sized',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[style.display]': '"block"', '[style.width.px]': 'width()', '[style.height.px]': '20' },
	template: '',
})
class Sized {
	public readonly width = signal(100);
	public readonly reports: { width: number; height: number }[] = [];
	public readonly size = injectElementSize({
		onResize: (size) => {
			this.reports.push(size);
		},
	});
}

function frame(): Promise<void> {
	return new Promise((resolve) => {
		requestAnimationFrame(() => {
			resolve();
		});
	});
}

describe('injectElementSize onResize', () => {
	it('is called with the first read after render and again when the element is resized', async () => {
		const fixture = TestBed.createComponent(Sized);
		fixture.detectChanges();
		await fixture.whenStable();
		await frame();
		const sized = fixture.componentInstance;
		expect(sized.reports[0]).toEqual({ width: 100, height: 20 });
		expect(sized.size()).toEqual({ width: 100, height: 20 });

		sized.width.set(150);
		fixture.detectChanges();
		await frame();
		await frame();
		expect(sized.reports.at(-1)).toEqual({ width: 150, height: 20 });
		expect(sized.size()).toEqual({ width: 150, height: 20 });
		fixture.destroy();
	});
});
