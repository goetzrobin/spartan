import { type Provider, provideZonelessChangeDetection, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { at, datePickerImports, editFormat, field, parse } from './brn-date-picker-host.test';

const june = at(2024, 6, 20);

async function picker(providers: Provider[], attributes = '', properties: object = {}) {
	const changed = vi.fn();
	const view = await render(
		`<button>Before</button>
		<div brnDatePicker [defaultValue]="june" [editFormat]="editFormat" [parse]="parse" (valueChange)="changed($event)" ${attributes}>
			<input brnDatePickerInput aria-label="Date" />
		</div>
		<button>After</button>`,
		{
			imports: datePickerImports,
			providers,
			componentProperties: { june, editFormat, parse, changed, ...properties },
		},
	);
	await view.fixture.whenStable();
	return { changed };
}

const selected = (): string => field().value.slice(field().selectionStart ?? 0, field().selectionEnd ?? 0);
const editing = () => vi.waitFor(() => expect(field()).toHaveValue('20/06/2024'));

async function tabbedIn(): Promise<void> {
	screen.getByRole('button', { name: 'Before' }).focus();
	await userEvent.tab();
	expect(field()).toHaveFocus();
	await editing();
}

describe.each([
	['with zone.js', []],
	['zoneless', [provideZonelessChangeDetection()]],
])('the selection of the date field when its text changes to the edit format, %s', (_, providers: Provider[]) => {
	it('replaces the date when a user tabs in and types', async () => {
		const { changed } = await picker(providers);
		await tabbedIn();
		await userEvent.keyboard('1');
		expect(field()).toHaveValue('1');
		await userEvent.keyboard('5/07/2025');
		await userEvent.tab();
		await vi.waitFor(() => expect(changed).toHaveBeenCalledExactlyOnceWith(at(2025, 7, 15)));
	});

	it('selects the whole edit text when a user tabs in backwards', async () => {
		await picker(providers);
		screen.getByRole('button', { name: 'After' }).focus();
		await userEvent.tab({ shift: true });
		await editing();
		expect(selected()).toBe('20/06/2024');
	});

	it('selects the whole text of a read-only field, to copy it', async () => {
		await picker(providers, 'readOnly');
		await tabbedIn();
		expect(selected()).toBe('20/06/2024');
	});

	it('puts a caret and selects nothing when a user clicks in', async () => {
		await picker(providers);
		await userEvent.click(field());
		await editing();
		expect(field().selectionStart).toBe(field().selectionEnd);
		await userEvent.keyboard('{End}1');
		expect(field()).toHaveValue('20/06/20241');
	});

	it('replaces the date when a user selected all of it, left and tabbed back', async () => {
		await picker(providers);
		await userEvent.click(field());
		await editing();
		field().select();
		await userEvent.tab();
		await vi.waitFor(() => expect(field()).toHaveValue(june.toDateString()));
		expect(selected()).toBe('');
		await userEvent.tab({ shift: true });
		await editing();
		await userEvent.keyboard('1');
		expect(field()).toHaveValue('1');
	});

	it('puts a caret when a user selected all of it, left and clicks back in', async () => {
		await picker(providers, '[displayFormat]="editFormat"');
		await tabbedIn();
		expect(selected()).toBe('20/06/2024');
		await userEvent.tab();
		expect(field()).not.toHaveFocus();
		await userEvent.click(field());
		await new Promise((resolve) => requestAnimationFrame(resolve));
		expect(selected()).toBe('');
	});

	it('shows the display text again when the field is left before it was rendered with the edit text', async () => {
		await picker(providers);
		screen.getByRole('button', { name: 'Before' }).focus();
		field().focus();
		field().select();
		field().blur();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(field()).toHaveValue(june.toDateString());
		expect(field()).not.toHaveFocus();
	});

	it('keeps the whole text selected when the owner changes the date under it', async () => {
		const date = signal(june);
		await render(
			`<div brnDatePicker [value]="date()" [editFormat]="editFormat" [parse]="parse"><input brnDatePickerInput /></div>`,
			{ imports: datePickerImports, providers, componentProperties: { date, editFormat, parse } },
		);
		await userEvent.click(field());
		await editing();
		field().select();
		date.set(at(2025, 7, 15));
		await vi.waitFor(() => expect(field()).toHaveValue('15/07/2025'));
		expect(selected()).toBe('15/07/2025');
	});

	it('selects nothing when a script moves focus to the field', async () => {
		await picker(providers);
		field().focus();
		await editing();
		expect(selected()).toBe('');
	});
});
