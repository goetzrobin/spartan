import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { itemAt } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports } from '../index';
import { backdrops, find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [open]="open()" (openChangeDetails)="request($event)">
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="content" style="position: fixed; top: 100px; left: 100px">
				<button brnDialogClose>Close</button>
			</div>
		</div>
	`,
})
class GuardHost {
	public readonly open = signal(false);
	public readonly asked: string[] = [];
	public answer: (allow: boolean) => void = () => undefined;

	protected request(details: BrnPopoverChangeDetails): void {
		if (details.open) {
			this.open.set(true);
			return;
		}
		this.asked.push(details.reason);
		details.cancel();
		void new Promise<boolean>((resolve) => {
			this.answer = resolve;
		}).then((allow) => {
			if (allow) this.open.set(false);
		});
	}
}

describe('BrnDialog with a close guard that answers later', () => {
	async function pressOutside(): Promise<GuardHost> {
		const fixture = TestBed.createComponent(GuardHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'), { position: { x: 5, y: 5 } });
		await settle(fixture);
		expect(fixture.componentInstance.asked).toEqual(['outside-press']);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		return fixture.componentInstance;
	}

	it('stays open when the guard of a press outside answers no [ngdlg-29]', async () => {
		const host = await pressOutside();
		host.answer(false);
		await settle();
		expect(get('content').hasAttribute('data-open')).toBe(true);
	});

	it('closes when the guard of a press outside answers yes [ngdlg-30]', async () => {
		const host = await pressOutside();
		host.answer(true);
		await settle();
		await settle();
		expect(find('content')).toBeNull();
	});
});
