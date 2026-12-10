import { fireEvent, render } from '@testing-library/angular';
import { HlmToggle } from './hlm-toggle';

describe('HlmToggle', () => {
	it('renders with initial unpressed state [ngtgl-1]', async () => {
		const { getByRole } = await render(`<button hlmToggle>Toggle</button>`, { imports: [HlmToggle] });
		const button = getByRole('button');
		expect(button).toHaveAttribute('aria-pressed', 'false');
		expect(button).not.toHaveAttribute('data-pressed');
		expect(button).toHaveAttribute('data-slot', 'toggle');
	});

	it('toggles aria-pressed on click [ngtgl-2]', async () => {
		const { getByRole, fixture } = await render(`<button hlmToggle>Toggle</button>`, { imports: [HlmToggle] });
		const button = getByRole('button');
		fireEvent.click(button);
		await fixture.whenStable();
		expect(button).toHaveAttribute('aria-pressed', 'true');
		expect(button).toHaveAttribute('data-pressed', '');
		fireEvent.click(button);
		await fixture.whenStable();
		expect(button).toHaveAttribute('aria-pressed', 'false');
		expect(button).not.toHaveAttribute('data-pressed');
	});

	it('does not toggle when disabled [ngtgl-3]', async () => {
		const { getByRole, fixture } = await render(`<button hlmToggle disabled>Toggle</button>`, {
			imports: [HlmToggle],
		});
		const button = getByRole('button');
		fireEvent.click(button);
		await fixture.whenStable();
		expect(button).toHaveAttribute('aria-pressed', 'false');
	});

	it('forwards pressed, defaultPressed and both outputs, and a cancel keeps the state', async () => {
		const changes: boolean[] = [];
		const { getByRole, fixture } = await render(
			`<button hlmToggle id="a" defaultPressed variant="outline" size="sm" aria-label="Bold"
				(pressedChange)="changes.push($event)" (pressedChangeDetails)="$event.cancel()">B</button>`,
			{ imports: [HlmToggle], componentProperties: { changes } },
		);
		const button = getByRole('button', { name: 'Bold' });
		expect(button).toHaveAttribute('id', 'a');
		expect(button).toHaveAttribute('aria-pressed', 'true');
		expect(button).toHaveClass('spartan-toggle-variant-outline', 'spartan-toggle-size-sm');

		fireEvent.click(button);
		await fixture.whenStable();
		expect(button).toHaveAttribute('aria-pressed', 'true');
		expect(changes).toEqual([]);
	});
});
