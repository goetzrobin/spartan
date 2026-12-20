import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnField } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { get, input, listbox, option, settle, until } from './brn-autocomplete-testing.test';

interface FormOptions {
	readonly items?: readonly string[];
	readonly fieldName?: string;
	readonly name?: string;
	readonly form?: string;
	readonly autoHighlight?: boolean;
	readonly submitOnItemClick?: boolean;
	readonly openOnInputClick?: boolean;
}

@Component({
	imports: [BrnAutocompleteImports, BrnField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form id="external-form" (submit)="submitted($event, external)">
			<button type="submit" data-testid="external-submit">Submit</button>
		</form>
		<form data-testid="other" (submit)="submitted($event, other)"><input aria-label="Unrelated input" /></form>
		<form data-testid="form" (submit)="submitted($event, submissions)">
			<div brnField [name]="options().fieldName">
				<div
					brnAutocomplete
					[name]="options().name"
					[form]="options().form"
					[autoHighlight]="options().autoHighlight"
					[submitOnItemClick]="options().submitOnItemClick ?? false"
					[openOnInputClick]="options().openOnInputClick ?? false"
				>
					<input brnAutocompleteInput data-testid="input" />
					<div brnAutocompletePopup *brnAutocompletePortal>
						<div brnAutocompleteList data-testid="list">
							@for (item of options().items ?? []; track item) {
								<div brnAutocompleteItem [value]="item">{{ item }}</div>
							}
						</div>
					</div>
				</div>
			</div>
			<button type="submit" data-testid="submit">Submit</button>
		</form>
	`,
})
class FormHost {
	public readonly options = signal<FormOptions>({});
	public readonly submissions: FormData[] = [];
	public readonly external: FormData[] = [];
	public readonly other: FormData[] = [];

	public submitted(event: SubmitEvent, into: FormData[]): void {
		event.preventDefault();
		if (event.target instanceof HTMLFormElement) into.push(new FormData(event.target));
	}
}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete submitOnItemClick>
			<form (submit)="submitted($event)">
				<input brnAutocompleteInput data-testid="input" />
			</form>
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList>
					<div brnAutocompleteItem value="alpha">alpha</div>
				</div>
			</div>
		</div>
	`,
})
class InputOnlyInFormHost {
	public readonly submissions: SubmitEvent[] = [];

	public submitted(event: SubmitEvent): void {
		event.preventDefault();
		this.submissions.push(event);
	}
}

describe('BrnAutocomplete in a form', () => {
	let fixture: ComponentFixture<FormHost> | ComponentFixture<InputOnlyInFormHost>;

	async function create(options: FormOptions): Promise<FormHost> {
		const created = TestBed.createComponent(FormHost);
		fixture = created;
		created.componentInstance.options.set(options);
		await settle(created);
		return created.componentInstance;
	}

	async function typed(text: string): Promise<void> {
		await userEvent.type(input(), text);
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
	}

	afterEach(() => {
		fixture.destroy();
	});

	describe('prop: submitOnItemClick', () => {
		it('prevents submit on Enter when an item is highlighted by default (false) [ac-65]', async () => {
			const host = await create({ fieldName: 'search', items: ['apple', 'banana'], autoHighlight: true });
			await userEvent.click(input());
			await typed('a');
			await until(fixture, () => {
				expect(option('apple').hasAttribute('data-highlighted')).toBe(true);
			});

			await userEvent.keyboard('{Enter}');
			await settle(fixture);

			expect(input().value).toBe('apple');
			expect(host.submissions.length).toBe(0);
		});

		it('when true, clicking with pointer submits the owning form [ac-66]', async () => {
			const host = await create({ fieldName: 'q', items: ['alpha', 'alpine'], submitOnItemClick: true });
			await typed('al');

			await userEvent.click(option('alpha'));
			await settle(fixture);

			expect(host.submissions.length).toBe(1);
			expect(host.submissions.at(-1)?.get('q')).toBe('alpha');
		});

		it('submits the form of the input when only the input is inside the form [ac-67]', async () => {
			fixture = TestBed.createComponent(InputOnlyInFormHost);
			await settle(fixture);
			const host = fixture.componentInstance;
			await typed('a');

			await userEvent.click(option('alpha'));
			await settle(fixture);

			expect(host.submissions.length).toBe(1);
		});

		it('submits its own form when an unscoped control in another form owns the validation ref [ac-68]', async () => {
			const host = await create({ items: ['alpha'], submitOnItemClick: true });
			await typed('a');

			await userEvent.click(option('alpha'));
			await settle(fixture);

			expect(host.submissions.length).toBe(1);
			expect(host.other.length).toBe(0);
		});

		it('when true, pressing Enter in the Input submits the owning form when an item is highlighted [ac-69]', async () => {
			const host = await create({ fieldName: 'q', items: ['alpha', 'alpine'], submitOnItemClick: true });
			await typed('al');
			await userEvent.keyboard('{ArrowDown}');
			await settle(fixture);
			expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);

			await userEvent.keyboard('{Enter}');
			await settle(fixture);

			expect(host.submissions.length).toBe(1);
			expect(host.submissions.at(-1)?.get('q')).toBe('alpha');
		});

		it('when true, clicking with pointer submits an associated external form when `form` is provided [ac-70]', async () => {
			const host = await create({
				items: ['alpha', 'alpine'],
				name: 'q',
				form: 'external-form',
				submitOnItemClick: true,
			});
			await typed('al');

			await userEvent.click(option('alpha'));
			await settle(fixture);

			expect(host.external.length).toBe(1);
			expect(host.external.at(-1)?.get('q')).toBe('alpha');
		});

		it('focusing the listbox should keep the input focused and maintain functionality [ac-71]', async () => {
			const host = await create({ fieldName: 'q', items: ['alpha', 'alpine'], submitOnItemClick: true });
			await typed('al');
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => {
				expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);
			});

			get('list').focus();
			expect(document.activeElement).toBe(input());
			await userEvent.keyboard('{Enter}');
			await settle(fixture);

			expect(host.submissions.length).toBe(1);
			expect(host.submissions.at(-1)?.get('q')).toBe('alpha');
		});
	});

	describe('Form', () => {
		it('submits the typed input value when wrapped in Field.Root [ac-72]', async () => {
			const host = await create({ fieldName: 'search' });
			await userEvent.type(input(), 'hello world');

			await userEvent.click(get('submit'));

			expect(host.submissions.length).toBe(1);
			expect(host.submissions.at(-1)?.get('search')).toBe('hello world');
		});

		it('submits the typed input value when name is provided on Autocomplete.Root [ac-73]', async () => {
			const host = await create({ fieldName: 'query' });
			await userEvent.type(input(), 'base ui');
			await settle(fixture);
			expect(input().getAttribute('name')).toBe('query');
			expect(input().value).toBe('base ui');

			await userEvent.click(get('submit'));

			expect(host.submissions.length).toBe(1);
			expect(host.submissions.at(-1)?.get('query')).toBe('base ui');
		});

		it('submits to an external form when `form` is provided [ac-80]', async () => {
			const host = await create({ name: 'query', form: 'external-form' });
			await userEvent.type(input(), 'base ui');

			await userEvent.click(get('external-submit'));

			expect(host.external.length).toBe(1);
			expect(host.external.at(-1)?.get('query')).toBe('base ui');
		});

		it('submits the input value directly (not selection value) [ac-83]', async () => {
			const host = await create({ fieldName: 'search', items: ['apple'] });
			await userEvent.type(input(), 'appl');

			await userEvent.click(get('submit'));

			expect(host.submissions.length).toBe(1);
			expect(host.submissions.at(-1)?.get('search')).toBe('appl');
		});

		it('Enter submits when no item is highlighted [ac-84]', async () => {
			const host = await create({ fieldName: 'search', items: ['alpha', 'beta'], openOnInputClick: true });
			await userEvent.click(input());
			await until(fixture, () => {
				expect(listbox()).not.toBeNull();
			});

			await userEvent.keyboard('{Enter}');
			await settle(fixture);

			expect(host.submissions.length).toBe(1);
		});

		it('pressing Enter in the Input submits the owning form when no item is highlighted [ac-85]', async () => {
			const host = await create({ fieldName: 'q', items: ['alpha', 'alpine'], submitOnItemClick: true });
			await userEvent.type(input(), 'xyz');
			await settle(fixture);

			await userEvent.keyboard('{Enter}');
			await settle(fixture);

			expect(host.submissions.length).toBe(1);
			expect(host.submissions.at(-1)?.get('q')).toBe('xyz');
		});

		it('pressing Enter in the List when it has focus submits the owning form [ac-86]', async () => {
			const host = await create({ fieldName: 'q', items: ['alpha', 'alpine'], submitOnItemClick: true });
			await typed('al');
			await userEvent.keyboard('{ArrowDown}');
			await settle(fixture);
			expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);

			get('list').focus();
			await userEvent.keyboard('{Enter}');
			await settle(fixture);

			expect(host.submissions.length).toBe(1);
			expect(host.submissions.at(-1)?.get('q')).toBe('alpha');
		});
	});
});
