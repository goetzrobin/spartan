import { ChangeDetectionStrategy, Component, ErrorHandler, signal, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, focused, get, settle, until } from './brn-select-testing.test';

const COUNTRIES = [
	{ value: 'au', label: 'Australia' },
	{ value: 'fr', label: 'France' },
	{ value: 'de', label: 'Germany' },
	{ value: 'jp', label: 'Japan' },
];

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelectFilterProvider>
			<div
				brnSelect
				[defaultOpen]="open()"
				[defaultValue]="value()"
				[multiple]="multiple()"
				[required]="required()"
				[alignItemWithTrigger]="align()"
			>
				<div brnSelectLabel data-testid="label">Country</div>
				<button brnSelectTrigger data-testid="trigger"><span brnSelectValue></span></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<input brnSelectInput aria-label="Filter countries" data-testid="input" />
					<div brnSelectList data-testid="list">
						@for (country of countries; track country.value) {
							<div brnSelectItem [value]="country.value">{{ country.label }}</div>
						}
					</div>
				</div>
			</div>
		</div>
	`,
})
class CountriesHost {
	public readonly countries = COUNTRIES;
	public readonly open = signal(false);
	public readonly value = signal<string | null>(null);
	public readonly multiple = signal(false);
	public readonly required = signal(false);
	public readonly align = signal(false);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelectFilterProvider>
			<div brnSelect defaultValue="jp">
				<button brnSelectTrigger data-testid="trigger" aria-label="Destination"><span brnSelectValue></span></button>
			</div>
		</div>
	`,
})
class LabelledTriggerHost {}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect defaultOpen>
			<button brnSelectTrigger data-testid="trigger"><span brnSelectValue></span></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectList><div brnSelectItem value="a">a</div></div>
			</div>
		</div>
	`,
})
class PlainHost {}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input brnSelectInput aria-label="Filter" />
	`,
})
class LooseInputHost {}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnSelectClear aria-label="Clear"></button>
	`,
})
class LooseClearHost {}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelectEmpty>None</div>
	`,
})
class LooseEmptyHost {}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect>
			<button brnSelectTrigger data-testid="trigger">Fruit</button>
			<div brnSelectPopup *brnSelectPortal>
				<input brnSelectInput aria-label="Filter" />
			</div>
		</div>
	`,
})
class InputInPlainSelectHost {}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelectFilterProvider>
			<div brnSelect defaultOpen>
				<button brnSelectTrigger data-testid="outer-trigger">Country</button>
				<div brnSelectPopup *brnSelectPortal data-testid="outer-popup">
					<input brnSelectInput aria-label="Filter countries" data-testid="input" />
					<div brnSelect defaultOpen>
						<button brnSelectTrigger data-testid="nested-trigger">Sort</button>
						<div brnSelectPopup *brnSelectPortal data-testid="nested-popup">
							<div brnSelectList><div brnSelectItem value="name" data-testid="name">Name</div></div>
						</div>
					</div>
					<div brnSelectList><div brnSelectItem value="fr" data-testid="france">France</div></div>
				</div>
			</div>
		</div>
	`,
})
class NestedPlainHost {}

const FILTER_ERROR = (part: string) => `BrnSelect: ${part} must be placed in a select inside brnSelectFilterProvider.`;

async function errorsOnOpen(type: Type<unknown>): Promise<ReturnType<typeof vi.fn<(error: unknown) => void>>> {
	const handleError = vi.fn<(error: unknown) => void>();
	TestBed.configureTestingModule({
		providers: [{ provide: ErrorHandler, useValue: { handleError } }],
		rethrowApplicationErrors: false,
	});
	const fixture = TestBed.createComponent(type);
	await settle(fixture);
	get('trigger').click();
	await settle(fixture);
	fixture.destroy();
	return handleError;
}

async function rendered(setup: (host: CountriesHost) => void = () => undefined) {
	const fixture = TestBed.createComponent(CountriesHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

describe('the parts of a filterable select', () => {
	describe('without a filter provider', () => {
		it.each([
			['brnSelectInput', LooseInputHost],
			['brnSelectClear', LooseClearHost],
			['brnSelectEmpty', LooseEmptyHost],
		] as const)('throws when %s is rendered without a filter provider [sel-1]', async (part, type) => {
			expect(() => TestBed.createComponent(type)).toThrow(FILTER_ERROR(part));
		});

		it('throws when a filter part renders in a plain select [sel-2]', async () => {
			const handleError = await errorsOnOpen(InputInPlainSelectHost);
			expect(handleError).toHaveBeenCalledWith(
				expect.objectContaining({ message: expect.stringContaining(FILTER_ERROR('brnSelectInput')) }),
			);
		});

		it('names the step that fixes it', () => {
			expect(() => TestBed.createComponent(LooseInputHost)).toThrow(
				'Fix: wrap the element with `brnSelect` in an element with `brnSelectFilterProvider`.',
			);
		});
	});

	describe('semantics', () => {
		it('renders a combobox trigger that opens a dialog with a searchbox and a listbox [sel-8]', async () => {
			const fixture = await rendered((host) => host.open.set(true));
			await until(fixture, () => expect(find('popup')).not.toBeNull());
			const [trigger, popup, input, list] = [get('trigger'), get('popup'), get('input'), get('list')];

			expect(trigger.tagName).toBe('BUTTON');
			expect(trigger).toHaveAttribute('role', 'combobox');
			expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger).toHaveAttribute('aria-controls', popup.id);
			expect(popup).toHaveAttribute('role', 'dialog');
			expect(popup).toHaveAttribute('aria-labelledby', get('label').id);
			expect(popup).not.toHaveAttribute('aria-activedescendant');
			expect(input).toHaveAttribute('role', 'searchbox');
			expect(input).toHaveAttribute('aria-controls', list.id);
			expect(list).toHaveAttribute('role', 'listbox');
			expect(screen.getAllByRole('combobox')).toEqual([trigger]);
			const options = screen.getAllByRole('option');
			expect(options).toHaveLength(4);
			for (const option of options) {
				expect(option).toHaveAttribute('tabindex', '-1');
				expect(option.id).not.toBe('');
			}
		});

		it('names the trigger with its label only [sel-9]', async () => {
			await rendered((host) => host.value.set('jp'));
			expect(screen.getByRole('combobox', { name: 'Country' })).toBe(get('trigger'));
		});

		it('keeps an explicit trigger label [sel-10]', async () => {
			await render(LabelledTriggerHost);
			expect(get('trigger')).toHaveAccessibleName('Destination');
		});

		it('marks the trigger, not the listbox, as required [sel-11]', async () => {
			const fixture = await rendered((host) => {
				host.open.set(true);
				host.required.set(true);
			});
			await until(fixture, () => expect(find('list')).not.toBeNull());
			expect(get('trigger')).toHaveAttribute('aria-required', 'true');
			expect(get('list')).not.toHaveAttribute('aria-required');
		});

		it('marks the list multiselectable in multiple mode [sel-12]', async () => {
			const fixture = await rendered((host) => {
				host.open.set(true);
				host.multiple.set(true);
			});
			await until(fixture, () => expect(find('list')).not.toBeNull());
			expect(get('list')).toHaveAttribute('aria-multiselectable', 'true');
			expect(get('popup')).not.toHaveAttribute('aria-multiselectable');
		});

		it('ignores alignItemWithTrigger [sel-13]', async () => {
			const fixture = await rendered((host) => {
				host.open.set(true);
				host.value.set('fr');
				host.align.set(true);
			});
			await until(fixture, () => {
				const positioner = find('popup')?.closest('[data-brn-popover-positioner]');
				expect(positioner?.getAttribute('data-side')).toBe('bottom');
			});
		});

		it('leaves a plain select untouched [sel-14]', async () => {
			const fixture = TestBed.createComponent(PlainHost);
			await until(fixture, () => expect(find('popup')).not.toBeNull());
			expect(get('trigger')).toHaveAttribute('role', 'combobox');
			expect(get('trigger')).toHaveAttribute('aria-haspopup', 'listbox');
			expect(screen.getByRole('listbox')).not.toBeNull();
			expect(screen.queryByRole('dialog')).toBeNull();
		});

		it('leaves a plain select nested inside the popup unfiltered [sel-15]', async () => {
			const fixture = TestBed.createComponent(NestedPlainHost);
			await until(fixture, () => expect(find('nested-popup')).not.toBeNull());
			await until(fixture, () => expect(focused()).toBe('input'));
			expect(get('france')).not.toHaveAttribute('hidden');

			await userEvent.keyboard('zz');
			await settle(fixture);

			expect(get('france')).toHaveAttribute('hidden');
			expect(get('name')).not.toHaveAttribute('hidden');
			expect(get('nested-popup')).not.toHaveAttribute('role', 'dialog');
			expect(get('nested-trigger')).toHaveAttribute('role', 'combobox');
			expect(get('nested-trigger')).toHaveAttribute('aria-haspopup', 'listbox');
		});
	});

	describe('an input in the popup, as ng-primitives NgpSelectInput', () => {
		it('renders the input inside the dropdown [ngsel-134]', async () => {
			const fixture = await rendered();
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(find('input')).not.toBeNull());
			expect(get('popup').contains(get('input'))).toBe(true);
		});

		it('focuses the input on open [ngsel-135]', async () => {
			const fixture = await rendered();
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(focused()).toBe('input'));
		});

		it('gives the dropdown role=dialog when a list is present [ngsel-143]', async () => {
			const fixture = await rendered();
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(find('popup')).toHaveAttribute('role', 'dialog'));
		});

		it('gives the list role=listbox [ngsel-144]', async () => {
			const fixture = await rendered();
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(find('list')).toHaveAttribute('role', 'listbox'));
		});

		it('points aria-controls of the input at the list rather than the dropdown [ngsel-145]', async () => {
			const fixture = await rendered();
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(find('input')).toHaveAttribute('aria-controls', get('list').id));
			expect(get('input').getAttribute('aria-controls')).not.toBe(get('popup').id);
		});
	});
});
