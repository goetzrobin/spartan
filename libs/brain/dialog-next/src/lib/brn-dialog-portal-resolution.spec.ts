import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	ElementRef,
	type OnInit,
	afterNextRender,
	inject,
	input,
	inputBinding,
	signal,
	viewChild,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDialogImports } from '../index';
import { brnDialogChangeDetectionModes, find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [open]="true">
			<div brnDialogPopup *brnDialogPortal="let ctx; container: null" data-testid="popup">Popup</div>
		</div>
	`,
})
class EmptyContainerHost {}

@Component({
	selector: 'brn-dialog-nested-level',
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #box data-testid="nested-container">
			<div brnDialog [open]="true">
				<div brnDialogPopup *brnDialogPortal="let ctx; container: box" data-testid="nested-popup">
					@if (remaining() > 1) {
						<brn-dialog-nested-level [remaining]="remaining() - 1" />
					} @else {
						<div data-testid="leaf"></div>
					}
				</div>
			</div>
		</div>
	`,
})
class NestedLevel {
	public readonly remaining = input.required<number>();
}

const mounts: boolean[] = [];

@Directive({ selector: '[brnMountRecorder]' })
class MountRecorder implements OnInit {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef);

	ngOnInit(): void {
		mounts.push(this._element.nativeElement.isConnected);
	}
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (visible()) {
			<div #box data-testid="container">
				<div brnDialog [defaultOpen]="true">
					<div brnDialogPopup *brnDialogPortal="let ctx; container: box" data-testid="popup">Popup</div>
				</div>
			</div>
		}
	`,
})
class LateAncestorHost {
	public readonly visible = signal(false);
}

@Component({
	imports: [BrnDialogImports, MountRecorder],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [defaultOpen]="true">
			<div brnDialogPopup *brnDialogPortal="let ctx; container: _box()?.nativeElement" data-testid="popup">
				<div brnMountRecorder></div>
			</div>
		</div>
		@if (_step() < 2) {
			<div #box data-testid="first"></div>
		} @else {
			<div #box data-testid="second"></div>
		}
	`,
})
class ReplacedRefHost {
	protected readonly _step = signal(0);
	protected readonly _box = viewChild<ElementRef<HTMLElement>>('box');

	constructor() {
		afterNextRender(() => this._step.set(1));
		afterNextRender(() => this._step.set(2));
	}
}

async function settleUntil(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let pass = 0; pass < 40 && !done(); pass++) await settle(fixture);
	expect(done()).toBe(true);
}

describe.each(brnDialogChangeDetectionModes)('BrnDialog portal container resolution (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('renders the popup in the default container when a template reference stays empty [dlg-283]', async () => {
		const fixture = TestBed.createComponent(EmptyContainerHost);
		await settleUntil(fixture, () => find('popup') !== null);

		expect(get('popup').parentElement).toBe(document.body);
		fixture.destroy();
	});

	it('mounts inside an ancestor template reference before the next paint [dlg-280]', async () => {
		const fixture = TestBed.createComponent(LateAncestorHost);
		await settle(fixture);

		const mountedBeforePaint = await new Promise<boolean>((resolve) => {
			requestAnimationFrame(() => {
				fixture.componentInstance.visible.set(true);
				fixture.detectChanges();
			});
			requestAnimationFrame(() => {
				resolve(find('container')?.contains(find('popup')) === true);
			});
		});

		expect(mountedBeforePaint).toBe(true);
		fixture.destroy();
	});

	it('mounts the popup once in a connected container when later updates replace its reference [dlg-281]', async () => {
		mounts.length = 0;
		const fixture = TestBed.createComponent(ReplacedRefHost);
		await settleUntil(fixture, () => find('second')?.contains(find('popup')) === true);

		expect(get('popup').parentElement).toBe(get('second'));
		expect(mounts).toEqual([true]);
		fixture.destroy();
	});

	it('mounts deeply nested popups inside the template references of their ancestors [dlg-285]', async () => {
		const fixture = TestBed.createComponent(NestedLevel, { bindings: [inputBinding('remaining', () => 18)] });
		await settleUntil(fixture, () => find('leaf') !== null);

		const popups = Array.from(document.querySelectorAll('[data-testid="nested-popup"]'));
		const containers = Array.from(document.querySelectorAll('[data-testid="nested-container"]'));
		expect(popups).toHaveLength(18);
		expect(popups.map((popup) => popup.parentElement)).toEqual(containers);
		fixture.destroy();
	}, 20_000);
});
