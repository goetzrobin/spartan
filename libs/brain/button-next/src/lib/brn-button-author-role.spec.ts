import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { BrnButton } from './brn-button';

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnButton data-testid="native" role="switch" aria-checked="false">Native</button>
		<span brnButton data-testid="custom" role="menuitem" [nativeButton]="false">Custom</span>
		<span brnButton data-testid="plain" [nativeButton]="false">Plain</span>
		<span brnButton data-testid="bound" [nativeButton]="false" [role]="role()">Bound</span>
	`,
})
class AuthorRoleHost {
	public readonly role = signal<string | undefined>('tab');
}

describe('BrnButton and a role the author wrote', () => {
	it('keeps the role of a native button', async () => {
		await render(AuthorRoleHost);
		expect(screen.getByTestId('native')).toHaveAttribute('role', 'switch');
	});

	it('keeps the role of an element that is no native button', async () => {
		await render(AuthorRoleHost);
		expect(screen.getByTestId('custom')).toHaveAttribute('role', 'menuitem');
	});

	it('gives role="button" to an element that is no native button and has no role', async () => {
		await render(AuthorRoleHost);
		expect(screen.getByTestId('plain')).toHaveAttribute('role', 'button');
	});

	it('follows a bound role and falls back to its own when the binding is unset', async () => {
		const { fixture } = await render(AuthorRoleHost);
		const bound = screen.getByTestId('bound');
		expect(bound).toHaveAttribute('role', 'tab');
		fixture.componentInstance.role.set('switch');
		await fixture.whenStable();
		expect(bound).toHaveAttribute('role', 'switch');
		fixture.componentInstance.role.set(undefined);
		await fixture.whenStable();
		expect(bound).toHaveAttribute('role', 'button');
	});
});
