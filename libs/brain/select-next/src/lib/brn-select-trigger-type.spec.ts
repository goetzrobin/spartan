import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="submitted($event)">
			<div brnSelect>
				<button brnSelectTrigger type="submit" data-testid="trigger">Fruit</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<div brnSelectList><div brnSelectItem value="a">Apple</div></div>
				</div>
			</div>
		</form>
	`,
})
class SubmitHost {
	public readonly submits: Event[] = [];

	protected submitted(event: Event): void {
		event.preventDefault();
		this.submits.push(event);
	}
}

describe('a select trigger with a type of the user', () => {
	it('keeps the type submit, opens on a click and submits the form', async () => {
		const fixture = TestBed.createComponent(SubmitHost);
		await fixture.whenStable();

		expect(get('trigger').getAttribute('type')).toBe('submit');
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(get('popup')).toBeVisible());
		expect(fixture.componentInstance.submits).toHaveLength(1);
		fixture.destroy();
	});
});
