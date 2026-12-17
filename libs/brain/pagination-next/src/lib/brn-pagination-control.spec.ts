import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnPagination } from './brn-pagination';
import { BrnPaginationButton } from './brn-pagination-button';
import { BrnPaginationNext } from './brn-pagination-edges';

@Component({
	imports: [BrnPagination, BrnPaginationButton, BrnPaginationNext],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnPagination [(page)]="page" pageCount="3">
			<button data-testid="button" brnPaginationButton page="1">1</button>
			<a data-testid="link" brnPaginationButton page="2">2</a>
			<a data-testid="href" href="#page-3" brnPaginationButton page="3">3</a>
			<span data-testid="span" brnPaginationNext>Next</span>
		</nav>
	`,
})
class RoleHost {
	public readonly page = signal(1);
}

@Component({
	imports: [BrnPagination, BrnPaginationButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnPagination [(page)]="page" pageCount="3" [disabled]="disabled()">
			<a data-testid="href" href="#page-3" brnPaginationButton page="3">3</a>
		</nav>
	`,
})
class DisabledLinkHost {
	public readonly page = signal(1);
	public readonly disabled = signal(true);
}

describe('BrnPagination controls', () => {
	it('gives a control on a host without a native role the role of a button, or of a link on an anchor [ng-pag-40]', async () => {
		await render(RoleHost);

		expect(screen.getByTestId('button')).not.toHaveAttribute('role');
		expect(screen.getByTestId('link')).toHaveAttribute('role', 'link');
		expect(screen.getByTestId('href')).toHaveAttribute('role', 'link');
		expect(screen.getByTestId('span')).toHaveAttribute('role', 'button');
		expect(screen.getByRole('button', { name: 'Next' })).toBe(screen.getByTestId('span'));
	});

	it('cancels the click and Enter of a disabled link with an href, so it does not navigate [ng-pag-41]', async () => {
		const { fixture } = await render(DisabledLinkHost);
		const link = screen.getByTestId('href');
		expect(link).toHaveAttribute('aria-disabled', 'true');

		expect(fireEvent.keyDown(link, { key: 'Enter' })).toBe(false);
		expect(fireEvent.click(link)).toBe(false);
		await fixture.whenStable();
		expect(fixture.componentInstance.page()).toBe(1);

		fixture.componentInstance.disabled.set(false);
		await fixture.whenStable();
		expect(fireEvent.keyDown(link, { key: 'Enter' })).toBe(true);
		expect(fireEvent.click(link)).toBe(true);
		await fixture.whenStable();
		expect(fixture.componentInstance.page()).toBe(3);
	});
});
