import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { get, settle } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [autoHighlight]="autoHighlight()" [loopFocus]="loopFocus()">
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList>
					<div brnAutocompleteItem value="a1">a1</div>
					<div brnAutocompleteItem value="a2">a2</div>
				</div>
			</div>
		</div>
	`,
})
class ArrowHost {
	public readonly autoHighlight = signal(false);
	public readonly loopFocus = signal(true);
}

describe('the arrow keys past the ends of the list, AriaCombobox.tsx:1432', () => {
	let fixture: ComponentFixture<ArrowHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function presses(key: string, count: number, setup: (host: ArrowHost) => void): Promise<(string | null)[]> {
		fixture = TestBed.createComponent(ArrowHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		await userEvent.type(get('input'), 'a');
		await settle(fixture);
		const seen: (string | null)[] = [];
		for (let press = 0; press < count; press++) {
			await userEvent.keyboard(key);
			await settle(fixture);
			seen.push(document.querySelector('[role="option"][data-highlighted]')?.textContent.trim() ?? null);
		}
		return seen;
	}

	it('take the highlight away first, and go to the other end with the next press', async () => {
		expect(await presses('{ArrowDown}', 4, () => undefined)).toEqual(['a1', 'a2', null, 'a1']);
		fixture.destroy();
		expect(await presses('{ArrowUp}', 4, () => undefined)).toEqual(['a2', 'a1', null, 'a2']);
	});

	it('go straight to the other end with autoHighlight', async () => {
		const seen = await presses('{ArrowDown}', 3, (host) => {
			host.autoHighlight.set(true);
		});
		expect(seen).toEqual(['a2', 'a1', 'a2']);
	});

	it('stop at the end without loopFocus', async () => {
		const seen = await presses('{ArrowDown}', 3, (host) => {
			host.loopFocus.set(false);
		});
		expect(seen).toEqual(['a1', 'a2', 'a2']);
	});
});
