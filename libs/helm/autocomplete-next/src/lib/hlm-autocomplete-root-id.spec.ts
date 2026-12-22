import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmAutocompleteImports } from '../index';

@Component({
	imports: [HlmAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmAutocomplete [id]="id()"><input hlmAutocompleteInput /></div>
		<div hlmAutocomplete id="plain"><input hlmAutocompleteInput /></div>
	`,
})
class TestIds {
	public readonly id = signal('first');
}

describe('HlmAutocomplete id', () => {
	it('gives the id to the input alone, also after it changes', async () => {
		const fixture = TestBed.createComponent(TestIds);
		await fixture.whenStable();
		const host = fixture.nativeElement as HTMLElement;
		const inputs = Array.from(host.querySelectorAll('[role="combobox"]'));
		expect(Array.from(host.querySelectorAll('[id="plain"]'))).toEqual([inputs[1]]);
		expect(Array.from(host.querySelectorAll('[id="first"]'))).toEqual([inputs[0]]);
		fixture.componentInstance.id.set('second');
		await fixture.whenStable();
		expect(Array.from(host.querySelectorAll('[id="first"]'))).toEqual([]);
		expect(Array.from(host.querySelectorAll('[id="second"]'))).toEqual([inputs[0]]);
	});
});
