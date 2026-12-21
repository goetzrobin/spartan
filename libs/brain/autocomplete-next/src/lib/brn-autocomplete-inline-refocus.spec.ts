import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { get, input, option, settle } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete inline [autoHighlight]="autoHighlight()">
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompleteList>
				@for (item of items(); track item) {
					<div brnAutocompleteItem [value]="item">{{ item }}</div>
				}
			</div>
		</div>
		<button data-testid="done">Done</button>
	`,
})
class RefocusHost {
	public readonly autoHighlight = signal<boolean | 'always'>(false);
	public readonly items = signal<readonly string[]>(['apple', 'banana']);
}

describe('BrnAutocomplete inline input losing and regaining focus', () => {
	let fixture: ComponentFixture<RefocusHost>;

	async function create(setup: (host: RefocusHost) => void = () => undefined): Promise<void> {
		fixture = TestBed.createComponent(RefocusHost);
		setup(fixture.componentInstance);
		await settle(fixture);
	}

	function highlighted(name: string): boolean {
		return option(name).hasAttribute('data-highlighted');
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('restores highlight when the input regains focus', async () => {
		await create();
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(input().getAttribute('aria-activedescendant')).toBe(option('apple').id);
		expect(highlighted('apple')).toBe(true);

		get('done').focus();
		await settle(fixture);
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
		expect(highlighted('apple')).toBe(false);

		input().focus();
		await settle(fixture);
		expect(input().getAttribute('aria-activedescendant')).toBe(option('apple').id);
		expect(highlighted('apple')).toBe(true);
	});

	it('highlights late results when the input regained focus before they arrived', async () => {
		await create((host) => {
			host.autoHighlight.set(true);
			host.items.set([]);
		});
		await userEvent.type(input(), '32');
		get('done').focus();
		await settle(fixture);
		input().focus();
		await settle(fixture);
		fixture.componentInstance.items.set(['32']);
		await settle(fixture);

		expect(highlighted('32')).toBe(true);
	});

	it('clears the text on Escape and lets the key bubble, as Base UI does without a popup', async () => {
		await create();
		const keys: string[] = [];
		const listen = (event: KeyboardEvent): void => {
			keys.push(event.key);
		};
		document.addEventListener('keydown', listen);
		await userEvent.type(input(), 'app');
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		document.removeEventListener('keydown', listen);

		expect(input().value).toBe('');
		expect(keys.at(-1)).toBe('Escape');
	});
});
