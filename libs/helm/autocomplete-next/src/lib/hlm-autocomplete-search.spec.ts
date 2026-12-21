import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { HlmAutocompleteImports } from '../index';

@Component({
	imports: [HlmAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmAutocomplete (valueChange)="values.push($event)">
			<button hlmAutocompleteTrigger data-testid="trigger">open</button>
			<div hlmAutocompleteContent *hlmAutocompletePortal>
				<input hlmAutocompleteInput data-testid="input" aria-label="Postal code" />
				<div hlmAutocompleteList>
					<div hlmAutocompleteItem value="locked" disabled data-testid="locked">Locked</div>
					<div hlmAutocompleteItem value="1000" data-testid="first">1000</div>
				</div>
			</div>
		</div>
	`,
})
class SearchHost {
	public readonly values: string[] = [];
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

function input(): HTMLInputElement {
	const element = get('input');
	if (!(element instanceof HTMLInputElement)) throw new Error('data-testid="input" is not an input');
	return element;
}

async function stable(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
	}
}

describe('HlmAutocomplete (next) with the input inside the popup', () => {
	let fixture: ComponentFixture<SearchHost>;

	async function opened(): Promise<SearchHost> {
		fixture = TestBed.createComponent(SearchHost);
		await stable(fixture);
		await userEvent.click(get('trigger'));
		await stable(fixture);
		await userEvent.click(input());
		await stable(fixture);
		return fixture.componentInstance;
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('exposes the active option for the search variant [old-ac-4]', async () => {
		await opened();
		await userEvent.keyboard('{ArrowDown}');
		await stable(fixture);

		expect(get('locked').hasAttribute('data-highlighted')).toBe(true);
		expect(input().getAttribute('aria-activedescendant')).toBe(get('locked').id);
	});

	it('does not commit a disabled active option on Enter for the search variant [old-ac-6]', async () => {
		const host = await opened();
		await userEvent.keyboard('{ArrowDown}');
		await stable(fixture);
		expect(get('locked').hasAttribute('data-highlighted')).toBe(true);

		await userEvent.keyboard('{Enter}');
		await stable(fixture);

		expect(input().value).toBe('');
		expect(host.values).toEqual([]);
	});
});
