import { ChangeDetectionStrategy, Component, ErrorHandler, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopover, type BrnPopoverChangeDetails, BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { itemAt } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialog, BrnDialogImports } from '../index';
import { backdrops, brnDialogChangeDetectionModes, find, get, settle, wait } from './brn-dialog-testing';

const PENDING_MS = 50;

type BrnTestGuard = (details: BrnPopoverChangeDetails) => void;

class RecordingErrorHandler implements ErrorHandler {
	public readonly errors: unknown[] = [];

	handleError(error: unknown): void {
		this.errors.push(error);
	}
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog #dialog="brnDialog" (openChangeDetails)="$event.open || guard($event)">
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 100px; left: 100px">
				<input data-testid="field" (blur)="committed = true" />
				<button data-testid="other">Other</button>
			</div>
		</div>
	`,
})
class GuardedHost {
	public readonly dialog = viewChild.required<BrnDialog>('dialog');
	public committed = false;
	public guard: BrnTestGuard = () => undefined;
}

@Component({
	imports: [BrnDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog #dialog="brnDialog">
			<button brnDialogTrigger data-testid="dialog-trigger">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 100px; left: 100px">
				<div brnPopover #popover="brnPopover" (openChangeDetails)="$event.open || guard($event)">
					<button brnPopoverTrigger data-testid="open-popover">Popover</button>
					<div brnPopoverContent *brnPopoverPortal data-testid="popover">
						<button data-testid="popover-button">In the popover</button>
					</div>
				</div>
			</div>
		</div>
	`,
})
class PopoverGuardHost {
	public readonly dialog = viewChild.required<BrnDialog>('dialog');
	public readonly popover = viewChild<BrnPopover>('popover');
	public guard: BrnTestGuard = () => undefined;
}

describe.each(brnDialogChangeDetectionModes)(
	'BrnDialog asked before a backdrop press closes it (%s)',
	(_mode, providers) => {
		let fixture: ComponentFixture<GuardedHost>;
		let host: GuardedHost;

		beforeEach(async () => {
			TestBed.configureTestingModule({
				providers: [...providers, { provide: ErrorHandler, useClass: RecordingErrorHandler }],
			});
			fixture = TestBed.createComponent(GuardedHost);
			host = fixture.componentInstance;
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		async function openWith(guard: BrnTestGuard): Promise<HTMLElement> {
			host.guard = guard;
			host.dialog().api.open();
			await settle(fixture);
			const field = get('field');
			field.focus();
			expect(document.activeElement).toBe(field);
			return field;
		}

		async function pressBackdrop(): Promise<void> {
			await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'), { position: { x: 5, y: 5 } });
			await settle(fixture);
		}

		it('blurs before a sync guard runs and returns focus when it keeps the dialog open [ngdlg-152]', async () => {
			let committedWhenGuarded = false;
			const field = await openWith((details) => {
				committedWhenGuarded = host.committed;
				details.cancel();
			});

			await pressBackdrop();

			expect(committedWhenGuarded).toBe(true);
			expect(find('dialog')).not.toBeNull();
			expect(document.activeElement).toBe(field);
		});

		it('blurs before an async guard runs and returns focus when it keeps the dialog open [ngdlg-153]', async () => {
			let committedWhenGuarded = false;
			const field = await openWith((details) => {
				committedWhenGuarded = host.committed;
				details.cancel();
				void Promise.resolve(false).then((close) => close && host.dialog().api.close());
			});

			await pressBackdrop();
			await settle(fixture);

			expect(committedWhenGuarded).toBe(true);
			expect(document.activeElement).toBe(field);
			expect(find('dialog')).not.toBeNull();
		});

		it('blurs before a guard that closes the dialog runs [ngdlg-154]', async () => {
			let committedWhenGuarded = false;
			await openWith(() => {
				committedWhenGuarded = host.committed;
			});

			await pressBackdrop();

			expect(committedWhenGuarded).toBe(true);
			expect(find('dialog')).toBeNull();
		});

		it('returns focus to the field when a second press lands while an async guard is pending [ngdlg-149]', async () => {
			const resolvers: ((close: boolean) => void)[] = [];
			const field = await openWith((details) => {
				details.cancel();
				void new Promise<boolean>((resolve) => resolvers.push(resolve)).then(
					(close) => close && host.dialog().api.close(),
				);
			});

			await pressBackdrop();
			await pressBackdrop();
			expect(resolvers).toHaveLength(2);
			for (const resolve of resolvers) resolve(false);
			await wait(PENDING_MS);
			await settle(fixture);

			expect(document.activeElement).toBe(field);
			expect(find('dialog')).not.toBeNull();
		});

		it('closes when the guard throws, and reports the error to the ErrorHandler [ngdlg-155]', async () => {
			const reported = TestBed.inject(ErrorHandler) as RecordingErrorHandler;
			await openWith(() => {
				throw new Error('guard failed');
			});

			await pressBackdrop();

			expect(reported.errors).toContainEqual(new Error('guard failed'));
			expect(find('dialog')).toBeNull();
		});

		it('returns focus to the dialog when the guard rejects [ngdlg-156]', async () => {
			const failures: unknown[] = [];
			const field = await openWith((details) => {
				details.cancel();
				Promise.reject(new Error('guard failed')).catch((error: unknown) => failures.push(error));
			});

			await pressBackdrop();
			await settle(fixture);

			expect(failures).toHaveLength(1);
			expect(document.activeElement).toBe(field);
			expect(find('dialog')).not.toBeNull();
		});

		it('leaves focus where the guard moved it [ngdlg-157]', async () => {
			await openWith((details) => {
				get('other').focus();
				details.cancel();
			});

			await pressBackdrop();

			expect(document.activeElement).toBe(get('other'));
			expect(find('dialog')).not.toBeNull();
		});
	},
);

describe.each(brnDialogChangeDetectionModes)(
	'BrnDialog with a popover in it that asks before it closes (%s)',
	(_mode, providers) => {
		let fixture: ComponentFixture<PopoverGuardHost>;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			fixture = TestBed.createComponent(PopoverGuardHost);
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		async function openPopoverWith(guard: BrnTestGuard): Promise<void> {
			fixture.componentInstance.guard = guard;
			await userEvent.click(get('dialog-trigger'));
			await settle(fixture);
			await userEvent.click(get('open-popover'));
			await settle(fixture);
			get('popover-button').focus();
		}

		it.each([
			{ name: 'sync', keep: (details: BrnPopoverChangeDetails) => details.cancel() },
			{
				name: 'async',
				keep: (details: BrnPopoverChangeDetails) => {
					details.cancel();
					void Promise.resolve(false);
				},
			},
		])(
			'closes the dialog and the popover on a backdrop press though the popover $name guard keeps it open [ngdlg-112]',
			async ({ keep }) => {
				await openPopoverWith(keep);

				await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'), { position: { x: 5, y: 5 } });
				await settle(fixture);

				expect(find('dialog')).toBeNull();
				expect(find('popover')).toBeNull();
				expect(document.activeElement).toBe(get('dialog-trigger'));
			},
		);

		it('closes the dialog with the popover on a backdrop press when an async guard lets the popover close [ngdlg-113]', async () => {
			let decided = false;
			await openPopoverWith((details) => {
				if (decided) return;
				decided = true;
				details.cancel();
				void Promise.resolve(true).then((close) => close && fixture.componentInstance.popover()?.api.close());
			});

			await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'), { position: { x: 5, y: 5 } });
			await settle(fixture);

			expect(find('popover')).toBeNull();
			expect(find('dialog')).toBeNull();
			expect(document.activeElement).toBe(get('dialog-trigger'));
		});
	},
);
