import { inject, type Provider } from '@angular/core';
import { brnFieldCell } from './brn-field-cell';
import { BRN_FIELD_FORMS_ABOVE, BRN_FIELD_PORT, BRN_FIELD_REPORTS, type BrnFieldPort } from './brn-field-reports';
import { BRN_FIELD } from './brn-field-token';

function brnFieldBindingPort(): BrnFieldPort {
	const field = inject(BRN_FIELD, { optional: true });
	const reports = inject(BRN_FIELD_REPORTS, { optional: true });
	const above = inject(BRN_FIELD_FORMS_ABOVE, { optional: true });
	if (field !== null && reports !== null && above !== null) return { field, reports, inField: true, formsAbove: above };
	const cell = brnFieldCell({ native: 'ignored', mode: 'onBlur', validate: () => null, renamed: () => undefined });
	return { field: cell.ref, reports: cell.reports, inField: false, formsAbove: () => null };
}

export const BRN_FIELD_PORT_PROVIDER: Provider = { provide: BRN_FIELD_PORT, useFactory: brnFieldBindingPort };
