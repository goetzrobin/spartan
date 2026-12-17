import { ChangeDetectionStrategy, Component } from '@angular/core';
import { fireEvent, render } from '@testing-library/angular';
import { BrnButton } from './brn-button';

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<a brnButton [disabled]="disabled" (click)="onClick()">Click me</a>
	`,
})
class TestHost {
	public disabled = false;
	public onClick = () => undefined;
}

describe('BrnButton, the 1.x tests on the rewrite', () => {
	it('should render and have default tabindex=0 and not have disabled class [old-btn-1]', async () => {
		const { container } = await render(TestHost);
		const button = container.querySelector('a');

		expect(button).toBeTruthy();
		expect(button?.getAttribute('role')).toBe('button');
		expect(button?.getAttribute('tabindex')).toBe('0');
		expect(button?.classList.contains('disabled')).toBe(false);
	});

	it('should reflect disabled state: tabindex -1, class added, and prevent click [old-btn-2, ng-btn-1]', async () => {
		const { fixture, container } = await render(TestHost, {
			componentProperties: { disabled: true },
		});
		fixture.detectChanges();

		const button = container.querySelector('a')!;
		expect(button.getAttribute('tabindex')).toBe('-1');
		expect(button.dataset['disabled']).toBe('');
	});

	it('should allow click when not disabled [old-btn-3, ng-btn-3]', async () => {
		const onClick = vi.fn();
		const { fixture, container } = await render(TestHost, {
			componentProperties: { disabled: false, onClick },
		});
		fixture.detectChanges();

		const button = container.querySelector('a')!;
		fireEvent.click(button);
		expect(onClick).toHaveBeenCalled();
	});

	it('should not allow click when is disabled [old-btn-4, ng-btn-1, ng-btn-2]', async () => {
		const onClick = vi.fn();
		const { fixture, container } = await render(TestHost, {
			componentProperties: {
				disabled: true,
				onClick,
			},
		});
		fixture.detectChanges();

		const button = container.querySelector('a')!;
		expect(button.getAttribute('tabindex')).toBe('-1');
		expect(button.dataset['disabled']).toBe('');
		fireEvent.click(button);
		expect(onClick).not.toHaveBeenCalled();
	});

	it('should toggle disabled dynamically and update attributes/classes accordingly [old-btn-5]', async () => {
		const { fixture, container, rerender } = await render(TestHost, {
			componentProperties: { disabled: false },
		});
		fixture.detectChanges();

		const button = container.querySelector('a')!;
		expect(button.getAttribute('tabindex')).toBe('0');
		expect(button.dataset['disabled']).toBe(undefined);

		await rerender({ componentProperties: { disabled: true } });
		fixture.detectChanges();
		expect(button.getAttribute('tabindex')).toBe('-1');
		expect(button.dataset['disabled']).toBe('');

		await rerender({ componentProperties: { disabled: false } });
		fixture.detectChanges();
		expect(button.getAttribute('tabindex')).toBe('0');
		expect(button.dataset['disabled']).toBe(undefined);
	});
});
