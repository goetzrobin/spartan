import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnAutocompleteImports } from '../index';
import { get, input, settle } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label for="city">City</label>
		<div brnAutocomplete id="city"><input brnAutocompleteInput data-testid="input" /></div>
	`,
})
class StaticHost {}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [id]="id()">
			<input brnAutocompleteInput [id]="inputId()" data-testid="input" />
			<button brnAutocompleteTrigger data-testid="trigger">Open</button>
		</div>
	`,
})
class BoundHost {
	public readonly id = signal('first');
	public readonly inputId = signal<string | undefined>(undefined);
}

describe('BrnAutocomplete id', () => {
	let fixture: ComponentFixture<unknown>;

	const owners = (id: string): readonly Element[] => Array.from(document.querySelectorAll(`[id="${id}"]`));

	afterEach(() => {
		fixture.destroy();
	});

	it('gives a plain id to the input alone, so that a label reaches it', async () => {
		fixture = TestBed.createComponent(StaticHost);
		await settle(fixture);
		expect(owners('city')).toEqual([input()]);
		expect(document.querySelector('label')?.control).toBe(input());
	});

	it('gives a bound id to the input alone, also after it changes', async () => {
		const created = TestBed.createComponent(BoundHost);
		fixture = created;
		await settle(fixture);
		expect(owners('first')).toEqual([input()]);
		created.componentInstance.id.set('second');
		await settle(fixture);
		expect(owners('first')).toEqual([]);
		expect(owners('second')).toEqual([input()]);
		expect(owners('first-trigger')).toEqual([]);
		expect(owners('second-trigger')).toEqual([get('trigger')]);
	});

	it('follows an id of the input itself, and gives the id of the root to no element then', async () => {
		const created = TestBed.createComponent(BoundHost);
		fixture = created;
		await settle(fixture);
		created.componentInstance.inputId.set('own');
		await settle(fixture);
		expect(owners('own')).toEqual([input()]);
		expect(owners('first')).toEqual([]);
	});
});
