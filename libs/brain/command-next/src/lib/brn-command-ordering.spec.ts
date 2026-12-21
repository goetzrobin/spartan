import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnFilterProgram } from '@spartan-ng/brain/filter-next';
import { BrnCommandImports } from '../index';
import { all, settle } from './brn-command-testing.test';

@Component({
	imports: [BrnCommandImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCommand>
			<input brnCommandInput />
			<div brnCommandList>
				@for (item of items(); track item) {
					<div brnCommandItem>{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class ManyItemsHost {
	public readonly items = signal(Array.from({ length: 50 }, (_, index) => `Item ${index}`));
}

describe('command: ordering the list', () => {
	it('orders the list once for all the items one render adds, in their DOM order', async () => {
		const ordered = vi.spyOn(BrnFilterProgram.prototype, 'itemsOrdered');
		const fixture = TestBed.createComponent(ManyItemsHost);
		await settle(fixture);

		expect(ordered).toHaveBeenCalledTimes(1);
		expect(ordered.mock.calls[0]?.[0]).toEqual(all('[brnCommandItem]').map((item) => item.id));

		fixture.componentInstance.items.update((items) => ['Item first', ...items, 'Item last']);
		await settle(fixture);

		expect(ordered).toHaveBeenCalledTimes(2);
		ordered.mockRestore();
	});
});
