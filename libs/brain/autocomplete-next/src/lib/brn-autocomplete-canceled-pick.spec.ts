import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { input, option, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="submitted($event)">
			<div brnAutocomplete name="q" submitOnItemClick defaultValue="alpha" (valueChangeDetails)="changed($event)">
				<input brnAutocompleteInput data-testid="input" />
				<div brnAutocompletePopup *brnAutocompletePortal>
					<div brnAutocompleteList>
						<div brnAutocompleteItem value="alpha">alpha</div>
						<div brnAutocompleteItem value="alpine">alpine</div>
					</div>
				</div>
			</div>
		</form>
	`,
})
class CancelingHost {
	public readonly submissions: (FormDataEntryValue | null)[] = [];
	public readonly canceled: string[] = [];

	protected changed(details: BrnFormControlChangeDetails<string>): void {
		if (details.value !== 'alpine') return;
		details.cancel();
		this.canceled.push(details.reason);
	}

	protected submitted(event: SubmitEvent): void {
		event.preventDefault();
		if (event.target instanceof HTMLFormElement) this.submissions.push(new FormData(event.target).get('q'));
	}
}

describe('BrnAutocomplete submitOnItemClick, different from Base UI', () => {
	let fixture: ComponentFixture<CancelingHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it.each(['click', 'Enter'])('does not submit when the change of the pick is canceled (%s)', async (by) => {
		fixture = TestBed.createComponent(CancelingHost);
		await settle(fixture);
		await userEvent.click(input());
		await userEvent.type(input(), '{Backspace}{Backspace}{Backspace}');
		await until(fixture, () => {
			expect(option('alpine')).toBeVisible();
		});
		if (by === 'click') await userEvent.click(option('alpine'));
		else await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
		await settle(fixture);

		const { canceled, submissions } = fixture.componentInstance;
		expect(canceled).toEqual(['item-press']);
		expect(input().value).toBe('al');
		expect(submissions).toEqual([]);
	});
});
