import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopover, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover style="margin: 40px">
			<button brnPopoverTrigger openOnHover [delay]="0" [closeDelay]="50" data-testid="trigger">Products</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup" style="padding: 8px; background: white">
				<button aria-haspopup="dialog" data-testid="opener"><span data-testid="opener-label">Open dialog</span></button>
				<button data-testid="plain">Plain</button>
				<div aria-haspopup="menu"><span data-testid="inert-text">Text in a has-popup box</span></div>
			</div>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class Host {
	public readonly popover = viewChild.required(BrnPopover);
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await new Promise<void>((resolve) => setTimeout(resolve, ms));
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(brnChangeDetectionModes)(
	'BrnPopover, a press inside a popup whose press keeps hover (%s)',
	(_mode, providers) => {
		let fixture: ComponentFixture<Host>;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			fixture = TestBed.createComponent(Host);
			await settle(fixture);
			fixture.componentInstance.popover().behavior.use({ popupPress: () => 'keeps-hover' });
			await userEvent.hover(get('trigger'));
			await settle(fixture, 20);
			expect(find('popup')).not.toBeNull();
		});

		afterEach(async () => {
			await userEvent.unhover(document.body);
			fixture.destroy();
		});

		async function pressThenLeave(id: string): Promise<void> {
			await userEvent.click(get(id));
			await settle(fixture);
			await userEvent.hover(get('after'));
			await settle(fixture, 150);
		}

		it('stays open after the pointer leaves, once a control that opens a popup was pressed inside it', async () => {
			await pressThenLeave('opener');
			expect(find('popup')).not.toBeNull();
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		});

		it('counts a press on the content of that control', async () => {
			await pressThenLeave('opener-label');
			expect(find('popup')).not.toBeNull();
		});

		it('closes after the pointer leaves when the press landed on a control that opens nothing', async () => {
			await pressThenLeave('plain');
			expect(find('popup')).toBeNull();
		});

		it('closes after the pointer leaves when the press landed on text that is not a control', async () => {
			await pressThenLeave('inert-text');
			expect(find('popup')).toBeNull();
		});

		it('closes after the pointer leaves when a later press inside lands on a control that opens nothing', async () => {
			await userEvent.click(get('opener'));
			await settle(fixture);
			await pressThenLeave('plain');
			expect(find('popup')).toBeNull();
		});
	},
);
