import { type AfterViewInit, ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { input, option, settle, until } from './brn-autocomplete-testing.test';

function swallow(event: FocusEvent): void {
	event.stopPropagation();
}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete inline autoHighlight>
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompleteList>
				@for (item of items(); track item) {
					<div brnAutocompleteItem [value]="item">{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class EarlyFocusHost implements AfterViewInit {
	public readonly items = signal<readonly string[]>([]);

	ngAfterViewInit(): void {
		document.addEventListener('focus', swallow, { capture: true });
		input().focus();
		document.removeEventListener('focus', swallow, { capture: true });
	}
}

describe('BrnAutocomplete input that has the focus before it listens', () => {
	let fixture: ComponentFixture<EarlyFocusHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('highlights results that arrive after typing, as if it had seen the focus', async () => {
		fixture = TestBed.createComponent(EarlyFocusHost);
		await settle(fixture);
		expect(document.activeElement).toBe(input());
		await userEvent.keyboard('32');
		fixture.componentInstance.items.set(['32']);
		await until(fixture, () => {
			expect(option('32')).toHaveAttribute('data-highlighted');
		});
	});
});
