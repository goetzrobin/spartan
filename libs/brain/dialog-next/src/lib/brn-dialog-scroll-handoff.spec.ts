import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports } from '../index';
import { brnDialogChangeDetectionModes, find, get, settle, wait } from './brn-dialog-testing';

const EXTERNAL_UNLOCK_MS = 200;
const SAMPLE_GAP_MS = 140;
const SAMPLES = ['t0', 't120', 't260', 't400'];

interface ThirdPartyLocker {
	readonly name: string;
	lock(): () => void;
}

const lockers: ThirdPartyLocker[] = [
	{
		name: 'react-remove-scroll, via an attribute and a stylesheet',
		lock: () => {
			const style = document.createElement('style');
			style.textContent = 'body[data-scroll-locked]{overflow:hidden!important;}';
			document.head.appendChild(style);
			document.body.setAttribute('data-scroll-locked', '1');
			return () => {
				style.remove();
				document.body.removeAttribute('data-scroll-locked');
			};
		},
	},
	{
		name: 'silk-hq, via the <body> overflow shorthand',
		lock: () => {
			document.body.style.setProperty('overflow', 'hidden');
			return () => document.body.style.removeProperty('overflow');
		},
	},
	{
		name: 'Ariakit, via <html> overflow longhands',
		lock: () => {
			const { style } = document.documentElement;
			style.setProperty('scrollbar-gutter', 'stable');
			style.setProperty('overflow-x', 'hidden');
			style.setProperty('overflow-y', 'hidden');
			return () => {
				style.removeProperty('scrollbar-gutter');
				style.removeProperty('overflow-x');
				style.removeProperty('overflow-y');
			};
		},
	},
];

function isPageLocked(): boolean {
	const html = document.documentElement;
	const { overflow, overflowX, overflowY } = getComputedStyle(html);
	const htmlScrolls = /auto|scroll|overlay|hidden|clip/.test(overflow + overflowY + overflowX);
	return /hidden|clip/.test(getComputedStyle(htmlScrolls ? html : document.body).overflowY);
}

function hasOwnScrollLock(): boolean {
	return document.documentElement.style.overflowX === 'hidden';
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="open" (click)="openWithLock()">Open dialog</button>
		<div brnDialog [open]="open()" (openChange)="open.set($event)">
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 100px; left: 100px">
				<button brnDialogClose data-testid="close">Close dialog</button>
			</div>
		</div>
	`,
})
class HandoffHost {
	public readonly open = signal(false);
	public locker: ThirdPartyLocker | null = null;

	public openWithLock(): void {
		const unlock = this.locker?.lock();
		if (unlock !== undefined) setTimeout(unlock, EXTERNAL_UNLOCK_MS);
		this.open.set(true);
	}
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [defaultOpen]="true">
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 100px; left: 100px">
				<button brnDialogClose data-testid="close">Close dialog</button>
			</div>
		</div>
	`,
})
class DefaultOpenHost {}

describe.each(brnDialogChangeDetectionModes)('BrnDialog external scroll lock handoff (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	afterEach(() => {
		document.documentElement.removeAttribute('style');
		document.body.removeAttribute('style');
		document.body.removeAttribute('data-scroll-locked');
	});

	describe.each(lockers)('when a third-party overlay is still unlocking: $name', (locker) => {
		it('keeps the page locked until it takes over, and unlocks on close [dlg-48]', async () => {
			const fixture = TestBed.createComponent(HandoffHost);
			fixture.componentInstance.locker = locker;
			await settle(fixture);
			expect(`initial: ${isPageLocked()}`).toBe('initial: false');

			await userEvent.click(get('open'));
			await settle(fixture);
			expect(find('dialog')).not.toBeNull();

			for (const [index, at] of SAMPLES.entries()) {
				await wait(index === 0 ? 0 : SAMPLE_GAP_MS);
				expect(`${at}: ${isPageLocked()}`).toBe(`${at}: true`);
			}

			await userEvent.click(get('close'));
			await settle(fixture);
			await expect.poll(() => find('dialog')).toBeNull();
			await expect.poll(() => `after close: ${isPageLocked()}`).toBe('after close: false');
			fixture.destroy();
		});
	});

	it('locks immediately when an external <body> lock cannot affect the page [dlg-49]', async () => {
		document.documentElement.style.overflowY = 'scroll';
		document.body.style.overflowY = 'hidden';

		const fixture = TestBed.createComponent(DefaultOpenHost);
		await settle(fixture);
		await wait(0);

		expect(hasOwnScrollLock()).toBe(true);

		await userEvent.click(get('close'));
		await settle(fixture);
		await expect.poll(() => hasOwnScrollLock()).toBe(false);
		expect(document.documentElement.style.overflowY).toBe('scroll');
		fixture.destroy();
	});
});
