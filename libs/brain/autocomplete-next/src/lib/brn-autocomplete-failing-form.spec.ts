import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { input, option, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="submitted($event)">
			<div brnAutocomplete submitOnItemClick [formControl]="control" (valueChange)="changed($event)">
				<input brnAutocompleteInput data-testid="input" />
				<div brnAutocompletePopup *brnAutocompletePortal>
					<div brnAutocompleteList>
						<div brnAutocompleteItem value="alpha">alpha</div>
					</div>
				</div>
			</div>
		</form>
	`,
})
class FailingHost {
	public readonly control = new FormControl('', { nonNullable: true });
	public readonly heard: string[] = [];

	protected changed(value: string): void {
		this.heard.push(value);
	}

	protected submitted(event: SubmitEvent): void {
		event.preventDefault();
		this.heard.push('submit');
	}
}

describe('BrnAutocomplete submitOnItemClick when the form throws', () => {
	let fixture: ComponentFixture<FailingHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('does not submit the pick, and shows the value the form has', async () => {
		const errors: unknown[] = [];
		const failed = (event: ErrorEvent): void => {
			event.preventDefault();
			event.stopImmediatePropagation();
			errors.push(event.error);
		};
		fixture = TestBed.createComponent(FailingHost);
		const { control, heard } = fixture.componentInstance;
		control.setValidators(({ value }) => {
			if (value === 'alpha') throw new Error('validator failed');
			return null;
		});
		await settle(fixture);
		await userEvent.type(input(), 'al');
		await until(fixture, () => {
			expect(option('alpha')).toBeVisible();
		});
		window.addEventListener('error', failed, { capture: true });
		try {
			await userEvent.click(option('alpha'));
			await settle(fixture);
		} finally {
			window.removeEventListener('error', failed, { capture: true });
		}

		expect(errors).toEqual([new Error('validator failed')]);
		expect(heard).toEqual(['a', 'al']);
		expect(control.value).toBe('alpha');
		expect(input().value).toBe('alpha');
	});
});
