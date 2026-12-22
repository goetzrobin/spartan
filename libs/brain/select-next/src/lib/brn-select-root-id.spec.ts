import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { get, settle } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label for="fruit">Fruit</label>
		<div brnSelect id="fruit" data-testid="plain">
			<button brnSelectTrigger data-testid="plain-trigger">Pick</button>
		</div>
		<div brnSelect [id]="bound()" data-testid="bound">
			<button brnSelectTrigger data-testid="bound-trigger">Pick</button>
		</div>
		<div brnSelect id="root" data-testid="named">
			<button brnSelectTrigger id="own" data-testid="named-trigger">Pick</button>
		</div>
	`,
})
class RootIdHost {
	public readonly bound = signal('size');
}

function withId(id: string): (string | null)[] {
	return Array.from(document.querySelectorAll(`[id="${id}"]`), (element) => element.getAttribute('data-testid'));
}

describe('the id of a select root', () => {
	it('goes to the trigger alone, so the page has it once', async () => {
		const fixture = TestBed.createComponent(RootIdHost);
		await settle(fixture);

		expect(withId('fruit')).toEqual(['plain-trigger']);
		expect(document.querySelector('label')?.control).toBe(get('plain-trigger'));
		expect(withId('size')).toEqual(['bound-trigger']);

		fixture.componentInstance.bound.set('weight');
		await settle(fixture);
		expect(withId('size')).toEqual([]);
		expect(withId('weight')).toEqual(['bound-trigger']);
	});

	it('is on no element when the trigger has an id of its own', async () => {
		const fixture = TestBed.createComponent(RootIdHost);
		await settle(fixture);

		expect(withId('own')).toEqual(['named-trigger']);
		expect(withId('root')).toEqual([]);
	});
});
