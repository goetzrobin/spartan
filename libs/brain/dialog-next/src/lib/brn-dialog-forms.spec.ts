import {
	ApplicationRef,
	ChangeDetectionStrategy,
	Component,
	Injector,
	type TemplateRef,
	inject,
	viewChild,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, type NgForm, ReactiveFormsModule } from '@angular/forms';
import { BrnDialogService } from '../index';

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

describe('BrnDialogService content and forms', () => {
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
});
