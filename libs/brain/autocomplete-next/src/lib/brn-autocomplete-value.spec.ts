import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnAutocompleteImports } from '../index';
import { get, settle } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [defaultValue]="defaultValue()">
			<button brnAutocompleteTrigger>
				<brn-autocomplete-value #shown="brnAutocompleteValue">
					<div data-testid="value">{{ shown.value() === '' ? empty() : shown.value() }}</div>
				</brn-autocomplete-value>
			</button>
			<brn-autocomplete-value data-testid="default" />
			<brn-autocomplete-value data-testid="static">Custom Display Text</brn-autocomplete-value>
			<brn-autocomplete-value>
				<span data-testid="complex">
					<strong>Bold</strong>
					and
					<em>italic</em>
					text
				</span>
			</brn-autocomplete-value>
		</div>
	`,
})
class ValueHost {
	public readonly defaultValue = signal<string | undefined>(undefined);
	public readonly empty = signal('');
}

describe('BrnAutocompleteValue', () => {
	let fixture: ComponentFixture<ValueHost>;

	async function create(setup: (host: ValueHost) => void = () => undefined): Promise<ValueHost> {
		fixture = TestBed.createComponent(ValueHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	afterEach(() => {
		fixture.destroy();
	});

	describe('prop: children', () => {
		it('renders current input value via function child [ac-104]', async () => {
			await create((host) => {
				host.defaultValue.set('hel');
			});

			expect(get('value').textContent).toBe('hel');
			expect(get('default').textContent).toBe('hel');
		});

		it('renders function child with empty string when no value typed [ac-105]', async () => {
			await create((host) => {
				host.empty.set('empty');
			});

			expect(get('value').textContent).toBe('empty');
			expect(get('default').textContent).toBe('');
		});

		it('overrides the display when children is a static ReactNode [ac-106]', async () => {
			await create((host) => {
				host.defaultValue.set('test-value');
			});

			expect(get('static').textContent).toBe('Custom Display Text');
		});

		it('renders complex ReactNode children [ac-107]', async () => {
			await create((host) => {
				host.defaultValue.set('test');
			});

			const element = get('complex');
			expect(element.querySelector('strong')?.textContent).toBe('Bold');
			expect(element.querySelector('em')?.textContent).toBe('italic');
		});
	});
});
