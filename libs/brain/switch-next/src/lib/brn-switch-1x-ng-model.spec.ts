import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnSwitchImports } from '../index';

const start = { airplaneMode: false };

@Component({
	selector: 'brn-switch-ng-model',
	imports: [BrnSwitchImports, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label>
			Airplane mode is: {{ airplaneMode() ? 'on' : 'off' }}
			<brn-switch [disabled]="disabled()" [(ngModel)]="airplaneMode">
				<span brnSwitchThumb data-testid="thumb-content">O</span>
			</brn-switch>
		</label>
	`,
})
class BrnSwitchNgModelSpec {
	public readonly disabled = input(false);
	public readonly airplaneMode = signal(start.airplaneMode);
}

async function setup(airplaneMode = false, disabled = false) {
	start.airplaneMode = airplaneMode;
	const container = await render(BrnSwitchNgModelSpec, { inputs: { disabled } });
	return {
		user: userEvent.setup(),
		container,
		labelElement: screen.getByText(airplaneMode ? /airplane mode is: on/i : /airplane mode is: off/i),
	};
}

describe('BrnSwitch, 1.x brn-switch-ng-model.spec', () => {
	it('click should toggle value correctly [old-sw-1]', async () => {
		const { labelElement, user, container } = await setup();
		expect(labelElement).toBeInTheDocument();
		await user.click(labelElement);
		expect(await screen.findByRole('switch')).toHaveAttribute('aria-checked', 'true');
		expect(container.fixture.componentInstance.airplaneMode()).toBe(true);
	});

	it('should set input as default correctly and click should toggle then [old-sw-2]', async () => {
		const { labelElement, user, container } = await setup(true);
		await expect.element(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');

		await user.click(labelElement);
		expect(await screen.findByRole('switch')).toHaveAttribute('aria-checked', 'false');
		expect(container.fixture.componentInstance.airplaneMode()).toBe(false);

		await user.click(labelElement);
		expect(await screen.findByRole('switch')).toHaveAttribute('aria-checked', 'true');
		expect(container.fixture.componentInstance.airplaneMode()).toBe(true);
	});

	it('should set input as default correctly and enter should toggle then [old-sw-3]', async () => {
		const { user, container } = await setup(true);
		await user.keyboard('[Tab][Enter]');
		expect(container.fixture.componentInstance.airplaneMode()).toBe(false);
		await user.keyboard('[Enter]');
		expect(container.fixture.componentInstance.airplaneMode()).toBe(true);
	});

	it('should do nothing when disabled [old-sw-4]', async () => {
		const { labelElement, user, container } = await setup(false, true);
		await user.click(labelElement);
		fireEvent.click(screen.getByRole('switch'));
		expect(await screen.findByRole('switch')).toHaveAttribute('aria-checked', 'false');
		expect(container.fixture.componentInstance.airplaneMode()).toBe(false);

		await user.click(labelElement);
		expect(await screen.findByRole('switch')).toHaveAttribute('aria-checked', 'false');
		expect(container.fixture.componentInstance.airplaneMode()).toBe(false);
	});

	it('should display the thumb content [old-sw-5, ng-sw-3]', async () => {
		const { container } = await setup(false, true);
		const content = container.getByTestId('thumb-content');
		expect(content).not.toBeNull();
		expect(content).toContainHTML('O');
	});
});
