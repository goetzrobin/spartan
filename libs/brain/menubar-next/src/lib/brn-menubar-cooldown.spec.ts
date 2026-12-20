import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenubarImports, BrnMenubarTrigger, provideBrnMenubarConfig } from '../index';
import { find, get } from './brn-menubar-testing.test';

const MENU = 'display: block; min-width: 140px; background: white';

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenubar style="display: flex; gap: 8px; width: max-content; margin: 40px">
			<div brnMenubarMenu>
				<button brnMenubarTrigger [cooldown]="cooldown()" data-testid="file">File</button>
				<div brnMenuPopup *brnMenuPortal data-testid="file-menu" style="${MENU}">
					<div brnMenuItem>Open</div>
				</div>
			</div>
			<div brnMenubarMenu>
				<button brnMenubarTrigger [cooldown]="cooldown()" data-testid="edit">Edit</button>
				<div brnMenuPopup *brnMenuPortal data-testid="edit-menu" style="${MENU}">
					<div brnMenuItem>Undo</div>
				</div>
			</div>
		</div>
	`,
})
class Host {
	public readonly cooldown = signal<unknown>(300);
	public readonly trigger = viewChild.required(BrnMenubarTrigger);
}

const frame = () =>
	new Promise<void>((resolve) => {
		requestAnimationFrame(() => {
			resolve();
		});
	});

describe('BrnMenubar cooldown', () => {
	let fixture: ComponentFixture<Host>;

	async function settle(): Promise<void> {
		for (let pass = 0; pass < 3; pass++) {
			fixture.detectChanges();
			await fixture.whenStable();
			await frame();
		}
	}

	async function render(cooldown: unknown): Promise<void> {
		fixture = TestBed.createComponent(Host);
		fixture.componentInstance.cooldown.set(cooldown);
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		await settle();
	}

	async function openThenCloseFile(): Promise<void> {
		await userEvent.click(get('file'));
		await settle();
		await userEvent.keyboard('{Escape}');
		await settle();
		expect(find('file-menu')).toBe(null);
	}

	async function hoverEdit(): Promise<void> {
		await userEvent.hover(get('edit'));
		await settle();
	}

	afterEach(() => {
		vi.useRealTimers();
		fixture.destroy();
	});

	it('opens a hovered sibling at once just inside the window', async () => {
		await render(300);
		await openThenCloseFile();
		vi.advanceTimersByTime(299);
		await hoverEdit();
		expect(find('edit-menu')).not.toBe(null);
	});

	it('leaves a hovered sibling closed once the window has passed', async () => {
		await render(300);
		await openThenCloseFile();
		vi.advanceTimersByTime(300);
		await hoverEdit();
		expect(find('edit-menu')).toBe(null);
	});

	it.each([
		{ name: 'not set', cooldown: undefined },
		{ name: '0', cooldown: 0 },
		{ name: 'false', cooldown: false },
	])('leaves a hovered sibling closed when the cooldown is $name', async ({ cooldown }) => {
		await render(cooldown);
		await openThenCloseFile();
		await hoverEdit();
		expect(find('edit-menu')).toBe(null);
	});

	it('reads the cooldown from the config when the input is not set, and the input wins', async () => {
		TestBed.configureTestingModule({ providers: [provideBrnMenubarConfig({ cooldown: 250 })] });
		await render(undefined);
		expect(fixture.componentInstance.trigger().cooldownMs()).toBe(250);
		fixture.componentInstance.cooldown.set(false);
		await settle();
		expect(fixture.componentInstance.trigger().cooldownMs()).toBe(0);
		fixture.componentInstance.cooldown.set(40);
		await settle();
		expect(fixture.componentInstance.trigger().cooldownMs()).toBe(40);
	});

	it.each([-1, Number.NaN, true, 'soon'])('throws for the cooldown %s', async (cooldown) => {
		fixture = TestBed.createComponent(Host);
		fixture.componentInstance.cooldown.set(cooldown);
		expect(() => {
			fixture.detectChanges();
		}).toThrow(
			`BrnMenubar: cooldown must be false or 0 or more milliseconds, got "${String(cooldown)}". ` +
				'The cooldown is how long after one menu closes a hovered sibling trigger opens its menu at once. ' +
				'Fix: set `cooldown` to `0` or `false` to turn it off, or to a number of milliseconds.',
		);
	});
});
