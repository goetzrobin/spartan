import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import { find, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">Outside</button>
		<div brnPopover [modal]="false">
			<button
				brnPopoverTrigger
				[openOnHover]="hover()"
				[delay]="0"
				[closeDelay]="0"
				data-testid="parent-trigger"
				style="margin-left: 200px"
			>
				Parent
			</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="parent">
				<div brnPopover [modal]="false" [keepMounted]="kept()">
					<button brnPopoverTrigger [openOnHover]="hover()" [delay]="0" [closeDelay]="0" data-testid="child-trigger">
						Child
					</button>
					<div brnPopoverPopup *brnPopoverPortal data-testid="child">Child</div>
				</div>
			</div>
		</div>
	`,
})
class NestedKeptHost {
	public readonly hover = signal(false);
	public readonly kept = signal(true);
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" defaultOpen>
			<button brnPopoverTrigger>Parent</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="parent">
				<button data-testid="inside-parent">Inside parent</button>
				<div brnPopover [modal]="false" [open]="childOpen()">
					<button brnPopoverTrigger>Child</button>
					@if (childPortal()) {
						<div brnPopoverPopup *brnPopoverPortal data-testid="child">Child</div>
					}
				</div>
			</div>
		</div>
	`,
})
class RemovedPortalHost {
	public readonly childOpen = signal(true);
	public readonly childPortal = signal(true);
}

const shown = (id: string) => find(id)?.checkVisibility() === true;

function pointer(target: Element, type: string, relatedTarget: Element = document.body): void {
	target.dispatchEvent(
		new PointerEvent(type, { pointerType: 'mouse', bubbles: type === 'pointermove', relatedTarget }),
	);
}

function hover(target: Element): void {
	pointer(target, 'pointerenter');
	pointer(target, 'pointermove');
}

describe.each(brnChangeDetectionModes)('BrnPopover popup tree membership (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	describe('a popover nested in another', () => {
		let fixture: ComponentFixture<NestedKeptHost>;
		let host: NestedKeptHost;

		beforeEach(async () => {
			fixture = TestBed.createComponent(NestedKeptHost);
			host = fixture.componentInstance;
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		async function openParentByHover(): Promise<void> {
			host.hover.set(true);
			await settle(fixture);
			hover(get('parent-trigger'));
			await until(fixture, () => shown('parent'));
			pointer(get('parent-trigger'), 'pointerleave', get('parent'));
			pointer(get('parent'), 'pointerenter');
		}

		it('closes a hover-opened popover on leave while a kept-mounted popover nested in it is closed [root-106]', async () => {
			await openParentByHover();
			expect(find('child')).not.toBeNull();
			expect(shown('child')).toBe(false);

			pointer(get('parent'), 'pointerleave');

			await until(fixture, () => find('parent') === null);
		});

		it('closes on Escape and on an outside press while a kept-mounted popover nested in it is closed [root-108]', async () => {
			await userEvent.click(get('parent-trigger'));
			await until(fixture, () => shown('parent'));
			expect(find('child')).not.toBeNull();
			expect(shown('child')).toBe(false);

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => find('parent') === null);

			await userEvent.click(get('parent-trigger'));
			await until(fixture, () => shown('parent'));
			await userEvent.click(get('outside'));
			await until(fixture, () => find('parent') === null);
		});

		it('keeps a hover-opened popover open when the pointer leaves it for an open popover nested in it [root-110]', async () => {
			host.kept.set(false);
			await openParentByHover();
			hover(get('child-trigger'));
			await until(fixture, () => shown('child'));
			expect(shown('parent')).toBe(true);

			pointer(get('child-trigger'), 'pointerleave', get('child'));
			pointer(get('parent'), 'pointerleave', get('child'));
			pointer(get('child'), 'pointerenter');
			await settle(fixture);

			expect(shown('parent')).toBe(true);
			expect(shown('child')).toBe(true);
		});
	});

	it('closes on Escape after a nested popover closes once its portal unmounted while open [root-107]', async () => {
		const fixture = TestBed.createComponent(RemovedPortalHost);
		await until(fixture, () => shown('child'));

		fixture.componentInstance.childPortal.set(false);
		await settle(fixture);
		fixture.componentInstance.childOpen.set(false);
		await settle(fixture);
		get('inside-parent').focus();
		await userEvent.keyboard('{Escape}');

		await until(fixture, () => find('parent') === null);
		fixture.destroy();
	});
});
