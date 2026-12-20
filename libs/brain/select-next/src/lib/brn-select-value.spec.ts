import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports, type BrnSelectItemToString, type BrnSelectItems } from '../index';
import { get, settle, until } from './brn-select-testing.test';

interface Option {
	readonly value: unknown;
	readonly label: string;
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@for (next of buttons(); track next) {
			<button [attr.data-testid]="'set-' + next" (click)="value.set(next)">{{ next }}</button>
		}
		<button data-testid="update" (click)="updateItems()">update</button>
		<div
			brnSelect
			[value]="value()"
			[defaultValue]="initial()"
			[items]="items()"
			[required]="required()"
			[itemToStringLabel]="itemToStringLabel()"
			[itemToStringValue]="itemToStringValue()"
			(valueChange)="value.set($event)"
			(openChange)="openChanges.push($event)"
		>
			<button brnSelectTrigger data-testid="trigger" [disabled]="triggerDisabled()">
				<brn-select-value data-testid="value" [placeholder]="placeholder()" />
			</button>
			<div brnSelectPopup *brnSelectPortal>
				@for (option of options(); track option.value) {
					<div brnSelectItem [value]="option.value">{{ option.label }}</div>
				}
			</div>
		</div>
	`,
})
class ValueHost {
	public readonly value = signal<unknown>(undefined);
	public readonly initial = signal<unknown>(null);
	public readonly items = signal<BrnSelectItems | undefined>(undefined);
	public readonly updatedItems = signal<BrnSelectItems | undefined>(undefined);
	public readonly required = signal(false);
	public readonly triggerDisabled = signal(false);
	public readonly placeholder = signal<string | undefined>(undefined);
	public readonly itemToStringLabel = signal<BrnSelectItemToString | undefined>(undefined);
	public readonly itemToStringValue = signal<BrnSelectItemToString | undefined>(undefined);
	public readonly options = signal<readonly Option[]>([]);
	public readonly buttons = signal<readonly string[]>([]);
	public readonly openChanges: boolean[] = [];

	public updateItems(): void {
		this.items.set(this.updatedItems());
	}
}

type Fixture = ComponentFixture<ValueHost>;

const FONT_OPTIONS: readonly Option[] = [
	{ value: 'sans', label: 'Sans-serif' },
	{ value: 'serif', label: 'Serif' },
	{ value: 'mono', label: 'Monospace' },
];

async function render(setup: (host: ValueHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(ValueHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function press(fixture: Fixture, id: string): Promise<void> {
	await userEvent.click(get(id));
	await settle(fixture);
}

function text(): string {
	return (get('value').textContent ?? '').trim();
}

describe('<Select.Value />', () => {
	describe('prop: items (object format)', () => {
		it('displays the label from items object when no children are provided [sel-390]', async () => {
			await render((host) => {
				host.value.set('sans');
				host.items.set({ sans: 'Sans-serif', serif: 'Serif', mono: 'Monospace' });
				host.options.set(FONT_OPTIONS);
			});

			expect(text()).toBe('Sans-serif');
		});

		it('updates the label when value changes with items object [sel-391]', async () => {
			const fixture = await render((host) => {
				host.value.set('sans');
				host.items.set({ sans: 'Sans-serif', serif: 'Serif', mono: 'Monospace' });
				host.options.set(FONT_OPTIONS);
				host.buttons.set(['serif', 'mono']);
			});

			expect(text()).toBe('Sans-serif');

			await press(fixture, 'set-serif');
			expect(text()).toBe('Serif');

			await press(fixture, 'set-mono');
			expect(text()).toBe('Monospace');
		});

		it('falls back to raw value when value is not in items object [sel-392]', async () => {
			await render((host) => {
				host.value.set('unknown');
				host.items.set({ sans: 'Sans-serif', serif: 'Serif' });
			});

			expect(text()).toBe('unknown');
		});

		it('can lookup null value [sel-394]', async () => {
			await render((host) => {
				host.value.set(null);
				host.items.set({ sans: 'Sans-serif', serif: 'Serif', null: 'Null' });
			});

			expect(text()).toBe('Null');
		});
	});

	describe('prop: items (array format)', () => {
		it('displays the label from items array when no children are provided [sel-395]', async () => {
			await render((host) => {
				host.value.set('serif');
				host.items.set(FONT_OPTIONS);
				host.options.set(FONT_OPTIONS);
			});

			expect(text()).toBe('Serif');
		});

		it('updates the label when value changes with items array [sel-396]', async () => {
			const fixture = await render((host) => {
				host.value.set('sans');
				host.items.set(FONT_OPTIONS);
				host.options.set(FONT_OPTIONS);
				host.buttons.set(['serif', 'mono']);
			});

			expect(text()).toBe('Sans-serif');

			await press(fixture, 'set-serif');
			expect(text()).toBe('Serif');

			await press(fixture, 'set-mono');
			expect(text()).toBe('Monospace');
		});

		it('falls back to raw value when value is not in items array [sel-397]', async () => {
			await render((host) => {
				host.value.set('unknown');
				host.items.set([
					{ value: 'sans', label: 'Sans-serif' },
					{ value: 'serif', label: 'Serif' },
				]);
			});

			expect(text()).toBe('unknown');
		});

		it('is not stale after being updated [sel-399]', async () => {
			const fixture = await render((host) => {
				host.value.set('a');
				host.items.set([
					{ value: 'a', label: 'a' },
					{ value: 'b', label: 'b' },
				]);
				host.updatedItems.set([
					{ value: 'a', label: 'a new' },
					{ value: 'b', label: 'b new' },
					{ value: 'c', label: 'c' },
				]);
				host.buttons.set(['c']);
			});

			expect(text()).toBe('a');

			await press(fixture, 'update');
			expect(text()).toBe('a new');

			await press(fixture, 'set-c');
			expect(text()).toBe('c');
		});
	});

	describe('prop: itemToStringLabel', () => {
		it('uses custom itemToStringLabel function [sel-400]', async () => {
			const items = [
				{ country: 'United States', code: 'US' },
				{ country: 'Canada', code: 'CA' },
			];
			await render((host) => {
				host.value.set(items[1]);
				host.itemToStringLabel.set((item: { country: string }) => item.country);
				host.itemToStringValue.set((item: { code: string }) => item.code);
				host.options.set(items.map((item) => ({ value: item, label: item.country })));
			});

			expect(text()).toBe('Canada');
		});
	});

	describe('prop: placeholder', () => {
		it('displays placeholder when no value is selected [sel-414]', async () => {
			await render((host) => {
				host.placeholder.set('Select an option');
			});

			expect(text()).toBe('Select an option');
		});

		it('displays placeholder when value is null [sel-415]', async () => {
			await render((host) => {
				host.value.set(null);
				host.placeholder.set('Select an option');
			});

			expect(text()).toBe('Select an option');
		});

		it('does not display placeholder when value is selected [sel-416]', async () => {
			await render((host) => {
				host.value.set('option1');
				host.placeholder.set('Select an option');
				host.options.set([{ value: 'option1', label: 'Option 1' }]);
			});

			expect(text()).toBe('option1');
		});

		it('null item label in items takes precedence over placeholder [sel-419]', async () => {
			await render((host) => {
				host.items.set([
					{ value: null, label: 'None' },
					{ value: 'option1', label: 'Option 1' },
				]);
				host.placeholder.set('Select an option');
				host.options.set([
					{ value: null, label: 'None' },
					{ value: 'option1', label: 'Option 1' },
				]);
			});

			expect(text()).toBe('None');
		});

		it('uses placeholder when items have null value without label [sel-420]', async () => {
			await render((host) => {
				host.items.set([
					{ value: null, label: null },
					{ value: 'option1', label: 'Option 1' },
				]);
				host.placeholder.set('Select an option');
				host.options.set([
					{ value: null, label: 'None' },
					{ value: 'option1', label: 'Option 1' },
				]);
			});

			expect(text()).toBe('Select an option');
		});

		it('displays placeholder when object items do not have a null key [sel-421]', async () => {
			await render((host) => {
				host.items.set({ option1: 'Option 1', option2: 'Option 2' });
				host.placeholder.set('Select an option');
			});

			expect(text()).toBe('Select an option');
		});

		it('null key label in object items takes precedence over placeholder [sel-422]', async () => {
			await render((host) => {
				host.items.set({ null: 'None', option1: 'Option 1' });
				host.placeholder.set('Select an option');
			});

			expect(text()).toBe('None');
		});
	});
});

describe('<Select.Trigger />', () => {
	describe('disabled state', () => {
		it('cannot be focused when disabled [sel-377]', async () => {
			const fixture = await render((host) => {
				host.initial.set('b');
				host.triggerDisabled.set(true);
				host.options.set([
					{ value: 'a', label: 'a' },
					{ value: 'b', label: 'b' },
				]);
			});

			const trigger = get('trigger');
			expect(trigger.hasAttribute('data-disabled')).toBe(true);

			await userEvent.keyboard('{Tab}');
			await settle(fixture);

			expect(document.activeElement).not.toBe(trigger);
		});

		it('does not toggle the popup when disabled [sel-378]', async () => {
			const fixture = await render((host) => {
				host.initial.set('b');
				host.triggerDisabled.set(true);
				host.options.set([
					{ value: 'a', label: 'a' },
					{ value: 'b', label: 'b' },
				]);
			});

			get('trigger').click();
			await settle(fixture, 50);

			expect(document.querySelector('[role="listbox"]')).toBeNull();
			expect(fixture.componentInstance.openChanges.length).toBe(0);
		});
	});

	describe('placeholder state', () => {
		it('should have the data-placeholder attribute when provided `null` value [sel-379]', async () => {
			await render((host) => {
				host.value.set(null);
				host.options.set([{ value: 'a', label: 'a' }]);
			});

			expect(get('trigger').hasAttribute('data-placeholder')).toBe(true);
			expect(get('value').hasAttribute('data-placeholder')).toBe(true);
		});

		it('should have the data-placeholder attribute when provided custom property with `itemToStringValue` [sel-380]', async () => {
			const shippingMethods = [
				{ id: '', name: 'Default' },
				{ id: 'standard', name: 'Standard' },
				{ id: 'express', name: 'Express' },
				{ id: 'overnight', name: 'Overnight' },
			];
			await render((host) => {
				host.initial.set(shippingMethods[0]);
				host.itemToStringValue.set((item: { id: string }) => item.id);
				host.itemToStringLabel.set((item: { name: string }) => item.name);
			});

			expect(get('trigger').hasAttribute('data-placeholder')).toBe(true);
			expect(get('value').hasAttribute('data-placeholder')).toBe(true);
			expect(get('value').textContent).toBe('Default');
		});

		it('should have the data-placeholder attribute when provided { value: null } [sel-381]', async () => {
			await render((host) => {
				host.items.set([{ label: 'Select font', value: null }]);
			});

			expect(get('trigger').hasAttribute('data-placeholder')).toBe(true);
			expect(get('value').hasAttribute('data-placeholder')).toBe(true);
			expect(get('value').textContent).toBe('Select font');
		});

		it('should not have the data-placeholder attribute when provided a value [sel-382]', async () => {
			await render((host) => {
				host.initial.set('a');
			});

			expect(get('trigger').hasAttribute('data-placeholder')).toBe(false);
			expect(get('value').hasAttribute('data-placeholder')).toBe(false);
		});
	});

	describe('style hooks', () => {
		it('should have the data-popup-open and data-pressed attributes when open [sel-386]', async () => {
			const fixture = await render();
			const trigger = get('trigger');

			await userEvent.click(trigger);

			await until(fixture, () => {
				expect(trigger.hasAttribute('data-popup-open')).toBe(true);
			});
			expect(trigger.hasAttribute('data-pressed')).toBe(true);
		});
	});

	describe('prop: required', () => {
		it('sets aria-required attribute when required [sel-387]', async () => {
			await render((host) => {
				host.required.set(true);
			});

			expect(get('trigger').getAttribute('aria-required')).toBe('true');
		});
	});
});
