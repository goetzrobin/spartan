import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnCommandImports, type BrnCommandFilter } from '../index';
import { input as field, one, selected, settle, shown, type } from './brn-command-testing.test';

const endsWith: BrnCommandFilter = (value, search) => value.endsWith(search);

@Component({
	selector: 'brn-props-host',
	imports: [BrnCommandImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="value">{{ value() }}</div>
		<button data-testid="controlledValue" (click)="value.set('anteater')">Change value</button>
		<button data-testid="controlledSearch" (click)="search.set('eat')">Change search value</button>
		<div
			brnCommand
			[filter]="filter()"
			[value]="value()"
			(valueChange)="value.set($event ?? '')"
			[search]="search()"
			(searchChange)="search.set($event)"
		>
			<input brnCommandInput placeholder="Search…" />
			<div brnCommandList>
				<div brnCommandItem>ant</div>
				<div brnCommandItem>anteater</div>
			</div>
		</div>
	`,
})
class PropsHost {
	public readonly filter = input<BrnCommandFilter | false | undefined>(undefined);
	public readonly value = signal('ant');
	public readonly search = signal('');
}

async function render(setup: { filter?: BrnCommandFilter | false; initial?: string } = {}) {
	const fixture = TestBed.createComponent(PropsHost);
	fixture.componentRef.setInput('filter', setup.filter);
	fixture.componentInstance.value.set(setup.initial ?? 'ant');
	await settle(fixture);
	return fixture;
}

describe('command: props', () => {
	it('keeps every item when filtering is off [cmdk-36]', async () => {
		const fixture = await render({ filter: false });
		expect(shown('[brnCommandItem]')).toHaveLength(2);
		await type(fixture, 'z');
		expect(shown('[brnCommandItem]')).toHaveLength(2);
	});

	it('matches with a custom predicate [cmdk-37, cmd-10]', async () => {
		const fixture = await render({ filter: endsWith });
		await type(fixture, 'ant');
		expect(shown('[brnCommandItem]').map((item) => item.getAttribute('data-value'))).toEqual(['ant']);
	});

	it('highlights the item of a controlled value [cmdk-38]', async () => {
		const fixture = await render();
		expect(selected()?.getAttribute('data-value')).toBe('ant');
		await userEvent.click(one('[data-testid="controlledValue"]'));
		await settle(fixture);
		expect(selected()?.getAttribute('data-value')).toBe('anteater');
	});

	it('reports no value while nothing matches and the match again after [cmdk-39]', async () => {
		const fixture = await render();
		expect(one('[data-testid="value"]').textContent).toBe('ant');
		await userEvent.fill(field(), 'd');
		await settle(fixture);
		expect(one('[data-testid="value"]').textContent).toBe('');
		await userEvent.fill(field(), 'ant');
		await settle(fixture);
		expect(one('[data-testid="value"]').textContent).toBe('ant');
	});

	it('filters and highlights by a search set from outside [cmdk-40]', async () => {
		const fixture = await render();
		expect(selected()?.getAttribute('data-value')).toBe('ant');
		await userEvent.click(one('[data-testid="controlledSearch"]'));
		await settle(fixture);
		expect(selected()?.getAttribute('data-value')).toBe('anteater');
	});

	it('highlights the initial value once the items render [cmdk-41]', async () => {
		await render({ initial: 'anteater' });
		expect(selected()?.getAttribute('data-value')).toBe('anteater');
	});
});
