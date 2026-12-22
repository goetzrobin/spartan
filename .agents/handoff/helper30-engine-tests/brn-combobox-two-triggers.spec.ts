import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [open]="open()" (openChange)="changed($event)">
			<button brnComboboxTrigger id="first" data-testid="first">First</button>
			<button brnComboboxTrigger id="second" data-testid="second">Second</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList><div brnComboboxItem value="One">One</div></div>
			</div>
		</div>
	`,
})
class TwoTriggersHost {
	public readonly open = signal(false);
	public readonly changes: boolean[] = [];

	public changed(open: boolean): void {
		this.changes.push(open);
		this.open.set(open);
	}
}

describe('a controlled combobox with two triggers', () => {
	let fixture: ComponentFixture<TwoTriggersHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it.each(['the arrow key', 'a click'] as const)(
		'answers a press on the second trigger after %s opened it at the first',
		async (by) => {
			fixture = TestBed.createComponent(TwoTriggersHost);
			await settle(fixture);
			if (by === 'a click') await userEvent.click(get('first'));
			else {
				get('first').focus();
				await userEvent.keyboard('{ArrowDown}');
			}
			await until(fixture, () => expect(fixture.componentInstance.open()).toBe(true));
			await settle(fixture);
			get('second').click();
			await settle(fixture);

			const moved =
				get('second').getAttribute('aria-expanded') === 'true' && get('first').getAttribute('aria-expanded') !== 'true';
			expect(moved || !fixture.componentInstance.open()).toBe(true);
		},
	);
});
