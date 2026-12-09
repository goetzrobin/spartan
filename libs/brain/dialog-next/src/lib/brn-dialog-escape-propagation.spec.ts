import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports } from '../index';
import { find, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog defaultOpen (openChangeDetails)="details($event)">
			<div brnDialogContent *brnDialogPortal data-testid="content">
				<button>Inside</button>
			</div>
		</div>
	`,
})
class Host {
	public allow = false;
	public readonly reasons: string[] = [];

	public details(details: BrnPopoverChangeDetails): void {
		this.reasons.push(`${details.open} ${details.reason}`);
		if (this.allow && details.reason === 'escape-key') details.allowPropagation();
	}
}

describe('BrnDialog Escape propagation', () => {
	let fixture: ComponentFixture<Host>;
	const onWindow: string[] = [];
	const onDocument: string[] = [];
	const windowListener = (event: KeyboardEvent) => onWindow.push(event.key);
	const documentListener = (event: KeyboardEvent) => onDocument.push(event.key);

	beforeEach(() => {
		onWindow.length = 0;
		onDocument.length = 0;
		window.addEventListener('keydown', windowListener);
		document.addEventListener('keydown', documentListener);
	});

	afterEach(() => {
		window.removeEventListener('keydown', windowListener);
		document.removeEventListener('keydown', documentListener);
		fixture.destroy();
	});

	async function create(allow: boolean): Promise<Host> {
		fixture = TestBed.createComponent(Host);
		fixture.componentInstance.allow = allow;
		await settle(fixture);
		return fixture.componentInstance;
	}

	it('stops the Escape that closes it before it reaches a window listener, by default', async () => {
		const host = await create(false);
		expect(find('content')).not.toBeNull();
		await userEvent.keyboard('{Escape}');
		await new Promise<void>((resolve) => setTimeout(resolve, 20));
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(host.reasons).toEqual(['false escape-key']);
		expect(onDocument).toEqual(['Escape']);
		expect(onWindow).toEqual([]);
	});

	it('lets the Escape reach a window listener when the close details allow it', async () => {
		const host = await create(true);
		await userEvent.keyboard('{Escape}');
		await new Promise<void>((resolve) => setTimeout(resolve, 20));
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(host.reasons).toEqual(['false escape-key']);
		expect(onWindow).toEqual(['Escape']);
	});
});
