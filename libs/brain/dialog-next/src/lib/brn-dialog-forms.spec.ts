import {
	ApplicationRef,
	ChangeDetectionStrategy,
	Component,
	Injector,
	type TemplateRef,
	inject,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
	viewChild,
} from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import {
	ControlContainer,
	FormControl,
	FormGroup,
	FormsModule,
	type NgForm,
	ReactiveFormsModule,
} from '@angular/forms';
import { BrnIsolateForm } from '@spartan-ng/brain/popover-next';
import { BrnDialogService } from '../index';
import { brnDialogTemplateInjector } from './brn-dialog-template-injector';

const changeDetectionModes = [
	['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]],
	['zoneless', [provideZonelessChangeDetection()]],
] as const;

@Component({
	imports: [ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="profile">
			<div formGroupName="name"><input data-testid="component-field" formControlName="first" /></div>
		</form>
	`,
})
class ProfileForm {
	public readonly profile = new FormGroup({ name: new FormGroup({ first: new FormControl('Ada') }) });
}

@Component({
	imports: [FormsModule, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form #outer="ngForm">
			<input name="outerField" ngModel />
		</form>
		<ng-template #reactive>
			<form [formGroup]="profile">
				<div formGroupName="name"><input data-testid="template-field" formControlName="first" /></div>
			</form>
			<form #inner="ngForm">
				<div ngModelGroup="a">
					<div ngModelGroup="b"><input name="x" ngModel /></div>
				</div>
			</form>
		</ng-template>
	`,
})
class Page {
	public readonly reactive = viewChild.required<TemplateRef<unknown>>('reactive');
	public readonly outer = viewChild.required<NgForm>('outer');
	public readonly inner = viewChild<NgForm>('inner');
	public readonly injector = inject(Injector);
	public readonly profile = new FormGroup({ name: new FormGroup({ first: new FormControl('Grace') }) });
}

@Component({
	imports: [FormsModule, ReactiveFormsModule, BrnIsolateForm],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form #outer="ngForm">
			<input name="outerField" ngModel />
			<ng-template #joined>
				<input name="joinedField" ngModel />
			</ng-template>
			<ng-template #isolated>
				<ng-container brnIsolateForm>
					<input name="standalone" ngModel />
					<form [formGroup]="profile">
						<div formGroupName="name"><input data-testid="isolated-field" formControlName="first" /></div>
					</form>
					<form #inner="ngForm">
						<div ngModelGroup="a">
							<div ngModelGroup="b"><input name="x" ngModel /></div>
						</div>
					</form>
				</ng-container>
			</ng-template>
		</form>
	`,
})
class TemplateInsideForm {
	public readonly joined = viewChild.required<TemplateRef<unknown>>('joined');
	public readonly isolated = viewChild.required<TemplateRef<unknown>>('isolated');
	public readonly outer = viewChild.required<NgForm>('outer');
	public readonly inner = viewChild<NgForm>('inner');
	public readonly injector = inject(Injector);
	public readonly profile = new FormGroup({ name: new FormGroup({ first: new FormControl('Hopper') }) });
}

function get(id: string): HTMLInputElement {
	const element = document.querySelector<HTMLInputElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`No element with test id ${id}`);
	return element;
}

async function settled(): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		await new Promise((resolve) => setTimeout(resolve, 0));
		await TestBed.inject(ApplicationRef).whenStable();
	}
}

describe.each(changeDetectionModes)('BrnDialogService content and forms (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [...providers] });
	});

	afterEach(() => {
		document.querySelectorAll('[data-brn-dialog-host]').forEach((host) => host.remove());
	});

	it('template content keeps its own reactive and template-driven forms, nested groups included', async () => {
		const fixture = TestBed.createComponent(Page);
		fixture.detectChanges();
		TestBed.inject(BrnDialogService).open(fixture.componentInstance.reactive(), {
			injector: fixture.componentInstance.injector,
		});
		await settled();
		expect(get('template-field').value).toBe('Grace');
		expect(fixture.componentInstance.inner()?.value).toEqual({ a: { b: { x: '' } } });
		expect(fixture.componentInstance.outer().value).toEqual({ outerField: '' });
	});

	it('component content keeps its own reactive form', async () => {
		TestBed.inject(BrnDialogService).open(ProfileForm);
		await settled();
		expect(get('component-field').value).toBe('Ada');
	});

	it('template content declared inside a <form> still joins that form: the service cannot isolate it', async () => {
		const fixture = TestBed.createComponent(TemplateInsideForm);
		fixture.detectChanges();
		TestBed.inject(BrnDialogService).open(fixture.componentInstance.joined(), {
			injector: fixture.componentInstance.injector,
		});
		await settled();
		expect(fixture.componentInstance.outer().value).toEqual({ outerField: '', joinedField: '' });
	});

	it('brnIsolateForm at the template root isolates it from the form around it; forms inside still work', async () => {
		const fixture = TestBed.createComponent(TemplateInsideForm);
		fixture.detectChanges();
		TestBed.inject(BrnDialogService).open(fixture.componentInstance.isolated(), {
			injector: fixture.componentInstance.injector,
		});
		await settled();
		expect(fixture.componentInstance.outer().value).toEqual({ outerField: '' });
		expect(get('isolated-field').value).toBe('Hopper');
		expect(fixture.componentInstance.inner()?.value).toEqual({ a: { b: { x: '' } } });
	});
});

describe('brnDialogTemplateInjector', () => {
	const parentValue = { from: 'parent' };
	const parent = Injector.create({ providers: [{ provide: ApplicationRef, useValue: parentValue }] });
	const injector = brnDialogTemplateInjector(parent);

	it('asks the parent for every token but ControlContainer', () => {
		expect(injector.get(ApplicationRef)).toBe(parentValue);
	});

	it('finds no ControlContainer: null when optional, the given value when one is passed, and throws otherwise', () => {
		expect(injector.get(ControlContainer, undefined, { optional: true })).toBeNull();
		expect(injector.get<ControlContainer | string>(ControlContainer, 'none')).toBe('none');
		expect(() => injector.get(ControlContainer)).toThrow(/NG0201/);
	});
});
