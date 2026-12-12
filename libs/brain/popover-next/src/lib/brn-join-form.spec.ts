import { ChangeDetectionStrategy, Component, ErrorHandler, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule, type NgForm } from '@angular/forms';
import { BrnJoinForm, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports, FormsModule, BrnJoinForm],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form #outer="ngForm">
			<input name="outerField" ngModel />
			<div brnPopover [open]="open()">
				<button brnPopoverTrigger>Open</button>
				<div brnPopoverContent *brnPopoverPortal>
					<div *brnJoinForm="outer">
						<input data-testid="joined" name="joined" [ngModel]="'yes'" />
						<div ngModelGroup="g">
							<div ngModelGroup="h">
								@if (deep()) {
									<input name="d" ngModel />
								}
							</div>
						</div>
					</div>
				</div>
			</div>
		</form>
	`,
})
class JoinHost {
	public readonly open = signal(true);
	public readonly deep = signal(true);
	public readonly outer = viewChild.required<NgForm>('outer');
}

@Component({
	imports: [BrnPopoverImports, FormsModule, BrnJoinForm],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form #first="ngForm"></form>
		<form #second="ngForm"></form>
		<div brnPopover [open]="true">
			<button brnPopoverTrigger>Open</button>
			<div brnPopoverContent *brnPopoverPortal>
				<div *brnJoinForm="useSecond() ? second : first"><input name="field" ngModel /></div>
			</div>
		</div>
	`,
})
class MovingJoinHost {
	public readonly useSecond = signal(false);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(brnChangeDetectionModes)('BrnJoinForm in popover content (%s)', (_mode, providers) => {
	const errors: unknown[] = [];

	beforeEach(() => {
		errors.length = 0;
		TestBed.configureTestingModule({
			providers: [...providers, { provide: ErrorHandler, useValue: { handleError: (e: unknown) => errors.push(e) } }],
			rethrowApplicationErrors: false,
		});
	});

	it('*brnJoinForm registers named ngModels and nested groups on the outer ngForm', async () => {
		const fixture = TestBed.createComponent(JoinHost);
		await settle(fixture);
		expect(fixture.componentInstance.outer().value).toEqual({ outerField: '', joined: 'yes', g: { h: { d: '' } } });
		fixture.componentInstance.deep.set(false);
		await settle(fixture);
		expect(fixture.componentInstance.outer().value).toEqual({ outerField: '', joined: 'yes', g: { h: {} } });
		expect(errors).toEqual([]);
	});

	it('*brnJoinForm unregisters when the content unmounts', async () => {
		const fixture = TestBed.createComponent(JoinHost);
		await settle(fixture);
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		expect(document.querySelector('[data-testid="joined"]')).toBeNull();
		expect(fixture.componentInstance.outer().value).toEqual({ outerField: '' });
		fixture.componentInstance.open.set(true);
		await settle(fixture);
		expect(fixture.componentInstance.outer().value).toEqual({ outerField: '', joined: 'yes', g: { h: { d: '' } } });
	});

	it('*brnJoinForm refuses to move to another form', async () => {
		const fixture = TestBed.createComponent(MovingJoinHost);
		await settle(fixture);
		expect(errors).toEqual([]);
		fixture.componentInstance.useSecond.set(true);
		await settle(fixture).catch((error: unknown) => errors.push(error));
		expect(String(errors[0])).toContain('brnJoinForm');
	});
});
