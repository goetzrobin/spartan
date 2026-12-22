import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSliderImports } from '../index';

@Component({
	selector: 'brn-test-repeated-slider',
	imports: [BrnSliderImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSliderRoot [value]="value()" (valueChange)="changed($event)" (valueCommitted)="committed.push($event)">
			<div brnSliderControl><div brnSliderThumb></div></div>
		</div>
	`,
})
class RepeatedSlider {
	public readonly value = signal<unknown>(5);
	public readonly changes: unknown[] = [];
	public readonly committed: unknown[] = [];

	protected changed(value: unknown): void {
		this.changes.push(value);
		this.value.set(value);
	}
}

describe('BrnSlider with a change repeated before a render', () => {
	it('commits a change once, as it emits it once', async () => {
		const fixture = TestBed.createComponent(RepeatedSlider);
		await fixture.whenStable();
		const input = (fixture.nativeElement as HTMLElement).querySelector('input');
		const press = () => input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
		press();
		press();
		const { changes, committed } = fixture.componentInstance;
		expect(changes).toEqual([6]);
		expect(committed).toEqual([6]);
		await fixture.whenStable();
		press();
		expect(changes).toEqual([6, 7]);
		expect(committed).toEqual([6, 7]);
	});
});
