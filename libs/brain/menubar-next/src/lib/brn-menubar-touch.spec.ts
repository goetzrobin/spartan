import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenubarImports } from '../index';
import { find, focused, get, settle } from './brn-menubar-testing';

const MENU = 'display: block; background: white; border: 1px solid black';

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenubar style="display: flex; gap: 8px; width: max-content; margin: 60px 200px">
			<div brnMenubarMenu [keepMounted]="keepMounted()">
				<button brnMenubarTrigger data-testid="file">File</button>
				<div
					brnMenuContent
					*brnMenuPortal
					data-testid="file-menu"
					style="${MENU}; box-sizing: border-box"
					[style.width]="fileWidth()"
				>
					<div brnMenuItem>Open</div>
				</div>
			</div>
			<div brnMenubarMenu>
				<button brnMenubarTrigger data-testid="edit">Edit</button>
				<div brnMenuContent *brnMenuPortal data-testid="edit-menu" style="${MENU}; width: 240px">
					<div brnMenuItem>Copy</div>
				</div>
			</div>
		</div>
	`,
})
class Host {
	public readonly keepMounted = signal(false);
	public readonly fileWidth = signal('100vw');
}

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside" style="margin: 200px 0 0 200px">Outside</button>
		<div brnMenubar>
			<div brnMenubarMenu [modal]="false" [open]="open()" (openChange)="open.set($event)" [keepMounted]="true">
				<div brnMenuContent *brnMenuPortal data-testid="triggerless-menu" style="${MENU}">
					<div brnMenuItem>Item</div>
				</div>
			</div>
		</div>
	`,
})
class Triggerless {
	public readonly open = signal(true);
}

function locked(): boolean {
	return document.documentElement.style.overflow === 'hidden';
}

async function touchPress(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const element = get(id);
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
	element.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

describe('BrnMenubar with touch', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ name: 'unmounted while closed', keepMounted: false },
		{ name: 'kept mounted while closed', keepMounted: true },
	])(
		'locks page scroll when a touch-opened menu $name is at most 20px narrower than the viewport [mb-26]',
		async ({ keepMounted }) => {
			host.keepMounted.set(keepMounted);
			host.fileWidth.set('calc(100vw - 20px)');
			await settle(fixture);

			await touchPress(fixture, 'file');
			expect(get('file-menu').hasAttribute('data-open')).toBe(true);
			expect(locked()).toBe(true);
		},
	);

	it('does not lock page scroll when a touch-opened menu is narrower than the viewport [mb-27]', async () => {
		host.fileWidth.set('240px');
		await settle(fixture);

		await touchPress(fixture, 'file');
		expect(get('file-menu').hasAttribute('data-open')).toBe(true);
		expect(locked()).toBe(false);
	});

	it('does not lock page scroll when a touch-opened menu is more than 20px narrower than the viewport', async () => {
		host.fileWidth.set('calc(100vw - 21px)');
		await settle(fixture);

		await touchPress(fixture, 'file');
		expect(get('file-menu').hasAttribute('data-open')).toBe(true);
		expect(locked()).toBe(false);
	});

	it('updates the scroll lock when a touch hands over from a wide menu to a narrow one [mb-28]', async () => {
		await touchPress(fixture, 'file');
		expect(locked()).toBe(true);

		await touchPress(fixture, 'edit');
		expect(get('edit-menu').hasAttribute('data-open')).toBe(true);
		expect(find('file-menu')).toBeNull();
		expect(locked()).toBe(false);
	});
});

describe('BrnMenubar menu without a trigger', () => {
	it('closes on a press outside and leaves focus on what was pressed [mb-5]', async () => {
		const fixture = TestBed.createComponent(Triggerless);
		await settle(fixture);
		expect(get('triggerless-menu').hasAttribute('data-open')).toBe(true);

		await userEvent.click(get('outside'));
		await settle(fixture);
		expect(get('triggerless-menu').hasAttribute('data-open')).toBe(false);
		expect(focused()).toBe('outside');
		fixture.destroy();
	});
});
