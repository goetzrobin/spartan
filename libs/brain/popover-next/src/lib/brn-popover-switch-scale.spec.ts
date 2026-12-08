import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports, createBrnPopoverHandle } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

interface SwitchHost {
	readonly changes: boolean[];
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [handle]="handle" (openChange)="changes.push($event)">
			<button brnPopoverTrigger payload="1" id="trigger-1" style="position: fixed; top: 10px; left: 10px">One</button>
			<button brnPopoverTrigger payload="2" id="trigger-2" style="position: fixed; top: 10px; left: 300px">Two</button>
			<div brnPopoverContent *brnPopoverPortal="let ctx; handle: handle" data-testid="popup">
				<div brnPopoverViewport>
					<span *brnPopoverViewportContent data-testid="content">{{ ctx.payload }}</span>
				</div>
			</div>
		</div>
	`,
})
class ContainedHost implements SwitchHost {
	public readonly handle = createBrnPopoverHandle<string>();
	public readonly changes: boolean[] = [];
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button
			brnPopoverTrigger
			[handle]="handle"
			payload="1"
			id="trigger-1"
			style="position: fixed; top: 10px; left: 10px"
		>
			One
		</button>
		<button
			brnPopoverTrigger
			[handle]="handle"
			payload="2"
			id="trigger-2"
			style="position: fixed; top: 10px; left: 300px"
		>
			Two
		</button>
		<div brnPopover [handle]="handle" (openChange)="changes.push($event)">
			<div brnPopoverContent *brnPopoverPortal="let ctx; handle: handle" data-testid="popup">
				<div brnPopoverViewport>
					<span *brnPopoverViewportContent data-testid="content">{{ ctx.payload }}</span>
				</div>
			</div>
		</div>
	`,
})
class DetachedHost implements SwitchHost {
	public readonly handle = createBrnPopoverHandle<string>();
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

describe.each(brnChangeDetectionModes)('BrnPopover switching triggers with a viewport (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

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
		'does not leave an inline scale style on the popup after switching $mode triggers [detached-conformance-10]',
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
