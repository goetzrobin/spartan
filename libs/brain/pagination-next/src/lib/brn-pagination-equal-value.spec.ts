import { ChangeDetectionStrategy, Component } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnPagination } from './brn-pagination';
import { BrnPaginationButton } from './brn-pagination-button';

@Component({
	imports: [BrnPagination, BrnPaginationButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnPagination defaultPage="2" pageCount="3" (pageChange)="changes.push($event)">
			<button brnPaginationButton page="2">2</button>
			<button brnPaginationButton page="3">3</button>
		</nav>
	`,
})
class Host {
	public readonly changes: unknown[] = [];
}

describe('BrnPagination, a press on the current page', () => {
	it('announces nothing, as ng-primitives (state/src/index.ts:451)', async () => {
		const { fixture } = await render(Host);

		fireEvent.click(screen.getByRole('button', { name: '2' }));
		await fixture.whenStable();
		expect(fixture.componentInstance.changes).toEqual([]);

		fireEvent.click(screen.getByRole('button', { name: '3' }));
		await fixture.whenStable();
		expect(fixture.componentInstance.changes).toEqual([3]);
	});
});
