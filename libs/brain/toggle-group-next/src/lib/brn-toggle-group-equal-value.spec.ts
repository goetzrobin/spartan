import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnToggleGroupImports } from '../index';

@Component({
	imports: [BrnToggleGroupImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToggleGroup [value]="['a']" (valueChange)="changes.push($event)">
			<button brnToggle value="a">A</button>
		</div>
	`,
})
class Host {
	public readonly changes: unknown[] = [];
}

describe('BrnToggleGroup, a press on a toggle', () => {
	it('always changes the value, also when the parent ignores it, as Base UI (toggle/Toggle.tsx:84)', () => {
		const fixture = TestBed.createComponent(Host);
		fixture.detectChanges();
		const toggle = (fixture.nativeElement as HTMLElement).querySelector('button');

		toggle?.click();
		fixture.detectChanges();
		toggle?.click();
		fixture.detectChanges();

		expect(fixture.componentInstance.changes).toEqual([[], []]);
		fixture.destroy();
	});
});
