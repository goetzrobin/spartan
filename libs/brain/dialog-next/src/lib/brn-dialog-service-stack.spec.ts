import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { itemAt } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, BrnDialogService, BrnDialogTitle } from '../index';
import { backdrops, find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogTitle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<h2 brnDialogTitle>From the service</h2>
	`,
})
class ServiceContent {}

@Component({
	imports: [BrnDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog>
			<button brnDialogTrigger data-testid="open-lower">Open lower dialog</button>
			<div brnDialogContent *brnDialogPortal data-testid="lower" style="position: fixed; top: 20px; left: 20px">
				<h3 brnDialogTitle>Lower dialog</h3>
				<div brnDialog>
					<button brnDialogTrigger data-testid="open-top">Open top dialog</button>
					<div brnDialogContent *brnDialogPortal data-testid="top" style="position: fixed; top: 80px; left: 80px">
						<h3 brnDialogTitle>Top dialog</h3>
						<div brnPopover>
							<button brnPopoverTrigger data-testid="pick">Pick a fruit</button>
							<div
								brnPopoverContent
								*brnPopoverPortal
								data-testid="list"
								style="position: fixed; top: 160px; left: 80px"
							>
								<button>Apple</button>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class NestedHost {}

const dialogs = () => Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]'));

describe('BrnDialog stacked through the service', () => {
	afterEach(() => {
		TestBed.inject(BrnDialogService).closeAll();
	});

	it('gives a dialog opened through the service and a declared dialog different ids [old-dlg-5]', async () => {
		const fixture = TestBed.createComponent(NestedHost);
		await settle(fixture);
		await userEvent.click(get('open-lower'));
		await settle(fixture);
		TestBed.inject(BrnDialogService).open(ServiceContent, { modal: false });
		await settle(fixture);

		const [declared, opened] = dialogs();
		expect(declared?.getAttribute('data-testid')).toBe('lower');
		expect(opened?.hasAttribute('data-open')).toBe(true);
		const ids = [
			declared?.id,
			opened?.id,
			declared?.getAttribute('aria-labelledby'),
			opened?.getAttribute('aria-labelledby'),
		];
		expect(ids.every((id) => typeof id === 'string' && id.length > 0)).toBe(true);
		expect(new Set(ids).size).toBe(4);
		fixture.destroy();
	});

	it('closes only the top dialog when the backdrop of a stacked dialog is pressed [old-dlg-7]', async () => {
		const service = TestBed.inject(BrnDialogService);
		const below = service.open(ServiceContent);
		await settle();
		const above = service.open(ServiceContent);
		await settle();
		expect(backdrops()).toHaveLength(2);

		await userEvent.click(itemAt(backdrops(), 1, 'backdrops()'), { position: { x: 5, y: 5 } });
		await settle();

		expect(above.open()).toBe(false);
		expect(below.open()).toBe(true);
		expect(dialogs()).toHaveLength(1);
	});

	describe('with dialogs declared one inside the other', () => {
		let fixture: ComponentFixture<NestedHost>;

		beforeEach(async () => {
			fixture = TestBed.createComponent(NestedHost);
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it.each([false, true])(
			'keeps the lower dialog open after a press on the top backdrop, with a popup open in the top one: %s [old-dlg-8]',
			async (openPopup) => {
				await userEvent.click(get('open-lower'));
				await settle(fixture);
				await userEvent.click(get('open-top'));
				await settle(fixture);
				if (openPopup) {
					await userEvent.click(get('pick'));
					await settle(fixture);
					expect(find('list')).not.toBeNull();
				}

				await userEvent.click(itemAt(backdrops(), 1, 'backdrops()'), { position: { x: 5, y: 5 } });
				await settle(fixture);

				expect(find('top')).toBeNull();
				expect(find('list')).toBeNull();
				expect(get('lower').hasAttribute('data-open')).toBe(true);
				expect(backdrops()).toHaveLength(1);
			},
		);
	});
});
