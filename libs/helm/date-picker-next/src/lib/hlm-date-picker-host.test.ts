import { ReactiveFormsModule } from '@angular/forms';
import { HlmCalendarImports } from '@spartan-ng/helm/calendar-next';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { HlmPopoverImports } from '@spartan-ng/helm/popover-next';
import { render, screen } from '@testing-library/angular';
import { HlmDatePickerImports } from '../index';

const two = (part: number): string => String(part).padStart(2, '0');

/** The edit format of the 1.x stories: dd/MM/yyyy. */
export const editFormat = (date: Date): string =>
	`${two(date.getDate())}/${two(date.getMonth() + 1)}/${date.getFullYear()}`;

export const parse = (text: string): Date | null => {
	const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
	return match === null ? null : new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
};

export const popup = (calendar = ''): string => `
	<hlm-popover-content *hlmPopoverPortal class="w-auto p-0" data-testid="popup" aria-label="Choose a date">
		<hlm-calendar hlmDatePickerCalendar data-testid="calendar" ${calendar} />
	</hlm-popover-content>`;

export const trigger = (attributes = 'id="date"'): string => `
	<button hlmDatePickerTrigger data-testid="trigger" ${attributes}>
		<hlm-date-picker-value placeholder="Pick a date" />
	</button>`;

export const inputGroup = (attributes = ''): string => `
	<hlm-date-picker-input-group data-testid="group">
		<input hlmDatePickerInput id="date-input" placeholder="dd/MM/yyyy" ${attributes} />
		<button hlmDatePickerClear aria-label="Clear date">x</button>
		<button hlmDatePickerTrigger aria-label="Open calendar">o</button>
	</hlm-date-picker-input-group>`;

export async function shown(template: string, properties: object = {}) {
	const view = await render(template, {
		imports: [
			...HlmDatePickerImports,
			...HlmPopoverImports,
			...HlmCalendarImports,
			...HlmFieldImports,
			ReactiveFormsModule,
		],
		componentProperties: { editFormat, parse, ...properties },
	});
	await view.fixture.whenStable();
	return view;
}

export const field = (): HTMLInputElement => screen.getByPlaceholderText('dd/MM/yyyy');
