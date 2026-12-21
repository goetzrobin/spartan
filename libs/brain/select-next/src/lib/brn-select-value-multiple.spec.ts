import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSelectImports, type BrnSelectItems } from '../index';
import { get, settle } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple [value]="value()" [items]="items()">
			<button brnSelectTrigger data-testid="trigger">
				<span data-testid="value"><brn-select-value /></span>
			</button>
		</div>
	`,
})
class MultipleValueHost {
	public readonly value = signal<readonly string[]>([]);
	public readonly items = signal<BrnSelectItems | undefined>(undefined);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple [defaultValue]="['a']">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value data-testid="value" /></button>
		</div>
	`,
})
class MultipleDefaultHost {}

async function render(setup: (host: MultipleValueHost) => void): Promise<void> {
	const fixture = TestBed.createComponent(MultipleValueHost);
	setup(fixture.componentInstance);
	await settle(fixture);
}

function text(): string {
	return get('value').textContent?.trim() ?? '';
}

describe('SelectValue.test.tsx › prop: multiple on the rewrite', () => {
	it('displays comma-separated labels for multiple values with items object [sel-405]', async () => {
		await render((host) => {
			host.value.set(['sans', 'serif']);
			host.items.set({ sans: 'Sans-serif', serif: 'Serif', mono: 'Monospace' });
		});

		expect(text()).toBe('Sans-serif, Serif');
	});

	it('displays comma-separated labels for multiple values with items array [sel-406]', async () => {
		await render((host) => {
			host.value.set(['serif', 'mono']);
			host.items.set([
				{ value: 'serif', label: 'Serif' },
				{ value: 'mono', label: 'Monospace' },
			]);
		});

		expect(text()).toBe('Serif, Monospace');
	});

	it('falls back to raw values when no items are provided [sel-408]', async () => {
		await render((host) => host.value.set(['serif', 'mono']));

		expect(text()).toBe('serif, mono');
	});

	it('displays single value when only one value is selected in multiple mode [sel-409]', async () => {
		await render((host) => host.value.set(['sans']));

		expect(text()).toBe('sans');
	});

	it('displays empty when no values are selected in multiple mode [sel-410]', async () => {
		await render((host) => host.value.set([]));

		expect(text()).toBe('');
	});
});

describe('SelectTrigger.test.tsx › placeholder state on the rewrite', () => {
	it('should not have the data-placeholder attribute when multiple mode has a default value [sel-383]', async () => {
		const fixture = TestBed.createComponent(MultipleDefaultHost);
		await settle(fixture);

		expect(get('trigger').hasAttribute('data-placeholder')).toBe(false);
		expect(get('value').hasAttribute('data-placeholder')).toBe(false);
	});
});
