import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, find, get, settle, until, wait } from './brn-select-testing.test';

@Component({
	imports: [BrnPopoverImports, BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 200px 100px; min-height: 600px">
			<div brnPopover [defaultOpen]="defaultOpen()" [modal]="modal()">
				<button brnPopoverTrigger data-testid="popover-trigger">Open popover</button>
				<div brnPopoverPopup *brnPopoverPortal data-testid="popover-popup" style="padding: 16px">
					<button type="button" data-testid="select-opener" (click)="selectOpen.set(true)">
						Open select programmatically
					</button>
					<div
						brnSelect
						[defaultValue]="initial()"
						[modal]="selectModal()"
						[sideOffset]="8"
						[open]="selectOpen()"
						(openChange)="selectChanged($event)"
					>
						<button brnSelectTrigger data-testid="select-trigger">
							<brn-select-value placeholder="Pick one" />
						</button>
						<div brnSelectPopup *brnSelectPortal data-testid="select-popup">
							<div brnSelectScrollUpArrow></div>
							<div brnSelectList>
								<div brnSelectItem value="gala" data-testid="gala"><span brnSelectItemText>Gala</span></div>
								<div brnSelectItem value="fuji" data-testid="fuji"><span brnSelectItemText>Fuji</span></div>
								<div brnSelectItem value="honeycrisp"><span brnSelectItemText>Honeycrisp</span></div>
							</div>
							<div brnSelectScrollDownArrow></div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class SelectInPopoverHost {
	public readonly defaultOpen = signal(true);
	public readonly modal = signal(false);
	public readonly selectModal = signal(true);
	public readonly initial = signal<string | null>('gala');
	public readonly selectOpen = signal<boolean | undefined>(undefined);

	public selectChanged(open: boolean): void {
		if (this.selectOpen() !== undefined) this.selectOpen.set(open);
	}
}

function mouse(type: string, target: Element, buttons: number): void {
	target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, buttons }));
}

function pointer(type: string, target: Element, buttons: number): void {
	target.dispatchEvent(
		new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'mouse', button: 0, buttons }),
	);
}

function press(target: Element): void {
	pointer('pointerdown', target, 1);
	mouse('mousedown', target, 1);
}

function release(target: Element): void {
	pointer('pointerup', target, 0);
	mouse('mouseup', target, 0);
}

async function heldPress(target: Element): Promise<void> {
	press(target);
	await wait(50);
	release(target);
	mouse('click', target, 0);
}

async function render(setup: (host: SelectInPopoverHost) => void): Promise<ComponentFixture<SelectInPopoverHost>> {
	const fixture = TestBed.createComponent(SelectInPopoverHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function listClosed(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(accessible('listbox')).toBe(null);
	});
}

async function aligned(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(get('select-popup').closest('[data-brn-popover-positioner]')?.getAttribute('data-side')).toBe('none');
	});
}

async function dragFromTriggerToSelectedItem(fixture: ComponentFixture<unknown>): Promise<void> {
	press(get('select-trigger'));
	await aligned(fixture);
	release(get('gala'));
	await settle(fixture);
	expect(accessible('listbox')).not.toBe(null);
}

describe('<Select.Root /> select inside popover', () => {
	it('dismisses the popover with one outside press after reopening an aligned select [sel-234]', async () => {
		const fixture = await render(() => undefined);
		await until(fixture, () => {
			expect(find('popover-popup')).not.toBe(null);
		});

		await dragFromTriggerToSelectedItem(fixture);
		await userEvent.click(get('fuji'));
		await listClosed(fixture);
		expect(find('popover-popup')).not.toBe(null);

		await heldPress(document.body);

		await until(fixture, () => {
			expect(find('popover-popup')).toBe(null);
		});
	});

	it('dismisses the popover after reopening a selected aligned select [sel-235]', async () => {
		const fixture = await render((host) => {
			host.defaultOpen.set(false);
			host.initial.set(null);
		});
		await userEvent.click(get('popover-trigger'));
		await until(fixture, () => {
			expect(find('popover-popup')).not.toBe(null);
		});

		await userEvent.click(get('select-trigger'));
		await aligned(fixture);
		await userEvent.click(get('gala'));
		await listClosed(fixture);

		await dragFromTriggerToSelectedItem(fixture);
		await userEvent.click(get('fuji'));
		await listClosed(fixture);

		await heldPress(document.body);

		await until(fixture, () => {
			expect(find('popover-popup')).toBe(null);
		});
	});

	it('keeps a modal popover open when choosing a non-modal aligned select item [sel-236]', async () => {
		const fixture = await render((host) => {
			host.modal.set(true);
			host.selectModal.set(false);
			host.initial.set(null);
		});
		await until(fixture, () => {
			expect(find('popover-popup')).not.toBe(null);
		});

		await userEvent.click(get('select-trigger'));
		await aligned(fixture);
		await userEvent.click(get('fuji'));

		await listClosed(fixture);
		expect(find('popover-popup')).not.toBe(null);
		expect(get('select-trigger').textContent).toContain('fuji');
	});

	it('does not bubble Escape from a non-modal select to the popover [sel-237]', async () => {
		const fixture = await render((host) => {
			host.selectModal.set(false);
			host.initial.set(null);
		});
		await until(fixture, () => {
			expect(find('popover-popup')).not.toBe(null);
		});

		await userEvent.click(get('select-trigger'));
		await until(fixture, () => {
			expect(accessible('listbox')).not.toBe(null);
		});
		await userEvent.keyboard('{Escape}');

		await listClosed(fixture);
		await settle(fixture, 50);
		expect(find('popover-popup')).not.toBe(null);
	});

	it('returns focus to the opener when a select is opened programmatically inside a popover [sel-238]', async () => {
		const fixture = await render((host) => {
			host.selectOpen.set(false);
			host.initial.set(null);
		});
		await until(fixture, () => {
			expect(find('popover-popup')).not.toBe(null);
		});
		const opener = get('select-opener');

		await userEvent.click(opener);
		await until(fixture, () => {
			expect(accessible('listbox')).not.toBe(null);
		});
		await userEvent.click(get('fuji'));

		await listClosed(fixture);
		await until(fixture, () => {
			expect(document.activeElement).toBe(opener);
		});
		expect(find('popover-popup')).not.toBe(null);
	});
});
