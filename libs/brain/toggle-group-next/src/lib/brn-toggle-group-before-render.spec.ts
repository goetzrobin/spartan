import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnToggle } from '@spartan-ng/brain/toggle-next';
import { BrnToggleGroup } from './brn-toggle-group';

@Component({
	selector: 'brn-test-toggle-before-render',
	imports: [BrnToggle, BrnToggleGroup],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-toggle-group [value]="value()" (valueChange)="changed($event)">
			<button brnToggle value="a" (pressedChange)="pressed.push($event)">A</button>
			<button brnToggle value="b">B</button>
		</brn-toggle-group>
	`,
})
class ToggleBeforeRender {
	public readonly value = signal<readonly unknown[]>([]);
	public readonly pressed: boolean[] = [];
	public readonly emitted: (readonly unknown[])[] = [];

	protected changed(value: readonly unknown[]): void {
		this.emitted.push(value);
		this.value.set(value);
	}
}

describe('BrnToggleGroup changed more than once before a render', () => {
	it('ends on the toggle that was clicked last', async () => {
		const fixture = TestBed.createComponent(ToggleBeforeRender);
		await fixture.whenStable();
		const [a, b] = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
		if (a === undefined || b === undefined) throw new Error('missing button');
		a.click();
		b.click();
		a.click();
		expect(fixture.componentInstance.emitted).toEqual([['a'], ['b'], ['a']]);
		await fixture.whenStable();
		expect(a).toHaveAttribute('data-pressed', '');
		expect(b).not.toHaveAttribute('data-pressed');
	});

	it('emits the same change once, on the toggle and on the group', async () => {
		const fixture = TestBed.createComponent(ToggleBeforeRender);
		await fixture.whenStable();
		const [a] = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
		a?.click();
		a?.click();
		expect(fixture.componentInstance.emitted).toEqual([['a']]);
		expect(fixture.componentInstance.pressed).toEqual([true]);
	});
});
