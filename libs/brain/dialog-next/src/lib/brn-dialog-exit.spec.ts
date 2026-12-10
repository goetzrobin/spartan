import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { itemAt } from '@spartan-ng/brain/testing';
import { BrnTooltipImports } from '@spartan-ng/brain/tooltip-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, BrnDialogService } from '../index';
import { backdrops, find, get, settle, wait } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="open" (click)="open.set(true)">Open externally</button>
		<div brnDialog [open]="open()" (openChange)="open.set($event)" (openChangeComplete)="completed.push($event)">
			<div
				brnDialogContent
				*brnDialogPortal
				data-testid="popup"
				[class]="'animated animation-' + variant()"
				style="position: fixed; top: 20px; left: 20px"
			>
				Dialog
			</div>
		</div>
	`,
})
class RestartedEnterHost {
	public readonly open = signal(false);
	public readonly variant = signal<'a' | 'b'>('a');
	public readonly completed: boolean[] = [];
}

@Component({
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<p data-testid="plain">Plain</p>
	`,
})
class Plain {}

@Component({
	imports: [BrnDialogImports, BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog>
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 200px; left: 200px">
				<span brnTooltip>
					<button brnTooltipTrigger [delay]="0" data-testid="tooltip-trigger">Hover</button>
					<span brnTooltipContent *brnTooltipPortal data-testid="tooltip">Tip</span>
				</span>
			</div>
		</div>
	`,
})
class TooltipHost {}

describe('BrnDialog while it animates', () => {
	let style: HTMLStyleElement;

	beforeEach(() => {
		style = document.createElement('style');
		style.textContent = `
			@keyframes brn-test-enter-a { from { opacity: 0; } }
			@keyframes brn-test-enter-b { from { opacity: 0; } }
			@keyframes brn-test-exit { from { opacity: 1; } to { opacity: 0; } }
			.animated.animation-a[data-open] { animation: brn-test-enter-a 150ms linear !important; }
			.animated.animation-b[data-open] { animation: brn-test-enter-b 300ms linear !important; }
			.exit-short[data-closed] { animation: brn-test-exit 50ms linear !important; }
			.exit-long[data-closed] { animation: brn-test-exit 400ms linear !important; }
		`;
		document.head.append(style);
	});

	afterEach(() => {
		style.remove();
		TestBed.resetTestingModule();
		document.querySelectorAll('[data-brn-dialog-host]').forEach((host) => host.remove());
	});

	it('waits for an enter animation that was swapped for another while it ran [dlg-34]', async () => {
		const fixture = TestBed.createComponent(RestartedEnterHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		await userEvent.click(get('open'));
		fixture.detectChanges();
		await wait(30);
		expect(get('popup').getAnimations().length).not.toBe(0);

		host.variant.set('b');
		fixture.detectChanges();
		await Promise.resolve();
		expect(host.completed).toEqual([]);
		await wait(200);
		expect(host.completed).toEqual([]);

		await wait(250);
		await settle(fixture);
		expect(host.completed).toEqual([true]);
		fixture.destroy();
	});

	it('keeps a closing dialog usable while a dialog above it finishes closing first [ngdlg-71]', async () => {
		const service = TestBed.inject(BrnDialogService);
		const first = service.open(Plain);
		await settle();
		const second = service.open(Plain, { contentClass: 'exit-long' });
		await settle();
		const third = service.open(Plain, { contentClass: 'exit-short' });
		await settle();
		const secondElement = itemAt(
			document.querySelectorAll<HTMLElement>('[role="dialog"]'),
			1,
			`querySelectorAll('[role="dialog"]')`,
		);

		second.close();
		third.close();
		await wait(150);
		await settle();
		expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(2);
		expect(secondElement.isConnected).toBe(true);
		expect(secondElement.closest('[inert]')).toBeNull();
		expect(secondElement.closest('[aria-hidden="true"]')).toBeNull();

		await wait(400);
		await settle();
		expect(secondElement.isConnected).toBe(false);
		first.close();
		await settle();
	});

	it('keeps a non-modal dialog over a modal one usable while it animates out and another opens [ngdlg-92]', async () => {
		const service = TestBed.inject(BrnDialogService);
		service.open(Plain);
		await settle();
		const drawer = service.open(Plain, { modal: false, contentClass: 'exit-long' });
		await settle();
		const drawerElement = itemAt(
			document.querySelectorAll<HTMLElement>('[role="dialog"]'),
			1,
			`querySelectorAll('[role="dialog"]')`,
		);

		drawer.close();
		service.open(Plain, { modal: false });
		await settle();
		expect(drawerElement.isConnected).toBe(true);
		expect(drawerElement.hasAttribute('data-closed')).toBe(true);
		expect(drawerElement.closest('[inert]')).toBeNull();
		service.closeAll();
		await wait(450);
		await settle();
	});

	it('keeps a non-modal dialog between two modal ones out of reach while it animates out and another opens [ngdlg-93]', async () => {
		const service = TestBed.inject(BrnDialogService);
		service.open(Plain);
		await settle();
		const drawer = service.open(Plain, { modal: false, contentClass: 'exit-long' });
		await settle();
		const drawerElement = itemAt(
			document.querySelectorAll<HTMLElement>('[role="dialog"]'),
			1,
			`querySelectorAll('[role="dialog"]')`,
		);
		service.open(Plain);
		await settle();
		expect(drawerElement.closest('[inert]')).not.toBeNull();

		drawer.close();
		service.open(Plain);
		await settle();
		expect(drawerElement.isConnected).toBe(true);
		expect(drawerElement.hasAttribute('data-closed')).toBe(true);
		expect(drawerElement.closest('[inert]')).not.toBeNull();
		service.closeAll();
		await wait(450);
		await settle();
	});

	it('closes on a backdrop press while only a tooltip is open in it [ngdlg-115]', async () => {
		const fixture = TestBed.createComponent(TooltipHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		await userEvent.hover(get('tooltip-trigger'));
		await wait(50);
		await settle(fixture);
		expect(get('tooltip')).not.toBeNull();

		await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'), { position: { x: 5, y: 5 } });
		await settle(fixture);
		expect(find('dialog')).toBeNull();
		fixture.destroy();
	});

	it('holds the last exit keyframe until the closed dialog is removed [old-dlg-12]', async () => {
		const service = TestBed.inject(BrnDialogService);
		const ref = service.open(Plain, { contentClass: 'exit-long' });
		await settle();
		const content = document.querySelector<HTMLElement>('[role="dialog"]');
		expect(content?.style.animationFillMode).toBe('');

		ref.close();
		await settle();
		expect(content?.hasAttribute('data-closed')).toBe(true);
		const exits = content?.getAnimations() ?? [];
		expect(exits.length).toBeGreaterThan(0);
		expect(content?.isConnected).toBe(true);
		expect(content?.style.animationFillMode).toBe('forwards');

		await Promise.all(exits.map((animation) => animation.finished));
		await settle();
		expect(content?.isConnected).toBe(false);
	});
});
