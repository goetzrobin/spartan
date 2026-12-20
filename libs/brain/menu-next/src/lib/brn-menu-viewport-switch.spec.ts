import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { createBrnMenuHandle } from './brn-menu-handle';

interface SwitchHost {
	readonly changes: boolean[];
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu #menu="brnMenu" [handle]="handle" [modal]="false" (openChange)="changes.push($event)">
			<button brnMenuTrigger payload="1" id="trigger-1" style="position: fixed; top: 10px; left: 10px">One</button>
			<button brnMenuTrigger payload="2" id="trigger-2" style="position: fixed; top: 10px; left: 300px">Two</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuViewport>
					<span *brnMenuViewportContent data-testid="content">{{ menu.payload() }}</span>
				</div>
			</div>
		</div>
	`,
})
class ContainedHost implements SwitchHost {
	public readonly handle = createBrnMenuHandle<string>();
	public readonly changes: boolean[] = [];
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnMenuTrigger [handle]="handle" payload="1" id="trigger-1" style="position: fixed; top: 10px; left: 10px">
			One
		</button>
		<button brnMenuTrigger [handle]="handle" payload="2" id="trigger-2" style="position: fixed; top: 10px; left: 300px">
			Two
		</button>
		<div brnMenu #menu="brnMenu" [handle]="handle" [modal]="false" (openChange)="changes.push($event)">
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuViewport>
					<span *brnMenuViewportContent data-testid="content">{{ menu.payload() }}</span>
				</div>
			</div>
		</div>
	`,
})
class DetachedHost implements SwitchHost {
	public readonly handle = createBrnMenuHandle<string>();
	public readonly changes: boolean[] = [];
}

const MORPH_STYLE = `
	[data-transitioning] [data-previous] { animation: brn-switch-out 0.2s linear forwards !important; }
	[data-transitioning] [data-current] { animation: brn-switch-in 0.2s linear !important; }
	@keyframes brn-switch-out { to { opacity: 0; } }
	@keyframes brn-switch-in { from { opacity: 0; } }
`;

const popup = () => document.querySelector<HTMLElement>('[data-testid="popup"]');
const currentText = () => document.querySelector('[data-current] [data-testid="content"]')?.textContent?.trim();

async function frames(fixture: ComponentFixture<unknown>, count = 3): Promise<void> {
	for (let pass = 0; pass < count; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const element = document.getElementById(id);
	element?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await frames(fixture, 1);
}

async function waitForContent(fixture: ComponentFixture<unknown>, text: string): Promise<void> {
	await vi.waitFor(
		async () => {
			await frames(fixture, 1);
			expect(currentText()).toBe(text);
		},
		{ timeout: 3000, interval: 10 },
	);
}

describe('BrnMenu switching triggers with a viewport', () => {
	const style = document.createElement('style');

	beforeAll(() => {
		style.textContent = MORPH_STYLE;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	it.each([
		{ mode: 'contained', host: ContainedHost as Type<SwitchHost> },
		{ mode: 'detached', host: DetachedHost as Type<SwitchHost> },
	])(
		'does not leave an inline scale style on the popup after switching $mode triggers [menu-651]',
		async ({ host }) => {
			const fixture = TestBed.createComponent(host);
			await frames(fixture);

			await press(fixture, 'trigger-1');
			await waitForContent(fixture, '1');

			await press(fixture, 'trigger-2');
			expect(popup()?.style.scale).toBe('');
			await waitForContent(fixture, '2');
			await vi.waitFor(
				async () => {
					await frames(fixture, 1);
					expect(document.querySelector('[data-previous]')).toBeNull();
				},
				{ timeout: 3000, interval: 10 },
			);

			expect(fixture.componentInstance.changes.length).toBeGreaterThan(0);
			expect(fixture.componentInstance.changes).not.toContain(false);
			expect(popup()?.style.scale).toBe('');
			fixture.destroy();
		},
	);
});
