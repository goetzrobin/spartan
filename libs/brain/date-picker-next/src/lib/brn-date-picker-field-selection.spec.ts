import {
	type EnvironmentProviders,
	type Provider,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
	signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { at, datePickerImports, editFormat, field, parse } from './brn-date-picker-host.test';

const june = at(2024, 6, 20);

type Providers = (Provider | EnvironmentProviders)[];

const MODES: [string, Providers][] = [
	['zone.js', [provideZoneChangeDetection()]],
	['zoneless', [provideZonelessChangeDetection()]],
];

async function rendered(template: string, providers: Providers, properties: object) {
	const view = await render(`<button>Before</button>${template}<button>After</button>`, {
		imports: [...datePickerImports, ReactiveFormsModule],
		providers,
		componentProperties: { june, editFormat, parse, ...properties },
	});
	view.fixture.autoDetectChanges();
	await view.fixture.whenStable();
	return view;
}

async function picker(providers: Providers, attributes = '[defaultValue]="june"', properties: object = {}) {
	const changed = vi.fn();
	const view = await rendered(
		`<div brnDatePicker [editFormat]="editFormat" [parse]="parse" (valueChange)="changed($event)" ${attributes}>
			<input brnDatePickerInput aria-label="Date" />
		</div>`,
		providers,
		{ changed, ...properties },
	);
	return { changed, view };
}

const selected = (): string => field().value.slice(field().selectionStart ?? 0, field().selectionEnd ?? 0);
const editing = () => vi.waitFor(() => expect(field()).toHaveValue('20/06/2024'));

async function tabbedIn(): Promise<void> {
	screen.getByRole('button', { name: 'Before' }).focus();
	await userEvent.tab();
	expect(field()).toHaveFocus();
	await editing();
}

describe.each(MODES)('the selection of the date field when its text changes to the edit format, %s', (_, providers) => {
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
		await picker(providers, '[defaultValue]="june" readOnly');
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
		const { view } = await picker(providers, '[defaultValue]="june" [displayFormat]="editFormat"');
		await tabbedIn();
		expect(selected()).toBe('20/06/2024');
		await userEvent.tab();
		expect(field()).not.toHaveFocus();
		await userEvent.click(field());
		await view.fixture.whenStable();
		expect(selected()).toBe('');
	});

	it('puts a caret when a user clicks in after the field was disabled and enabled with all of it selected', async () => {
		const form = new FormControl<Date | null>(june);
		const { view } = await picker(providers, '[formControl]="form"', { form });
		await tabbedIn();
		form.disable();
		await vi.waitFor(() => expect(field()).toBeDisabled());
		form.enable();
		await vi.waitFor(() => expect(field()).toBeEnabled());
		await view.fixture.whenStable();
		await userEvent.click(field());
		await editing();
		await view.fixture.whenStable();
		expect(selected()).toBe('');
	});

	it('shows the display text again when the field is left at once', async () => {
		const { view } = await picker(providers);
		field().focus();
		field().select();
		field().blur();
		await view.fixture.whenStable();
		expect(field()).toHaveValue(june.toDateString());
		expect(field()).not.toHaveFocus();
	});

	it('keeps the whole text selected when the owner changes the date under it', async () => {
		const date = signal(june);
		await picker(providers, '[value]="date()"', { date });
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
