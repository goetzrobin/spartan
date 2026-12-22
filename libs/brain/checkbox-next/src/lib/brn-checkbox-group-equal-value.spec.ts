import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnCheckboxImports } from '../index';

@Component({
	imports: [BrnCheckboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCheckboxGroup [defaultValue]="['a']" [allValues]="['a', 'b']" (valueChange)="changes.push($event)">
			<brn-checkbox parent data-testid="parent" />
			<brn-checkbox value="a" [disabled]="disabled()" />
			<brn-checkbox value="b" [disabled]="disabled()" />
		</div>
	`,
})
class Host {
	public readonly disabled = signal(true);
	public readonly changes: unknown[] = [];
}

function pressParent(): void {
	const parent = screen.getByTestId('parent').querySelector('button[role="checkbox"]');
	if (parent === null) throw new Error('no parent checkbox');
	fireEvent.click(parent);
}

describe('BrnCheckboxGroup, a parent press that leaves the value as it is', () => {
	it('differs from upstream: announces nothing when every child is disabled (Base UI announces the unchanged value, checkbox-group/useCheckboxGroupParent.ts getParentProps and CheckboxGroup.tsx:71)', async () => {
		const { fixture } = await render(Host);

		pressParent();
		await fixture.whenStable();
		expect(fixture.componentInstance.changes).toEqual([]);

		fixture.componentInstance.disabled.set(false);
		await fixture.whenStable();
		pressParent();
		await fixture.whenStable();
		expect(fixture.componentInstance.changes).toEqual([['a', 'b']]);
	});
});
