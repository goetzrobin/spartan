import { ChangeDetectionStrategy, Component, computed, Directive, forwardRef, input, signal } from '@angular/core';
import { BRN_HOST_ATTRIBUTE_OWNER, type BrnHostAttributes } from '@spartan-ng/brain/core';
import { render, screen } from '@testing-library/angular';
import { BrnButton } from './brn-button';

@Directive({
	selector: '[brnTestPart]',
	providers: [{ provide: BRN_HOST_ATTRIBUTE_OWNER, useExisting: forwardRef(() => TestPart), multi: true }],
	host: {
		'[attr.role]': 'role()',
		'[attr.tabindex]': '_tabIndex()',
		'[attr.disabled]': 'off() ? "" : null',
		'[attr.data-disabled]': 'off() ? "" : null',
	},
})
class TestPart {
	public readonly role = input<string | null>('combobox');
	public readonly off = input(false);
	protected readonly _tabIndex = computed(() => (this.off() ? -1 : 0));
	public readonly hostAttributes: BrnHostAttributes = {
		role: this.role,
		tabIndex: this._tabIndex,
		disabled: this.off,
	};
}

@Directive({
	selector: '[brnTestDisabledPart]',
	providers: [{ provide: BRN_HOST_ATTRIBUTE_OWNER, useExisting: forwardRef(() => TestDisabledPart), multi: true }],
})
class TestDisabledPart {
	public readonly off = input(false);
	public readonly hostAttributes: BrnHostAttributes = { role: null, tabIndex: null, disabled: this.off };
}

const orders = [
	{ name: 'the button first', imports: [BrnButton, TestPart, TestDisabledPart] },
	{ name: 'the part first', imports: [TestPart, TestDisabledPart, BrnButton] },
];

describe.each(orders)('BrnButton on the element of a part that owns attributes, $name', ({ imports }) => {
	@Component({
		imports,
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: `
			<button brnButton brnTestPart data-testid="part" tabindex="5" [role]="role()" [off]="off()">Part</button>
			<span brnButton brnTestDisabledPart data-testid="disabled" [nativeButton]="false" [off]="off()">Disabled</span>
		`,
	})
	class Host {
		public readonly role = signal<string | null>('combobox');
		public readonly off = signal(true);
	}

	it('writes the role, the tabindex and the disabled marks of the part, from the start and later', async () => {
		const { fixture } = await render(Host);
		const part = screen.getByTestId('part');
		expect(part).toHaveAttribute('role', 'combobox');
		expect(part).toHaveAttribute('tabindex', '-1');
		expect(part).toHaveAttribute('disabled', '');
		expect(part).toHaveAttribute('data-disabled', '');
		fixture.componentInstance.off.set(false);
		fixture.componentInstance.role.set(null);
		await fixture.whenStable();
		expect(part).not.toHaveAttribute('role');
		expect(part).toHaveAttribute('tabindex', '0');
		expect(part).not.toHaveAttribute('disabled');
		expect(part).not.toHaveAttribute('data-disabled');
		fixture.componentInstance.off.set(true);
		fixture.componentInstance.role.set('combobox');
		await fixture.whenStable();
		expect(part).toHaveAttribute('role', 'combobox');
		expect(part).toHaveAttribute('tabindex', '-1');
		expect(part).toHaveAttribute('disabled', '');
	});

	it('keeps its own role and tabindex where the part owns the disabled state only', async () => {
		const { fixture } = await render(Host);
		const disabled = screen.getByTestId('disabled');
		expect(disabled).toHaveAttribute('role', 'button');
		expect(disabled).toHaveAttribute('tabindex', '-1');
		expect(disabled).toHaveAttribute('aria-disabled', 'true');
		expect(disabled).toHaveAttribute('data-disabled', '');
		fixture.componentInstance.off.set(false);
		await fixture.whenStable();
		expect(disabled).toHaveAttribute('tabindex', '0');
		expect(disabled).not.toHaveAttribute('aria-disabled');
		expect(disabled).not.toHaveAttribute('data-disabled');
	});
});

describe('BrnButton on the element of a disabled part', () => {
	it('blocks a click on a custom host and lets it through when the part is enabled again', async () => {
		const off = signal(true);
		const clicked = vi.fn();
		const { fixture } = await render(
			`<span brnButton brnTestDisabledPart [nativeButton]="false" [off]="off()" (click)="clicked()">Custom</span>`,
			{ imports: [BrnButton, TestDisabledPart], componentProperties: { off, clicked } },
		);
		const custom = screen.getByText('Custom');
		custom.click();
		expect(clicked).not.toHaveBeenCalled();
		off.set(false);
		await fixture.whenStable();
		custom.click();
		expect(clicked).toHaveBeenCalledTimes(1);
	});

	it('is fully disabled, also with focusableWhenDisabled', async () => {
		await render(`<button brnButton brnTestDisabledPart focusableWhenDisabled [off]="true">Native</button>`, {
			imports: [BrnButton, TestDisabledPart],
		});
		const native = screen.getByText('Native');
		expect(native).toHaveAttribute('disabled', '');
		expect(native).not.toHaveAttribute('aria-disabled');
	});
});

describe('BrnButton on an element with two parts that own attributes', () => {
	it('throws, because only one part may own them', async () => {
		await expect(
			render(`<button brnButton brnTestPart brnTestDisabledPart>Two</button>`, {
				imports: [BrnButton, TestPart, TestDisabledPart],
			}),
		).rejects.toThrow(
			'2 parts on one element own its role, tabindex and disabled attributes. Only one part may own them. Fix: keep one of these parts on the element that has `brnButton`.',
		);
	});
});
