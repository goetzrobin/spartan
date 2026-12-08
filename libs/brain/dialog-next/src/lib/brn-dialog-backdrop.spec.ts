import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	Directive,
	InjectionToken,
	inject,
	input,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDialog, BrnDialogImports, provideBrnDialogBackdrop } from '../index';
import { backdrops, brnDialogChangeDetectionModes, get, settle } from './brn-dialog-testing';

const OPENED_DIALOGS = new InjectionToken<BrnDialog[]>('OpenedDialogs');

function register(dialog: BrnDialog): void {
	const dialogs = inject(OPENED_DIALOGS);
	dialogs.push(dialog);
	inject(DestroyRef).onDestroy(() => {
		dialogs.splice(dialogs.indexOf(dialog), 1);
	});
}

@Directive({
	selector: '[brnTestDialog]',
	providers: [provideBrnDialogBackdrop('test-backdrop')],
	hostDirectives: [BrnDialog],
})
class StyledDialog {
	constructor() {
		register(inject(BrnDialog));
	}
}

@Directive({
	selector: '[brnTestForcedDialog]',
	providers: [provideBrnDialogBackdrop('test-backdrop', { forceRender: true })],
	hostDirectives: [BrnDialog],
})
class ForcedDialog {
	constructor() {
		register(inject(BrnDialog));
	}
}

@Component({
	imports: [BrnDialogImports, StyledDialog, ForcedDialog],
	providers: [{ provide: OPENED_DIALOGS, useFactory: (): BrnDialog[] => [] }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (forced()) {
			<div brnTestForcedDialog>
				<div brnDialogContent *brnDialogPortal data-testid="level-1">
					Level 1 dialog
					<div brnTestForcedDialog>
						<div brnDialogContent *brnDialogPortal data-testid="level-2">
							Level 2 dialog
							<div brnTestForcedDialog>
								<div brnDialogContent *brnDialogPortal data-testid="level-3">Level 3 dialog</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		} @else {
			<div brnTestDialog>
				<div brnDialogContent *brnDialogPortal data-testid="level-1">
					Level 1 dialog
					<div brnTestDialog>
						<div brnDialogContent *brnDialogPortal data-testid="level-2">
							Level 2 dialog
							<div brnTestDialog>
								<div brnDialogContent *brnDialogPortal data-testid="level-3">Level 3 dialog</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		}
	`,
})
class NestedBackdropHost {
	public readonly forced = input(false);
	public readonly opened = inject(OPENED_DIALOGS);
}

const styled = () => Array.from(document.querySelectorAll<HTMLElement>('.test-backdrop'));

describe.each(brnDialogChangeDetectionModes)('BrnDialog backdrop of nested dialogs (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<NestedBackdropHost>;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function render(levels: number, forced: boolean): Promise<void> {
		fixture = TestBed.createComponent(NestedBackdropHost);
		fixture.componentRef.setInput('forced', forced);
		await settle(fixture);
		for (let level = 0; level < levels; level++) {
			fixture.componentInstance.opened[level]?.api.open();
			await settle(fixture);
		}
	}

	it('renders only the root backdrop by default [dlg-103]', async () => {
		await render(2, false);
		expect(get('level-2')).toBeTruthy();

		expect(styled()).toHaveLength(1);
		expect(styled()[0]?.nextElementSibling).toBe(get('level-1'));
		expect(backdrops()).toHaveLength(2);
	});

	it('always renders by default when not nested [dlg-104]', async () => {
		await render(1, false);

		expect(styled()).toHaveLength(1);
		expect(styled()[0]?.getAttribute('role')).toBe('presentation');
	});

	it('renders only the root backdrop with multiple nesting levels [dlg-105]', async () => {
		await render(3, false);
		expect(get('level-3')).toBeTruthy();

		expect(styled()).toHaveLength(1);
		expect(styled()[0]?.nextElementSibling).toBe(get('level-1'));
	});

	it('always renders when true [dlg-106]', async () => {
		await render(3, true);
		expect(get('level-3')).toBeTruthy();

		expect(styled()).toHaveLength(3);
		expect(styled().map((backdrop) => backdrop.nextElementSibling)).toEqual([
			get('level-1'),
			get('level-2'),
			get('level-3'),
		]);
	});
});
