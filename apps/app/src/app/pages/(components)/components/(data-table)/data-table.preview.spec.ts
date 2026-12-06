import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DataTablePreview } from './data-table.preview';
import { TableHeadSelection } from './selection-column';

describe('DataTablePreview', () => {
	it('reflects only the current page selection in the header checkbox', async () => {
		const fixture = TestBed.createComponent(DataTablePreview);
		fixture.detectChanges();
		await fixture.whenStable();

		const table = fixture.debugElement.query(By.directive(TableHeadSelection)).injector.get(TableHeadSelection).table();
		table.setPageSize(2);
		await fixture.whenStable();

		const host: HTMLElement = fixture.nativeElement;
		const header = host.querySelector<HTMLButtonElement>('thead [role="checkbox"]')!;
		const next = Array.from(host.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'Next')!;
		const previous = Array.from(host.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === 'Previous',
		)!;
		const rowCheckboxes = () => Array.from(host.querySelectorAll<HTMLButtonElement>('tbody [role="checkbox"]'));

		expect(rowCheckboxes()).toHaveLength(2);
		expect(next.disabled).toBe(false);
		expect(header.getAttribute('aria-checked')).toBe('false');

		header.click();
		await fixture.whenStable();
		expect(rowCheckboxes().every((checkbox) => checkbox.getAttribute('aria-checked') === 'true')).toBe(true);
		expect(header.getAttribute('aria-checked')).toBe('true');

		next.click();
		await fixture.whenStable();
		expect(rowCheckboxes().every((checkbox) => checkbox.getAttribute('aria-checked') === 'false')).toBe(true);
		expect(header.getAttribute('aria-checked')).toBe('false');

		previous.click();
		await fixture.whenStable();
		expect(header.getAttribute('aria-checked')).toBe('true');

		rowCheckboxes()[0].click();
		await fixture.whenStable();
		expect(header.getAttribute('aria-checked')).toBe('mixed');
	});
});
