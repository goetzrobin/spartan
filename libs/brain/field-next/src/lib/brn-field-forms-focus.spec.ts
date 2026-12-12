import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="root">
			<input brnFieldControl data-testid="control" [formControl]="ctrl" />
		</div>
	`,
})
class FormsHost {
	public readonly ctrl = new FormControl('');
}

describe('a field whose focused control Angular forms disable', () => {
	it('loses the focus', async () => {
		const view = await render(FormsHost);
		const control = screen.getByTestId('control');
		control.focus();
		await view.fixture.whenStable();
		expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
		view.fixture.componentInstance.ctrl.disable();
		await view.fixture.whenStable();
		expect(control).toBeDisabled();
		expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
	});
});
