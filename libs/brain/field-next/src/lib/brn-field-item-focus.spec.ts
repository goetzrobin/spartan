import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="root">
			<div brnFieldItem [disabled]="disabled()">
				<input brnFieldControl data-testid="control" />
			</div>
		</div>
	`,
})
class ItemHost {
	public readonly disabled = signal(false);
}

describe('a field whose focused control sits in an item', () => {
	it('loses the focus when the item becomes disabled [fld-27]', async () => {
		const view = await render(ItemHost);
		const control = screen.getByTestId('control');
		control.focus();
		await view.fixture.whenStable();
		expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
		view.fixture.componentInstance.disabled.set(true);
		await view.fixture.whenStable();
		expect(control).toBeDisabled();
		expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
		expect(control).not.toHaveAttribute('data-focused');
	});

	it('can be focused again once the item is enabled', async () => {
		const view = await render(ItemHost);
		const control = screen.getByTestId('control');
		control.focus();
		await view.fixture.whenStable();
		view.fixture.componentInstance.disabled.set(true);
		await view.fixture.whenStable();
		view.fixture.componentInstance.disabled.set(false);
		await view.fixture.whenStable();
		control.blur();
		control.focus();
		await view.fixture.whenStable();
		expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
	});
});
