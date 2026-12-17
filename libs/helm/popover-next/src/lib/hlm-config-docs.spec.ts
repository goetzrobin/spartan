import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	input,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
	signal,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnFieldImports, provideBrnFieldConfig } from '@spartan-ng/brain/field-next';
import { BrnPopover, provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { BrnSeparator, provideBrnSeparatorConfig } from '@spartan-ng/brain/separator-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmContextMenuImports, provideHlmContextMenuConfig } from '@spartan-ng/helm/context-menu-next';
import { HlmMenubarImports, provideHlmMenubarConfig } from '@spartan-ng/helm/menubar-next';
import { HlmNavigationMenuImports, provideHlmNavigationMenuConfig } from '@spartan-ng/helm/navigation-menu-next';
import { HlmPopoverImports, provideHlmPopoverConfig } from '../index';

@Directive({ selector: '[hlmDocsBrain]', providers: [provideBrnPopoverConfig({ sideOffset: 8 })] })
class Brain {}
@Directive({
	selector: '[hlmDocsBoth]',
	providers: [provideBrnPopoverConfig({ sideOffset: 8 }), provideHlmPopoverConfig({ sideOffset: 12 })],
})
class Both {}
@Directive({ selector: '[hlmDocsOuter]', providers: [provideHlmPopoverConfig({ sideOffset: 12, align: 'start' })] })
class Outer {}
@Directive({ selector: '[hlmDocsInner]', providers: [provideHlmPopoverConfig({ align: 'end' })] })
class Inner {}
@Directive({
	selector: '[hlmDocsMove]',
	providers: [
		provideBrnPopoverConfig({ side: 'left', align: 'end', sideOffset: 33, alignOffset: 34, fallbackAxisSide: 'start' }),
	],
})
class Move {}
@Directive({
	selector: '[hlmDocsMoveHelm]',
	providers: [
		provideHlmContextMenuConfig({ side: 'left' }),
		provideHlmNavigationMenuConfig({ side: 'left' }),
		provideHlmMenubarConfig({ side: 'left' }),
	],
})
class MoveHelm {}
@Directive({ selector: '[hlmDocsSep]', providers: [provideBrnSeparatorConfig({ decorative: true })] })
class Sep {}
@Directive({
	selector: '[hlmDocsRule]',
	providers: [provideBrnFieldConfig({ showErrors: (field) => field.touched && !field.focused })],
})
class Rule {}
@Directive({ selector: '[hlmDocsMode]', providers: [provideBrnFieldConfig({ validationMode: 'onBlur' })] })
class Mode {}
@Directive({
	selector: '[hlmDocsSame]',
	providers: [
		provideBrnFieldConfig({ showErrors: (field) => field.touched && !field.focused, validationMode: 'onBlur' }),
	],
})
class RuleAndMode {}

@Component({
	selector: 'hlm-docs-menus',
	imports: [HlmContextMenuImports, HlmMenubarImports, HlmNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmContextMenu [attr.data-testid]="name() + '-context'"></div>
		<nav hlmNavigationMenu [attr.data-testid]="name() + '-nav'"></nav>
		<div hlmMenubar><div hlmMenubarMenu [attr.data-testid]="name() + '-menubar'"></div></div>
	`,
})
class Menus {
	public readonly name = input.required<string>();
}

@Component({
	selector: 'hlm-docs-address',
	imports: [BrnFieldImports],
	providers: [provideBrnFieldConfig({ validationMode: 'onBlur' })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="f3"><input brnFieldControl required data-testid="f3-control" /></div>
		<div brnField validationMode="onBlur" data-testid="f6">
			<input brnFieldControl required data-testid="f6-control" />
		</div>
	`,
})
class Address {}

@Component({
	selector: 'hlm-docs-checked',
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField [validate]="validate" [attr.data-testid]="name()">
			<input brnFieldControl [attr.data-testid]="name() + '-control'" />
		</div>
		<div brnField [validate]="validateInForms" [attr.data-testid]="name() + '-forms'">
			<input brnFieldControl [formControl]="control" [attr.data-testid]="name() + '-forms-control'" />
		</div>
	`,
})
class Checked {
	public readonly name = input.required<string>();
	public readonly control = new FormControl('', (control) => Validators.minLength(3)(control));
	public readonly validate = vi.fn(() => 'Wrong');
	public readonly validateInForms = vi.fn(() => 'Wrong');
}

@Component({
	imports: [
		HlmPopoverImports,
		HlmButton,
		BrnSeparator,
		BrnFieldImports,
		Address,
		Checked,
		Menus,
		Brain,
		Both,
		Outer,
		Inner,
		Move,
		MoveHelm,
		Sep,
		Rule,
		Mode,
		RuleAndMode,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmPopover data-testid="t1"></div>
		<div hlmDocsBrain><div hlmPopover data-testid="t2"></div></div>
		<div hlmDocsBoth>
			<div hlmPopover data-testid="t3"></div>
			<div hlmPopover [sideOffset]="16" data-testid="t4"></div>
		</div>
		<div hlmDocsOuter>
			<div hlmDocsInner><div hlmPopover data-testid="t5"></div></div>
		</div>
		<div hlmDocsSep>
			<div brnSeparator [decorative]="options()?.decorative" data-testid="s1"></div>
			<div brnSeparator [decorative]="false" data-testid="s2"></div>
		</div>
		<button hlmBtn [variant]="undefined" data-testid="b1">a</button>
		<button hlmBtn [variant]="null" data-testid="b2">b</button>
		<form brnForm validationMode="onChange">
			<div brnField data-testid="f1"><input brnFieldControl required data-testid="f1-control" /></div>
			<div brnField validationMode="onBlur" data-testid="f2">
				<input brnFieldControl required data-testid="f2-control" />
			</div>
			<hlm-docs-address />
		</form>
		<form brnForm>
			<div hlmDocsRule>
				<div brnField data-testid="f5"><input brnFieldControl required data-testid="f5-control" /></div>
				<div hlmDocsMode>
					<div brnField data-testid="f4"><input brnFieldControl required data-testid="f4-control" /></div>
				</div>
			</div>
			<div hlmDocsSame>
				<div brnField data-testid="f7"><input brnFieldControl required data-testid="f7-control" /></div>
			</div>
		</form>
		<div hlmDocsRule><hlm-docs-checked name="c1" /></div>
		<div hlmDocsMode><hlm-docs-checked name="c2" /></div>
		<div hlmPopover defaultOpen [open]="options()?.decorative" data-testid="o1"></div>
		<div hlmPopover defaultOpen [open]="false" data-testid="o2"></div>
		<hlm-docs-menus name="plain" />
		<div hlmDocsMove><hlm-docs-menus name="general" /></div>
		<div hlmDocsMoveHelm><hlm-docs-menus name="helm" /></div>
	`,
})
class Host {
	public readonly options = signal<{ decorative: boolean } | null>(null);
}

const GENERAL = { side: 'left', align: 'end', sideOffset: 33, alignOffset: 34, fallbackAxisSide: 'start' } as const;

describe.each([
	['zone', () => provideZoneChangeDetection()],
	['zoneless', () => provideZonelessChangeDetection()],
])('the values on the configuration page of the docs (%s)', (_, provideDetection) => {
	let fixture: ComponentFixture<Host>;

	const injectorOf = (id: string) =>
		fixture.debugElement.query((node) => node.nativeElement.getAttribute?.('data-testid') === id).injector;
	const popoverOf = (id: string) => injectorOf(id).get(BrnPopover);
	const settingsOf = (id: string) => popoverOf(id).api.settings;
	const elementOf = (id: string) => {
		const element = document.querySelector(`[data-testid="${id}"]`);
		if (element === null) throw new Error(`No element ${id}`);
		return element;
	};
	const variantClassesOf = (id: string) => [...elementOf(id).classList].filter((name) => name.includes('-variant-'));
	const showsErrors = (id: string) => elementOf(id).hasAttribute('data-invalid');
	const controlOf = (id: string) => {
		const control = elementOf(`${id}-control`);
		if (!(control instanceof HTMLInputElement)) throw new Error(`No control in ${id}`);
		return control;
	};
	const type = async (id: string, value: string) => {
		const control = controlOf(id);
		control.focus();
		control.value = value;
		control.dispatchEvent(new Event('input', { bubbles: true }));
		await fixture.whenStable();
	};
	const typeAndClear = async (id: string) => {
		const control = controlOf(id);
		control.focus();
		for (const value of ['a', '']) {
			control.value = value;
			control.dispatchEvent(new Event('input', { bubbles: true }));
		}
		await fixture.whenStable();
	};
	const leave = async (id: string) => {
		controlOf(id).blur();
		await fixture.whenStable();
	};

	const comeBack = async (id: string) => {
		controlOf(id).focus();
		await fixture.whenStable();
	};

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers: [provideDetection()] });
		fixture = TestBed.createComponent(Host);
		fixture.autoDetectChanges();
		await fixture.whenStable();
	});

	it.each([
		['nothing is set', 't1', 4],
		['brain is set', 't2', 8],
		['brain and helm are set', 't3', 12],
		['the element is set too', 't4', 16],
	])('gives the space when %s', (_case, id, sideOffset) => {
		expect(settingsOf(id).sideOffset()).toBe(sideOffset);
	});

	it('changes only what an inner config names', () => {
		expect(settingsOf('t5').sideOffset()).toBe(12);
		expect(settingsOf('t5').align()).toBe('end');
	});

	it('lets the config decide for a true/false input without a value, and false turn it off', () => {
		expect(elementOf('s1').getAttribute('role')).toBe('none');
		expect(elementOf('s2').getAttribute('role')).toBe('separator');
	});

	it('takes the variant of the config for undefined, and no variant class for null', () => {
		expect(variantClassesOf('b1')).toEqual(['spartan-button-variant-default']);
		expect(variantClassesOf('b2')).toEqual([]);
	});

	it('does not keep a popover closed when open has no value', () => {
		expect(popoverOf('o1').isOpen()).toBe(true);
		expect(popoverOf('o2').isOpen()).toBe(false);
	});

	it.each([
		['the mode of the form', 'f1'],
		['the mode of the form, in a section component with its own config', 'f3'],
	])('shows the errors of a field on change with %s', async (_case, id) => {
		expect(showsErrors(id)).toBe(false);
		await typeAndClear(id);
		expect(showsErrors(id)).toBe(true);
	});

	it.each([
		['its own mode, in a form with another mode', 'f2'],
		['its own mode, in a section component with its own config', 'f6'],
		['the mode of an inner config, below a config with showErrors', 'f4'],
	])('shows the errors of a field on blur with %s', async (_case, id) => {
		await typeAndClear(id);
		expect(showsErrors(id)).toBe(false);
		await leave(id);
		expect(showsErrors(id)).toBe(true);
	});

	it.each([
		['the showErrors of the outer config', 'f5'],
		['showErrors, when the same config also sets validationMode', 'f7'],
	])('hides the errors while the user corrects the field with %s', async (_case, id) => {
		await typeAndClear(id);
		expect(showsErrors(id)).toBe(false);
		await leave(id);
		expect(showsErrors(id)).toBe(true);
		await comeBack(id);
		expect(showsErrors(id)).toBe(false);
	});

	it('keeps the errors when the user returns, with an inner validationMode below an outer showErrors', async () => {
		await typeAndClear('f4');
		await leave('f4');
		await comeBack('f4');
		expect(showsErrors('f4')).toBe(true);
	});

	it('checks a field on each change with showErrors', async () => {
		const { validate } = injectorOf('c1').get(Checked);
		await type('c1', 'a');
		expect(validate).toHaveBeenCalledTimes(1);
		await type('c1', 'ab');
		expect(validate).toHaveBeenCalledTimes(2);
		await leave('c1');
		expect(validate).toHaveBeenCalledTimes(2);
		expect(showsErrors('c1')).toBe(true);
	});

	it('checks a field when validationMode says so', async () => {
		const { validate } = injectorOf('c2').get(Checked);
		await type('c2', 'a');
		await type('c2', 'ab');
		expect(validate).not.toHaveBeenCalled();
		await leave('c2');
		expect(validate).toHaveBeenCalledTimes(1);
		expect(showsErrors('c2')).toBe(true);
	});

	it.each([
		['showErrors', 'c1', false],
		['validationMode', 'c2', true],
	])('leaves the check to Angular forms with %s', async (_case, name, shownOnReturn) => {
		const { validateInForms, control } = injectorOf(`${name}-forms`).get(Checked);
		await type(`${name}-forms`, 'ab');
		expect(control.invalid).toBe(true);
		expect(showsErrors(`${name}-forms`)).toBe(false);
		await leave(`${name}-forms`);
		expect(showsErrors(`${name}-forms`)).toBe(true);
		await comeBack(`${name}-forms`);
		expect(showsErrors(`${name}-forms`)).toBe(shownOnReturn);
		expect(validateInForms).not.toHaveBeenCalled();
	});

	it('does not move a context menu with a general popover setting', () => {
		const plain = settingsOf('plain-context');
		const general = settingsOf('general-context');
		for (const key of ['side', 'align', 'sideOffset', 'alignOffset', 'fallbackAxisSide'] as const) {
			expect(general[key]()).toBe(plain[key]());
			expect(general[key]()).not.toBe(GENERAL[key]);
		}
	});

	it.each(['nav', 'menubar'])('keeps only the side of the %s menu', (menu) => {
		const general = settingsOf(`general-${menu}`);
		expect(general.side()).toBe('bottom');
		expect(general.align()).toBe(GENERAL.align);
		expect(general.sideOffset()).toBe(GENERAL.sideOffset);
	});

	it.each(['context', 'nav', 'menubar'])('moves the %s menu with its own helm config', (menu) => {
		expect(settingsOf(`helm-${menu}`).side()).toBe('left');
	});
});
