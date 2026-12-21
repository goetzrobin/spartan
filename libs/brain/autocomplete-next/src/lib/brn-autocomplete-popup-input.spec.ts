import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { find, get, input, option, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [autoHighlight]="autoHighlight()" (valueChange)="values.push($event)">
			<button brnAutocompleteTrigger data-testid="trigger"><brn-autocomplete-value /></button>
			<div brnAutocompletePopup *brnAutocompletePortal aria-label="Commands">
				<input brnAutocompleteInput data-testid="input" />
				<div brnAutocompleteList>
					@for (item of items; track item) {
						<div brnAutocompleteItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class PopupInputHost {
	public readonly autoHighlight = signal(false);
	public readonly items = ['alpha', 'alpine', 'beta'];
	public readonly values: string[] = [];
}

describe('BrnAutocomplete with the input inside the popup', () => {
	let fixture: ComponentFixture<PopupInputHost>;

	function dialog(): HTMLElement | null {
		return document.querySelector<HTMLElement>('[role="dialog"]');
	}

	async function create(autoHighlight: boolean): Promise<PopupInputHost> {
		fixture = TestBed.createComponent(PopupInputHost);
		fixture.componentInstance.autoHighlight.set(autoHighlight);
		fixture.detectChanges();
		await fixture.whenStable();
		return fixture.componentInstance;
	}

	async function openedFromTrigger(): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(document.activeElement).toBe(find('input'));
		});
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('commits a keyboard selection, restores trigger focus, and preserves it on reopen [ac-19]', async () => {
		await create(true);
		await openedFromTrigger();
		await userEvent.type(input(), 'al');
		await until(fixture, () => {
			expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);
		});

		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(dialog()).toBeNull();
		});
		expect(document.activeElement).toBe(get('trigger'));
		expect(get('trigger').textContent.trim()).toBe('alpha');

		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
		});
		expect(input().value).toBe('alpha');
		expect(option('alpha')).not.toBeNull();

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(dialog()).toBeNull();
		});
	});

	it('preserves the typed value when the popup is dismissed with Escape [ac-20]', async () => {
		const host = await create(false);
		await openedFromTrigger();
		await userEvent.type(input(), 'al');
		await userEvent.keyboard('{Escape}');

		await until(fixture, () => {
			expect(dialog()).toBeNull();
		});
		expect(document.activeElement).toBe(get('trigger'));
		expect(get('trigger').textContent.trim()).toBe('al');
		expect(host.values.at(-1)).toBe('al');

		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
		});
		expect(input().value).toBe('al');
		expect(option('alpha')).not.toBeNull();
		expect(option('alpine')).not.toBeNull();
		await until(fixture, () => {
			expect(() => option('beta')).toThrow();
		});

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(dialog()).toBeNull();
		});
	});
});
