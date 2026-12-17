import { render } from '@testing-library/angular';
import { BrnProgressImports } from '../index';

export const imports = [...BrnProgressImports];

export const USD: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD' };
export const EUR: Intl.NumberFormatOptions = { style: 'currency', currency: 'EUR' };

export function formatPercent(value: number): string {
	return value.toLocaleString(undefined, { style: 'percent' });
}

export function formatNumber(value: number, options: Intl.NumberFormatOptions, locale?: string): string {
	return new Intl.NumberFormat(locale, options).format(value);
}

export function mockRuntimeLocale(locale: string): void {
	const RealNumberFormat = Intl.NumberFormat;
	vi.spyOn(Intl, 'NumberFormat').mockImplementation(function numberFormat(
		locales?: Intl.LocalesArgument,
		options?: Intl.NumberFormatOptions,
	) {
		return new RealNumberFormat(locales ?? locale, options);
	} as never);
}

export interface RangeProperties {
	value: number | string | null;
	min: number;
	max: number;
	format: Intl.NumberFormatOptions | null;
	locale: Intl.LocalesArgument | null;
	getAriaValueText: ((formatted: string, value: never) => string) | null;
	getValueLabel: ((value: number, max: number, min: number) => string) | null;
}

const DEFAULTS: RangeProperties = {
	value: null,
	min: 0,
	max: 100,
	format: null,
	locale: null,
	getAriaValueText: null,
	getValueLabel: null,
};

const BINDINGS = `[value]="value" [min]="min" [max]="max" [format]="format" [locale]="locale" [getAriaValueText]="getAriaValueText" [getValueLabel]="getValueLabel"`;

async function composed(template: string, role: string, properties: Partial<RangeProperties>) {
	const view = await render(template, { imports, componentProperties: { ...DEFAULTS, ...properties } });
	const set = async (changed: Partial<RangeProperties>) => {
		await view.rerender({ componentProperties: changed, partialUpdate: true });
		view.detectChanges();
	};
	return {
		...view,
		set,
		root: view.getByRole(role),
		label: view.getByTestId('label'),
		valueText: view.getByTestId('value'),
		track: view.getByTestId('track'),
		indicator: view.getByTestId('indicator'),
	};
}

export function status(part: Element): string {
	const present = ['data-indeterminate', 'data-progressing', 'data-complete'].filter(
		(name) => part.getAttribute(name) === '',
	);
	return present.length === 1 ? (present[0] ?? '') : `status attributes: ${present.join(', ') || 'none'}`;
}

export function renderProgress(properties: Partial<RangeProperties> = {}) {
	return composed(
		`<brn-progress ${BINDINGS}>
			<brn-progress-label data-testid="label">Upload progress</brn-progress-label>
			<brn-progress-value data-testid="value" />
			<brn-progress-track data-testid="track">
				<brn-progress-indicator data-testid="indicator" />
			</brn-progress-track>
		</brn-progress>`,
		'progressbar',
		properties,
	);
}

export function renderMeter(properties: Partial<RangeProperties> = {}) {
	return composed(
		`<brn-meter ${BINDINGS}>
			<brn-meter-label data-testid="label">Battery level</brn-meter-label>
			<brn-meter-value data-testid="value" />
			<brn-meter-track data-testid="track">
				<brn-meter-indicator data-testid="indicator" />
			</brn-meter-track>
		</brn-meter>`,
		'meter',
		{ value: 0, ...properties },
	);
}
