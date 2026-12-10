import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, createBrnDialogHandle } from '../index';
import { backdrops, brnDialogChangeDetectionModes, find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog defaultOpen>
			<div brnDialogContent *brnDialogPortal data-testid="parent" style="position: fixed; top: 20px; left: 20px">
				<button brnDialogTrigger [handle]="child" data-testid="open-child">Open child</button>
				<div brnDialog [handle]="child">
					<div brnDialogContent *brnDialogPortal data-testid="child" style="position: fixed; top: 80px; left: 80px">
						<button brnDialogClose data-testid="close-child">Close child</button>
					</div>
				</div>
			</div>
		</div>
	`,
})
class ChildHandleHost {
	public readonly child = createBrnDialogHandle();
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [handle]="help">
			<div brnDialogContent *brnDialogPortal data-testid="help" style="position: fixed; top: 20px; left: 20px">
				Help
			</div>
			<div brnDialog [handle]="section">
				<div brnDialogContent *brnDialogPortal data-testid="section" style="position: fixed; top: 80px; left: 80px">
					Section
				</div>
			</div>
		</div>
	`,
})
class HelpSectionHost {
	public readonly help = createBrnDialogHandle();
	public readonly section = createBrnDialogHandle();
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog defaultOpen (openChangeDetails)="parentChanges.push($event)">
			<div brnDialogContent *brnDialogPortal data-testid="parent" style="position: fixed; top: 20px; left: 20px">
				<div brnDialog defaultOpen>
					<div brnDialogContent *brnDialogPortal data-testid="nested" style="position: fixed; top: 80px; left: 80px">
						Nested
					</div>
				</div>
				<div brnDialog [handle]="handle">
					<div brnDialogContent *brnDialogPortal data-testid="closed">Closed</div>
				</div>
			</div>
		</div>
	`,
})
class ClosedHandleHost {
	public readonly handle = createBrnDialogHandle();
	public readonly parentChanges: BrnPopoverChangeDetails[] = [];
}

function backdropOf(content: HTMLElement): HTMLElement {
	const backdrop = backdrops().find((element) => element.nextElementSibling?.contains(content) === true);
	if (backdrop === undefined) throw new Error('no backdrop in front of the content');
	return backdrop;
}

function pressStraightOn(target: HTMLElement): void {
	const init = { bubbles: true, composed: true, cancelable: true, button: 0 };
	target.dispatchEvent(new PointerEvent('pointerdown', { ...init, pointerType: 'mouse', isPrimary: true }));
	target.dispatchEvent(new MouseEvent('mousedown', { ...init, detail: 1 }));
	target.dispatchEvent(new PointerEvent('pointerup', { ...init, pointerType: 'mouse', isPrimary: true }));
	target.dispatchEvent(new MouseEvent('mouseup', { ...init, detail: 1 }));
	target.dispatchEvent(new MouseEvent('click', { ...init, detail: 1 }));
}

describe.each(brnDialogChangeDetectionModes)('BrnDialog nested state on handles (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('resets nested state recorded while open when a handle-backed dialog closes [dlg-64]', async () => {
		const fixture = TestBed.createComponent(HelpSectionHost);
		const { help, section } = fixture.componentInstance;
		await settle(fixture);

		help.open(null);
		await settle(fixture);
		section.open(null);
		await settle(fixture);
		expect(find('section')).not.toBeNull();
		expect(get('help').hasAttribute('data-nested-dialog-open')).toBe(true);

		help.close();
		await settle(fixture);
		await expect.poll(() => find('help')).toBeNull();
		expect(find('section')).not.toBeNull();

		help.open(null);
		await settle(fixture);
		expect(get('help').hasAttribute('data-nested-dialog-open')).toBe(false);
		expect(get('help').style.getPropertyValue('--nested-dialogs')).toBe('0');
		fixture.destroy();
	});

	it('keeps the parent nested state when a closed handle-backed nested dialog mounts [dlg-66]', async () => {
		const fixture = TestBed.createComponent(ClosedHandleHost);
		await settle(fixture);
		expect(find('nested')).not.toBeNull();
		expect(get('parent').hasAttribute('data-nested-dialog-open')).toBe(true);

		pressStraightOn(backdropOf(get('parent')));
		await settle(fixture);
		expect(fixture.componentInstance.parentChanges).toEqual([]);
		expect(find('parent')).not.toBeNull();
		expect(get('parent').hasAttribute('data-open')).toBe(true);
		fixture.destroy();
	});
});

describe('BrnDialog nested through a handle', () => {
	it('updates the parent each time a nested dialog on a handle opens and closes [dlg-65]', async () => {
		const fixture = TestBed.createComponent(ChildHandleHost);
		await settle(fixture);
		const parent = get('parent');

		for (let round = 0; round < 2; round++) {
			await userEvent.click(get('open-child'));
			await settle(fixture);
			expect(get('child')).not.toBeNull();
			expect(parent.hasAttribute('data-nested-dialog-open')).toBe(true);
			expect(parent.style.getPropertyValue('--nested-dialogs')).toBe('1');

			await userEvent.click(get('close-child'));
			await settle(fixture);
			expect(find('child')).toBeNull();
			expect(parent.hasAttribute('data-nested-dialog-open')).toBe(false);
			expect(parent.style.getPropertyValue('--nested-dialogs')).toBe('0');
		}
		fixture.destroy();
	});
});
