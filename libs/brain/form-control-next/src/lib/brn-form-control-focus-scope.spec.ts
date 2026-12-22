import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	viewChildren,
} from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { BrnFormControl } from './brn-form-control';
import { BrnFormControlRegions } from './brn-form-control-regions';
import {
	BRN_FORM_CONTROL,
	type BrnFormControlFocusScope,
	type BrnFormControlRef,
	provideBrnFormControl,
} from './brn-form-control-token';

const options = {
	idPrefix: 'brn-test-scope-',
	equalProposal: 'refused',
	empty: '',
	parse: (raw: unknown) => (typeof raw === 'string' ? raw : ''),
	equal: (a: string, b: string) => a === b,
} as const;

const parts = `
	<button type="button" data-testid="first" #part>first</button>
	<button type="button" data-testid="second" #part>second</button>
	<button type="button" data-testid="help">help</button>
`;

@Component({
	selector: 'brn-test-host-scope',
	providers: [provideBrnFormControl<string>({ ...options, focusScope: 'host' })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnFormControl, outputs: ['touched'] }],
	template: parts,
})
class TestHostScope {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
}

@Component({
	selector: 'brn-test-default-scope',
	providers: [provideBrnFormControl<string>(options)],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnFormControl, outputs: ['touched'] }],
	template: parts,
})
class TestDefaultScope {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
}

@Component({
	selector: 'brn-test-registered-scope',
	providers: [provideBrnFormControl<string>({ ...options, focusScope: 'registered' })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnFormControl, outputs: ['touched'] }],
	template: parts,
})
class TestRegisteredScope {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
	protected readonly _parts = viewChildren<ElementRef<HTMLElement>>('part');
	protected readonly _registered = afterNextRender(() => {
		for (const part of this._parts()) this.control.focusRegions.register(part.nativeElement);
	});
}

@Directive({ selector: '[brnTestLate]' })
class TestLate {
	private readonly _control = inject(BRN_FORM_CONTROL);
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _unregister = inject(DestroyRef).onDestroy(this._control.focusRegions.register(this._element));
}

@Component({
	selector: 'brn-test-late-scope',
	imports: [TestLate],
	providers: [provideBrnFormControl<string>({ ...options, focusScope: 'registered' })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnFormControl],
	template: `
		@if (shown()) {
			<button type="button" data-testid="late" brnTestLate>late</button>
		}
	`,
})
class TestLateScope {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
	public readonly shown = input(false);
}

const scopes = { default: TestDefaultScope, host: TestHostScope, registered: TestRegisteredScope } as const;

type Step = { readonly to: string; readonly focused: boolean; readonly touched: number };

async function walk(scope: 'default' | BrnFormControlFocusScope): Promise<Step[]> {
	const touched = vi.fn();
	const view = await render(
		`<brn-test-${scope}-scope (touched)="touched()" /><button type="button" data-testid="outside">outside</button>`,
		{ imports: [scopes[scope]], componentProperties: { touched } },
	);
	const { control } = view.fixture.debugElement.children[0]?.componentInstance as TestHostScope;
	return ['first', 'second', 'help', 'first', 'outside', 'help'].map((to) => {
		screen.getByTestId(to).focus();
		return { to, focused: control.focused(), touched: touched.mock.calls.length };
	});
}

describe('BrnFormControl focus scope', () => {
	it.each(['default', 'host'] as const)('takes everything inside the host as the control with %s', async (scope) => {
		expect(await walk(scope)).toEqual([
			{ to: 'first', focused: true, touched: 0 },
			{ to: 'second', focused: true, touched: 0 },
			{ to: 'help', focused: true, touched: 0 },
			{ to: 'first', focused: true, touched: 0 },
			{ to: 'outside', focused: false, touched: 1 },
			{ to: 'help', focused: true, touched: 1 },
		]);
	});

	it('takes only the registered elements as the control with registered', async () => {
		expect(await walk('registered')).toEqual([
			{ to: 'first', focused: true, touched: 0 },
			{ to: 'second', focused: true, touched: 0 },
			{ to: 'help', focused: false, touched: 1 },
			{ to: 'first', focused: true, touched: 1 },
			{ to: 'outside', focused: false, touched: 2 },
			{ to: 'help', focused: false, touched: 2 },
		]);
	});

	describe('with nothing registered', () => {
		const warn = vi.spyOn(console, 'warn');

		beforeEach(() => {
			warn.mockReset();
		});

		afterEach(() => {
			vi.unstubAllGlobals();
		});

		it('warns once', async () => {
			const view = await render(`<brn-test-late-scope [shown]="shown" />`, {
				imports: [TestLateScope],
				componentProperties: { shown: false },
			});
			await view.fixture.whenStable();
			expect(warn.mock.calls).toEqual([
				[
					'BrnFormControl: no focus region is registered. ' +
						"The control was provided with `focusScope: 'registered'`, so it notices no focus, and the field is neither touched nor blurred, until one is registered. " +
						"Fix: register each element that belongs to the control with `focusRegions.register(element)`, or provide `focusScope: 'host'`.",
				],
			]);
		});

		it('does not warn when the elements register in the first render, or when the host counts', async () => {
			await render(`<brn-test-registered-scope /><brn-test-host-scope />`, {
				imports: [TestRegisteredScope, TestHostScope],
			});
			expect(warn).not.toHaveBeenCalled();
		});

		it('takes an element that is registered later as the control, without another warning', async () => {
			const view = await render(`<brn-test-late-scope [shown]="shown" />`, {
				imports: [TestLateScope],
				componentProperties: { shown: false },
			});
			await view.rerender({ componentProperties: { shown: true } });
			const { control } = view.fixture.debugElement.children[0]?.componentInstance as TestLateScope;
			screen.getByTestId('late').focus();
			expect(control.focused()).toBe(true);
			expect(warn).toHaveBeenCalledTimes(1);

			await view.rerender({ componentProperties: { shown: false } });
			expect(control.focused()).toBe(false);
		});

		it('loses its focus when the focused element is unregistered and stays, and only then', async () => {
			const view = await render(`<brn-test-host-scope /><brn-test-registered-scope />`, {
				imports: [TestHostScope, TestRegisteredScope],
			});
			const [host, registered] = view.fixture.debugElement.children.map(
				(child) => (child.componentInstance as TestHostScope).control,
			);
			const [inHost, first] = screen.getAllByTestId('first');
			const second = screen.getAllByTestId('second')[1];
			if (!host || !registered || !inHost || !first || !second) throw new Error('two controls are rendered');

			const extra = registered.focusRegions.register(first);
			second.focus();
			extra();
			expect(registered.focused()).toBe(true);
			second.blur();
			expect(registered.focused()).toBe(false);

			const unregister = host.focusRegions.register(inHost);
			inHost.focus();
			unregister();
			expect(host.focused()).toBe(true);
		});

		it('keeps its focus when an unrelated element is unregistered while a popup holds the focus', async () => {
			const view = await render(`<brn-test-registered-scope /><button data-testid="popup">popup</button>`, {
				imports: [TestRegisteredScope],
			});
			const { control } = view.fixture.debugElement.children[0]?.componentInstance as TestRegisteredScope;
			const unregister = control.focusRegions.register(screen.getByTestId('help'));
			screen.getByTestId('first').focus();
			control.popupChanged({ type: 'popup-opened' });
			screen.getByTestId('popup').focus();
			expect(control.focused()).toBe(true);
			unregister();
			expect(control.focused()).toBe(true);
		});

		it('loses the focus of an element that is registered again while focused, until the next focusin', async () => {
			const view = await render(`<brn-test-registered-scope />`, { imports: [TestRegisteredScope] });
			const { control } = view.fixture.debugElement.children[0]?.componentInstance as TestRegisteredScope;
			const help = screen.getByTestId('help');
			const unregister = control.focusRegions.register(help);
			help.focus();
			expect(control.focused()).toBe(true);
			unregister();
			control.focusRegions.register(help);
			expect(control.focused()).toBe(false);
			help.blur();
			help.focus();
			expect(control.focused()).toBe(true);
		});

		it('warns in development only, and no longer once an element is registered', () => {
			const focus = { focused: vi.fn(), left: vi.fn() };
			const regions = new BrnFormControlRegions(document.createElement('div'), 'registered', focus);
			vi.stubGlobal('ngDevMode', false);
			regions.rendered();
			expect(warn).not.toHaveBeenCalled();
			vi.unstubAllGlobals();
			regions.rendered();
			expect(warn).toHaveBeenCalledTimes(1);
			regions.register(document.createElement('div'));
			regions.rendered();
			expect(warn).toHaveBeenCalledTimes(1);
		});
	});

	describe('with registered elements', () => {
		async function registeredScope() {
			const view = await render(`<brn-test-registered-scope /><button data-testid="outside">outside</button>`, {
				imports: [TestRegisteredScope],
			});
			const { control } = view.fixture.debugElement.children[0]?.componentInstance as TestRegisteredScope;
			return control;
		}

		it('listens on the host alone, so that Angular can replay a focus that came before hydration', async () => {
			const control = await registeredScope();
			const listen = vi.spyOn(HTMLElement.prototype, 'addEventListener');
			control.focusRegions.register(screen.getByTestId('help'));
			expect(listen).not.toHaveBeenCalled();
			listen.mockRestore();
			screen.getByTestId('help').focus();
			expect(control.focused()).toBe(true);
		});

		it('counts the focus of a child of a registered element', async () => {
			const control = await registeredScope();
			const first = screen.getByTestId('first');
			const child = document.createElement('input');
			first.after(child);
			const wrapper = document.createElement('span');
			child.replaceWith(wrapper);
			wrapper.append(child);
			control.focusRegions.register(wrapper);
			child.focus();
			expect(control.focused()).toBe(true);
			screen.getByTestId('outside').focus();
			expect(control.focused()).toBe(false);
		});

		it('sees an element inside the shadow root of a child through that child', async () => {
			const control = await registeredScope();
			const child = document.createElement('div');
			screen.getByTestId('first').after(child);
			const inside = document.createElement('input');
			child.attachShadow({ mode: 'open' }).append(inside);
			control.focusRegions.register(inside);
			inside.focus();
			expect(control.focused()).toBe(true);
			screen.getByTestId('outside').focus();
			expect(control.focused()).toBe(false);
		});

		it('keeps the focus in the host scope when it moves inside a registered element of a shadow root', async () => {
			const touched = vi.fn();
			const view = await render(`<brn-test-host-scope (touched)="touched()" />`, {
				imports: [TestHostScope],
				componentProperties: { touched },
			});
			const { control } = view.fixture.debugElement.children[0]?.componentInstance as TestHostScope;
			const child = document.createElement('div');
			screen.getByTestId('first').after(child);
			const [region, one, two] = ['div', 'button', 'button'].map((tag) => document.createElement(tag));
			if (!region || !one || !two) throw new Error('three elements are made');
			region.append(one, two);
			child.attachShadow({ mode: 'open' }).append(region);
			control.focusRegions.register(region);
			one.focus();
			two.focus();
			expect(control.focused()).toBe(true);
			expect(touched).not.toHaveBeenCalled();
		});

		it('lets an element of the page hold the focus of one that is nested in a shadow root', async () => {
			const control = await registeredScope();
			const outer = document.createElement('div');
			const inner = document.createElement('input');
			outer.attachShadow({ mode: 'open' }).append(inner);
			const around = document.createElement('div');
			around.append(outer);
			screen.getByTestId('first').after(around);
			const unregister = control.focusRegions.register(inner);
			control.focusRegions.register(around);
			inner.focus();
			unregister();
			expect(control.focused()).toBe(true);
		});

		it.each(['outer first', 'inner first'])(
			'lets the outer one of two nested elements hold the focus, %s',
			async (order) => {
				const control = await registeredScope();
				const outer = document.createElement('div');
				const inner = document.createElement('input');
				outer.append(inner);
				screen.getByTestId('first').after(outer);
				if (order === 'outer first') control.focusRegions.register(outer);
				const unregister = control.focusRegions.register(inner);
				if (order === 'inner first') control.focusRegions.register(outer);
				inner.focus();
				unregister();
				expect(control.focused()).toBe(true);
			},
		);

		it('throws for an element outside the control, whose focus the host never sees', async () => {
			const control = await registeredScope();
			expect(() => control.focusRegions.register(screen.getByTestId('outside'))).toThrow(
				'BrnFormControl: the registered element is outside the control. ' +
					"With `focusScope: 'registered'` the control hears the focus on its host only, so it would never notice this element. " +
					"Fix: register an element inside the control, or provide `focusScope: 'host'`.",
			);
		});
	});
});
