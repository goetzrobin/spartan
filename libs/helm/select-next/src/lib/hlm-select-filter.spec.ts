import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { HlmSelectImports } from '../index';

@Component({
	imports: [HlmSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmSelectFilterProvider>
			<hlm-select>
				<button hlmSelectTrigger class="w-48" data-testid="trigger">
					<hlm-select-value placeholder="Pick a fruit" />
					<hlm-select-trigger-icon />
				</button>
				<hlm-select-content *hlmSelectPortal data-testid="content">
					<input hlmSelectInput aria-label="Filter fruit" data-testid="input" />
					<button hlmSelectClear aria-label="Clear filter" data-testid="clear">x</button>
					<hlm-select-item value="apple" data-testid="apple">Apple</hlm-select-item>
					<hlm-select-item value="banana" data-testid="banana">Banana</hlm-select-item>
					<hlm-select-empty data-testid="empty">No fruit found</hlm-select-empty>
				</hlm-select-content>
			</hlm-select>
		</div>
	`,
})
class FilterHost {}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
	fixture.detectChanges();
}

describe('HlmSelect with a filter', () => {
	it('puts the input above the list and the empty message below it, and filters the items', async () => {
		const fixture = TestBed.createComponent(FilterHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await expect.poll(() => document.activeElement).toBe(get('input'));

		const list = get('content').querySelector('[role="listbox"]');
		expect(list?.contains(get('input'))).toBe(false);
		expect(list?.contains(get('empty'))).toBe(false);
		expect(get('input').compareDocumentPosition(list as Node) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
		expect(get('input').getAttribute('data-slot')).toBe('select-input');
		expect(get('clear').getAttribute('data-slot')).toBe('select-clear');

		await userEvent.keyboard('ban');
		await settle(fixture);
		expect(get('apple').checkVisibility()).toBe(false);
		expect(get('banana').checkVisibility()).toBe(true);
		expect(get('empty').textContent?.trim()).toBe('');

		await userEvent.keyboard('x');
		await settle(fixture);
		expect(get('empty').textContent?.trim()).toBe('No fruit found');
	});
});
