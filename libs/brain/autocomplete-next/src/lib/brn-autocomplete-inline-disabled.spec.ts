import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { input, option, settle } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete inline autoHighlight [disabled]="disabled()">
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompleteList>
				@for (item of items(); track item) {
					<div brnAutocompleteItem [value]="item">{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class DisabledHost {
	public readonly disabled = signal(false);
	public readonly items = signal<readonly string[]>([]);
}

function swallowBlur(event: FocusEvent): void {
	event.stopImmediatePropagation();
}

describe('BrnAutocomplete inline input disabled while focused', () => {
	let fixture: ComponentFixture<DisabledHost>;

	afterEach(() => {
		window.removeEventListener('blur', swallowBlur, { capture: true });
		fixture.destroy();
	});

	it('stops highlighting late results once disabling took the focus, even when the browser sends no blur', async () => {
		fixture = TestBed.createComponent(DisabledHost);
		await settle(fixture);
		await userEvent.type(input(), '32');
		window.addEventListener('blur', swallowBlur, { capture: true });
		fixture.componentInstance.disabled.set(true);
		await settle(fixture);
		fixture.componentInstance.disabled.set(false);
		await settle(fixture);
		expect(document.activeElement).not.toBe(input());

		fixture.componentInstance.items.set(['32']);
		await settle(fixture);

		expect(option('32').hasAttribute('data-highlighted')).toBe(false);
	});
});
