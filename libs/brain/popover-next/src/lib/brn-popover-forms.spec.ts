import { ChangeDetectionStrategy, Component, ErrorHandler, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, type NgForm, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	selector: 'brn-test-child-form',
	imports: [ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="inner">
			<input data-testid="child-field" formControlName="name" />
		</form>
	`,
})
class ChildForm {
	public readonly inner = new FormGroup({ name: new FormControl('child') });
}

@Component({
	imports: [BrnPopoverImports, FormsModule, ReactiveFormsModule, ChildForm],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="outer">
			<input formControlName="outerField" />
			<div brnPopover [open]="true">
				<button brnPopoverTrigger>Open</button>
				<div brnPopoverContent *brnPopoverPortal>
					<input data-testid="unnamed" [(ngModel)]="value" />
					<form [formGroup]="inner">
						<div formGroupName="group"><input data-testid="inner-field" formControlName="innerField" /></div>
					</form>
					<brn-test-child-form />
				</div>
			</div>
		</form>
	`,
})
class ReactiveOuterHost {
	public readonly outer = new FormGroup({ outerField: new FormControl('outer') });
	public readonly inner = new FormGroup({ group: new FormGroup({ innerField: new FormControl('inner') }) });
	public value = 'free';
}

@Component({
	imports: [BrnPopoverImports, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form #outer="ngForm">
			<input name="outerField" ngModel />
			<div brnPopover [open]="true">
				<button brnPopoverTrigger>Open</button>
				<div brnPopoverContent *brnPopoverPortal>
					<input data-testid="leak" name="leak" ngModel />
					<form #inner="ngForm">
						<div ngModelGroup="a">
							<div ngModelGroup="b"><input name="x" ngModel /></div>
						</div>
					</form>
				</div>
			</div>
		</form>
	`,
})
class TemplateOuterHost {
	public readonly outer = viewChild.required<NgForm>('outer');
	public readonly inner = viewChild.required<NgForm>('inner');
}

@Component({
	imports: [BrnPopoverImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="outer">
			<div brnPopover>
				<button brnPopoverTrigger id="bare-trigger">Open</button>
				<div brnPopoverContent *brnPopoverPortal>
					<input formControlName="name" />
				</div>
			</div>
		</form>
	`,
})
class BareControlNameHost {
	public readonly outer = new FormGroup({ name: new FormControl('') });
}

@Component({
	imports: [BrnPopoverImports, ReactiveFormsModule, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="outer">
			<div brnPopover [open]="true">
				<button brnPopoverTrigger>Open</button>
				<div brnPopoverContent *brnPopoverPortal>
					<div [formGroup]="outer">
						<input data-testid="rejoined" formControlName="name" />
					</div>
					<input data-testid="direct" [formControl]="outer.controls.city" />
					<input data-testid="signal" [formField]="profile.nickname" />
				</div>
			</div>
		</form>
	`,
})
class RejoinReactiveHost {
	public readonly outer = new FormGroup({ name: new FormControl('Ada'), city: new FormControl('Paris') });
	public readonly profile = form(signal({ nickname: 'ada' }));
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function field(id: string): HTMLInputElement {
	const element = document.querySelector<HTMLInputElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function type(fixture: ComponentFixture<unknown>, id: string, text: string): Promise<void> {
	const input = field(id);
	input.value = text;
	input.dispatchEvent(new Event('input', { bubbles: true }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover content and outer forms (%s)', (_mode, providers) => {
	const errors: unknown[] = [];

	beforeEach(() => {
		errors.length = 0;
		TestBed.configureTestingModule({
			providers: [...providers, { provide: ErrorHandler, useValue: { handleError: (e: unknown) => errors.push(e) } }],
			rethrowApplicationErrors: false,
		});
	});

	it('an ngModel in content opened inside a reactive form does not throw NG01350 [ngp-51-54]', async () => {
		const fixture = TestBed.createComponent(ReactiveOuterHost);
		await settle(fixture);
		expect(errors).toEqual([]);
		expect(field('unnamed').value).toBe('free');
		expect(fixture.componentInstance.outer.value).toEqual({ outerField: 'outer' });
	});

	it('a form inside the content wins, also through formGroupName and in child components [ngp-51-54]', async () => {
		const fixture = TestBed.createComponent(ReactiveOuterHost);
		await settle(fixture);
		expect(field('inner-field').value).toBe('inner');
		expect(field('child-field').value).toBe('child');
		await type(fixture, 'inner-field', 'typed');
		expect(fixture.componentInstance.inner.value).toEqual({ group: { innerField: 'typed' } });
		expect(errors).toEqual([]);
	});

	it('a named ngModel in content does not join the outer ngForm [ngp-51-54]', async () => {
		const fixture = TestBed.createComponent(TemplateOuterHost);
		await settle(fixture);
		expect(field('leak')).toBeTruthy();
		expect(fixture.componentInstance.outer().value).toEqual({ outerField: '' });
		expect(fixture.componentInstance.inner().value).toEqual({ a: { b: { x: '' } } });
		expect(errors).toEqual([]);
	});

	it('formControlName in content without a formGroup in the content fails loudly', async () => {
		const fixture = TestBed.createComponent(BareControlNameHost);
		await settle(fixture);
		const trigger = document.getElementById('bare-trigger');
		trigger?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		trigger?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await settle(fixture);
		expect(String(errors[0])).toContain('NG01050');
	});

	it('[formGroup] on the outer group rejoins; [formControl] and [formField] bind unchanged [ngp-55]', async () => {
		const fixture = TestBed.createComponent(RejoinReactiveHost);
		await settle(fixture);
		expect(field('rejoined').value).toBe('Ada');
		expect(field('direct').value).toBe('Paris');
		expect(field('signal').value).toBe('ada');
		await type(fixture, 'rejoined', 'Grace');
		await type(fixture, 'direct', 'Rome');
		await type(fixture, 'signal', 'gh');
		expect(fixture.componentInstance.outer.value).toEqual({ name: 'Grace', city: 'Rome' });
		expect(fixture.componentInstance.profile().value()).toEqual({ nickname: 'gh' });
		expect(errors).toEqual([]);
	});
});
