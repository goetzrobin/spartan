import { ChangeDetectionStrategy, Component, getDebugNode, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type BrnPopoverChangeDetails, toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import { page, userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { BrnMenuStore } from './brn-menu-store';
import { find, focused, get, hover, settle, until } from './brn-menu-testing.test';

function pressWithScreenReader(target: Element): void {
	const pointerInit = { bubbles: true, pointerType: 'mouse', width: 1, height: 1, pressure: 0 };
	target.dispatchEvent(new PointerEvent('pointerdown', { ...pointerInit, detail: 0, buttons: 0 }));
	target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, detail: 0 }));
	target.dispatchEvent(new PointerEvent('pointerup', pointerInit));
	target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, detail: 0 }));
	target.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
}

function screenReaderMouseDown(target: Element): void {
	const init = { bubbles: true, pointerType: 'mouse', width: 1, height: 1, pressure: 0 };
	target.dispatchEvent(new PointerEvent('pointerdown', { ...init, detail: 0, buttons: 0 }));
	target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, detail: 0 }));
}

function tap(target: Element): void {
	target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
	target.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' }));
	target.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="parent-menu" style="min-width: 120px">
				<ng-container brnSubmenu (openChangeDetails)="details.push($event)">
					<div brnSubmenuTrigger [openOnHover]="hoverOpens()" [disabled]="disabled()" data-testid="more">
						More
						<span data-testid="icon">▸</span>
					</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu" style="min-width: 120px">
						<div brnMenuItem>Alpha</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class PressHost {
	public readonly details: BrnPopoverChangeDetails[] = [];
	public readonly hoverOpens = signal(true);
	public readonly disabled = signal(false);
}

describe('BrnSubmenuTrigger presses', () => {
	let fixture: ComponentFixture<PressHost>;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(PressHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('more')).not.toBeNull();
		});
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('does not close the submenu on the trailing click of a screen reader press with openOnHover off [menu-519]', async () => {
		fixture.componentInstance.hoverOpens.set(false);
		await settle(fixture);
		screenReaderMouseDown(get('more'));
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});
		get('more').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
		await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
		await settle(fixture);
		expect(find('submenu')).not.toBeNull();
	});

	it('opens on a screen reader press without waiting a frame [menu-520]', () => {
		screenReaderMouseDown(get('more'));
		fixture.detectChanges();
		expect(find('submenu')).not.toBeNull();
	});

	it('neither focuses nor opens a disabled submenu trigger on a screen reader press', async () => {
		fixture.componentInstance.disabled.set(true);
		await settle(fixture);
		screenReaderMouseDown(get('more'));
		fixture.detectChanges();
		expect(find('submenu')).toBeNull();
		expect(document.activeElement).not.toBe(get('more'));
	});

	it('ends a held screen reader press on a key, so the next keyboard click activates the trigger again', async () => {
		fixture.componentInstance.hoverOpens.set(false);
		await settle(fixture);
		screenReaderMouseDown(get('more'));
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});
		get('more').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Shift' }));
		get('more').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
		await until(fixture, () => {
			expect(find('submenu')).toBeNull();
		});
	});

	it('opens the submenu on Enter after a screen reader press whose click never came', async () => {
		fixture.componentInstance.hoverOpens.set(false);
		await settle(fixture);
		screenReaderMouseDown(get('more'));
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});
		await userEvent.keyboard('{ArrowLeft}');
		await until(fixture, () => {
			expect(find('submenu')).toBeNull();
		});
		expect(document.activeElement).toBe(get('more'));

		await userEvent.keyboard('{Enter}');

		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});
	});

	it('opens a submenu on a tap without giving its popup the focus, as a submenu popup takes no initial focus', async () => {
		get('more').focus();
		tap(get('more'));
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});
		await settle(fixture);
		expect(get('submenu').contains(document.activeElement)).toBe(false);
	});

	it('names the submenu trigger, not the pressed icon inside it, as the opener of a screen reader press [menu-521]', async () => {
		pressWithScreenReader(get('icon'));
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});
		const opened = fixture.componentInstance.details.find((change) => change.open);
		expect(opened?.triggerId).toBe(get('more').id);
	});

	it('ignores an ordinary mouse press with the default openOnHover [menu-522]', async () => {
		const more = get('more');
		const pointerInit = { bubbles: true, pointerType: 'mouse', width: 1, height: 1, pressure: 0 };
		more.dispatchEvent(new PointerEvent('pointerdown', { ...pointerInit, detail: 0, buttons: 1 }));
		more.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
		more.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
		await settle(fixture);

		expect(find('submenu')).toBeNull();
	});

	it('toggles the submenu on repeated screen reader activation with the default openOnHover [menu-518]', async () => {
		const settleFrames = async (): Promise<void> => {
			await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
		};
		pressWithScreenReader(get('more'));
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});
		await settleFrames();

		pressWithScreenReader(get('more'));
		await until(fixture, () => {
			expect(find('submenu')).toBeNull();
		});
		expect(find('parent-menu')).not.toBeNull();
		await settleFrames();

		pressWithScreenReader(get('more'));
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});
		await settleFrames();
		expect(find('parent-menu')).not.toBeNull();
	});

	it('keeps a submenu the pointer opened open, with focus on its trigger, when the trigger is clicked [ngmenu-291]', async () => {
		await userEvent.hover(get('more'));
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});

		await userEvent.click(get('more'));
		await settle(fixture);

		expect(find('submenu')).not.toBeNull();
		expect(focused()).toBe('more');
	});

	it('closes only the submenu on Escape after a click on a submenu the pointer opened [ngmenu-292]', async () => {
		await userEvent.hover(get('more'));
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});
		await userEvent.click(get('more'));
		await settle(fixture);

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(find('submenu')).toBeNull();
		});
		expect(find('parent-menu')).not.toBeNull();
		expect(focused()).toBe('more');
	});

	it.each([
		['Enter', '{Enter}'],
		['Space', ' '],
	])(
		'keeps a submenu that the pointer opened open when %s is pressed on its trigger [menu-525]',
		async (_name, key) => {
			hover(get('more'));
			await until(fixture, () => {
				expect(find('submenu')).not.toBeNull();
			});
			await until(fixture, () => {
				expect(focused()).toBe('more');
			});

			await userEvent.keyboard(key);
			await settle(fixture);

			expect(find('submenu')).not.toBeNull();
			expect(find('parent-menu')).not.toBeNull();
		},
	);
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #spot style="position: fixed; top: 40px; left: 300px; width: 10px; height: 10px"></div>
		<div brnMenu [defaultOpen]="true" [modal]="false" [anchor]="spot">
			<div brnMenuPopup *brnMenuPortal data-testid="parent-menu" style="min-width: 120px">
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="more">More</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu" style="min-width: 120px">
						<div brnMenuItem>Alpha</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class TouchHost {}

describe('BrnSubmenuTrigger with touch', () => {
	it('closes a submenu that a tap opened on a second tap and keeps its menu open [menu-526]', async () => {
		const fixture = TestBed.createComponent(TouchHost);
		await settle(fixture);
		tap(get('more'));
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});
		await settle(fixture);

		tap(get('more'));
		await until(fixture, () => {
			expect(find('submenu')).toBeNull();
		});
		expect(find('parent-menu')).not.toBeNull();
		fixture.destroy();
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true" [modal]="false">
			<button brnMenuTrigger>Open menu</button>
			<div brnMenuPopup *brnMenuPortal style="min-width: 120px">
				<div brnMenuItem>1</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="two" [id]="triggerId()">2</div>
					<div brnMenuPopup *brnMenuPortal style="min-width: 120px">
						<div brnMenuItem data-testid="two-one">2.1</div>
						<div brnMenuItem>2.2</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class OpenMenuHost {
	public readonly triggerId = signal<string | undefined>(undefined);
}

describe('BrnSubmenuTrigger in an open menu', () => {
	it('puts the submenu trigger in the tab order once ArrowRight opened its submenu [menu-533]', async () => {
		const fixture = TestBed.createComponent(OpenMenuHost);
		await settle(fixture);
		get('two').focus();
		await userEvent.keyboard('{ArrowRight}');
		await until(fixture, () => {
			expect(focused()).toBe('two-one');
		});
		expect(get('two').getAttribute('tabindex')).toBe('0');
		fixture.destroy();
	});

	it('moves the registration of the submenu trigger to its new id [menu-529]', async () => {
		const fixture = TestBed.createComponent(OpenMenuHost);
		fixture.componentInstance.triggerId.set('first');
		await settle(fixture);
		const trigger = get('two');
		const submenu = getDebugNode(trigger)?.injector.get(BrnMenuStore);
		if (submenu === undefined) throw new Error('no submenu state');
		expect(submenu.popover.parts.triggerElement(toBrnTriggerId('first'))).toBe(trigger);

		fixture.componentInstance.triggerId.set('second');
		await settle(fixture);

		expect(trigger.id).toBe('second');
		expect(submenu.popover.parts.triggerElement(toBrnTriggerId('first'))).toBeNull();
		expect(submenu.popover.parts.triggerElement(toBrnTriggerId('second'))).toBe(trigger);
		expect(submenu.popover.parts.triggerElements()).toEqual([trigger]);
		fixture.destroy();
	});
});
