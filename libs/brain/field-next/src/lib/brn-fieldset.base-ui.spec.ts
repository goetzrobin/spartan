import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BrnCheckboxImports } from '@spartan-ng/brain/checkbox-next';
import { BrnRadioGroupImports } from '@spartan-ng/brain/radio-group-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

const imports = [...BrnFieldImports];

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<fieldset brnFieldset>
			@if (showLegend()) {
				<div brnFieldsetLegend [id]="legendId()">Legend</div>
			}
		</fieldset>
		<button type="button" (click)="legendId.set('legend-b')">Change id</button>
		<button type="button" (click)="showLegend.set(false)">Remove legend</button>
	`,
})
class LegendAssociationHost {
	public readonly legendId = signal('legend-a');
	public readonly showLegend = signal(true);
}

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<fieldset brnFieldset [disabled]="outerDisabled()">
			<fieldset brnFieldset [disabled]="innerDisabled()">
				<div brnField data-testid="root">
					<input brnFieldControl data-testid="control" />
				</div>
			</fieldset>
		</fieldset>
		<button type="button" (click)="outerDisabled.set(true)">Disable outer</button>
		<button type="button" (click)="innerDisabled.set(false)">Enable inner</button>
		<button type="button" (click)="outerDisabled.set(false)">Enable outer</button>
	`,
})
class NestedPrecedenceHost {
	public readonly outerDisabled = signal(false);
	public readonly innerDisabled = signal(true);
}

describe('BrnFieldsetLegend, Base UI FieldsetLegend', () => {
	it('should set aria-labelledby on the fieldset automatically [fst-2]', async () => {
		await render(`<fieldset brnFieldset><div brnFieldsetLegend data-testid="legend">Legend</div></fieldset>`, {
			imports,
		});
		const legend = screen.getByTestId('legend');
		expect(legend.id).not.toBe('');
		expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', legend.id);
	});

	it('should set aria-labelledby on the fieldset with custom id [fst-3]', async () => {
		await render(`<fieldset brnFieldset><div brnFieldsetLegend id="legend-id"></div></fieldset>`, { imports });
		expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'legend-id');
	});

	it('reflects the disabled state [fst-4]', async () => {
		await render(`<fieldset brnFieldset disabled><div brnFieldsetLegend data-testid="legend">Legend</div></fieldset>`, {
			imports,
		});
		expect(screen.getByTestId('legend')).toHaveAttribute('data-disabled');
	});

	it('updates and clears the legend association [fst-5]', async () => {
		const { fixture } = await render(LegendAssociationHost);
		expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'legend-a');
		fireEvent.click(screen.getByRole('button', { name: 'Change id' }));
		await fixture.whenStable();
		expect(screen.getByText('Legend')).toHaveAttribute('id', 'legend-b');
		expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'legend-b');
		fireEvent.click(screen.getByRole('button', { name: 'Remove legend' }));
		await fixture.whenStable();
		expect(screen.getByRole('group')).not.toHaveAttribute('aria-labelledby');
	});

	it('renders outside a fieldset, with its id and no association', async () => {
		await render(`<div brnFieldsetLegend>Legend</div>`, { imports });
		expect(screen.getByText('Legend').id).not.toBe('');
		expect(screen.getByText('Legend')).not.toHaveAttribute('data-disabled');
	});
});

describe('BrnFieldset, Base UI FieldsetRoot', () => {
	it('sets the native disabled attribute [fst-12]', async () => {
		await render(`<fieldset brnFieldset disabled data-testid="fieldset"><input /></fieldset>`, { imports });
		expect(screen.getByTestId('fieldset')).toHaveAttribute('disabled');
		expect(screen.getByRole('textbox')).toBeDisabled();
	});

	it('keeps nested fieldsets disabled when an ancestor fieldset is disabled [fst-13]', async () => {
		await render(
			`<fieldset brnFieldset disabled>
				<fieldset brnFieldset>
					<div brnField><input brnFieldControl data-testid="control" /></div>
				</fieldset>
			</fieldset>`,
			{ imports },
		);
		expect(screen.getByTestId('control')).toHaveAttribute('disabled');
	});

	it('updates nested disabled precedence in both directions [fst-14]', async () => {
		const { fixture } = await render(NestedPrecedenceHost);
		expect(screen.getByTestId('control')).toBeDisabled();
		expect(screen.getByTestId('root')).toHaveAttribute('data-disabled');
		fireEvent.click(screen.getByRole('button', { name: 'Disable outer' }));
		fireEvent.click(screen.getByRole('button', { name: 'Enable inner' }));
		await fixture.whenStable();
		expect(screen.getByTestId('control')).toBeDisabled();
		expect(screen.getByTestId('root')).toHaveAttribute('data-disabled');
		fireEvent.click(screen.getByRole('button', { name: 'Enable outer' }));
		await fixture.whenStable();
		expect(screen.getByTestId('control')).not.toBeDisabled();
		expect(screen.getByTestId('root')).not.toHaveAttribute('data-disabled');
	});

	it('passes disabled to a radio group and a checkbox group rendered as the fieldset', async () => {
		await render(
			`<div>
				<div brnFieldset disabled brnRadioGroup data-testid="radio-group"></div>
				<div brnFieldset disabled brnCheckboxGroup>
					<brn-checkbox name="apple" data-testid="checkbox" />
				</div>
			</div>`,
			{ imports: [...BrnFieldImports, ...BrnRadioGroupImports, ...BrnCheckboxImports] },
		);
		expect(screen.getByTestId('radio-group')).toHaveAttribute('aria-disabled', 'true');
		expect(screen.getByTestId('checkbox')).toHaveAttribute('data-disabled');
	});
});
