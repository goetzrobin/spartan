import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { cdp } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, get, settle, until, wait } from './brn-select-testing.test';

@Component({
	imports: [BrnPopoverImports, BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 100px">
			<div brnPopover (openChange)="popoverChanges.push($event)">
				<button brnPopoverTrigger data-testid="popover-trigger">Open</button>
				<div brnPopoverPopup *brnPopoverPortal data-testid="popover-popup" style="padding: 16px">
					<div
						brnSelect
						[multiple]="multiple()"
						[modal]="modal()"
						[alignItemWithTrigger]="false"
						(valueChange)="changes.push($event)"
					>
						<button brnSelectTrigger data-testid="select-trigger">Fruit</button>
						<div brnSelectPopup *brnSelectPortal>
							<div brnSelectItem value="gala" data-testid="gala">Gala</div>
							<div brnSelectItem value="fuji" data-testid="fuji">Fuji</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class DragHost {
	public readonly multiple = signal(false);
	public readonly modal = signal(true);
	public readonly changes: unknown[] = [];
	public readonly popoverChanges: boolean[] = [];
}

type MouseType = 'mouseMoved' | 'mousePressed' | 'mouseReleased';

async function mouse(type: MouseType, element: Element, held: boolean): Promise<void> {
	const frame = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0, width: window.innerWidth };
	const scale = window.innerWidth > 0 ? frame.width / window.innerWidth : 1;
	const rect = element.getBoundingClientRect();
	await cdp().send('Input.dispatchMouseEvent', {
		type,
		x: frame.left + (rect.left + rect.width / 2) * scale,
		y: frame.top + (rect.top + rect.height / 2) * scale,
		button: type === 'mouseMoved' && !held ? 'none' : 'left',
		buttons: held ? 1 : 0,
		clickCount: 1,
	});
}

async function click(element: Element): Promise<void> {
	await mouse('mouseMoved', element, false);
	await mouse('mousePressed', element, true);
	await mouse('mouseReleased', element, false);
}

async function dragToFuji(fixture: ComponentFixture<DragHost>): Promise<void> {
	await click(get('popover-trigger'));
	await until(fixture, () => expect(get('popover-popup').checkVisibility()).toBe(true));
	await mouse('mouseMoved', get('select-trigger'), false);
	await mouse('mousePressed', get('select-trigger'), true);
	await until(fixture, () => expect(accessible('listbox')).not.toBeNull());
	await wait(450);
	await mouse('mouseMoved', get('gala'), true);
	await mouse('mouseMoved', get('fuji'), true);
	await mouse('mouseReleased', get('fuji'), false);
	await wait(50);
	await settle(fixture);
}

describe('a real drag to select inside a popover', () => {
	it.each([
		{ multiple: true, modal: true },
		{ multiple: true, modal: false },
		{ multiple: false, modal: true },
		{ multiple: false, modal: false },
	])('selects and leaves the popover open (multiple $multiple, modal $modal)', async ({ multiple, modal }) => {
		const fixture = TestBed.createComponent(DragHost);
		fixture.componentInstance.multiple.set(multiple);
		fixture.componentInstance.modal.set(modal);
		await settle(fixture);

		await dragToFuji(fixture);

		expect(fixture.componentInstance.changes).toEqual([multiple ? ['fuji'] : 'fuji']);
		expect(fixture.componentInstance.popoverChanges).toEqual([true]);
		expect(get('popover-popup').checkVisibility()).toBe(true);
		fixture.destroy();
	});
});
