import { ChangeDetectionStrategy, Component, Directive, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports, provideBrnPopoverPositionerClass } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Directive({
	selector: '[brnTestPositionerClass]',
	providers: [provideBrnPopoverPositionerClass('from-token layer')],
})
class TestPositionerClass {}

@Component({
	imports: [BrnPopoverImports, TestPositionerClass],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger data-testid="open-plain">Plain</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="plain">Plain</div>
		</div>
		<div brnPopover>
			<button brnPopoverTrigger data-testid="open-token">Token</button>
			<div brnPopoverContent brnTestPositionerClass *brnPopoverPortal data-testid="token">Token</div>
		</div>
		<div brnPopover>
			<button brnPopoverTrigger data-testid="open-input">Input</button>
			<div
				brnPopoverContent
				brnTestPositionerClass
				*brnPopoverPortal
				[positionerClass]="positionerClass()"
				data-testid="input"
			>
				Input
			</div>
		</div>
	`,
})
class PositionerClassHost {
	public readonly positionerClass = signal('from-input');
}

const positionerOf = (id: string) =>
	document.querySelector<HTMLElement>(`[data-testid="${id}"]`)?.closest<HTMLElement>('[data-brn-popover-positioner]') ??
	null;

async function open(fixture: ComponentFixture<unknown>, name: string): Promise<void> {
	document.querySelector<HTMLElement>(`[data-testid="open-${name}"]`)?.click();
	await settle(fixture);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

describe.each(brnChangeDetectionModes)('BrnPopover positionerClass (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('leaves the positioner without classes when neither the token nor the input gives one', async () => {
		const fixture = TestBed.createComponent(PositionerClassHost);
		await settle(fixture);
		await open(fixture, 'plain');
		expect(positionerOf('plain')?.classList.length).toBe(0);
		fixture.destroy();
	});

	it('takes the default from BRN_POPOVER_POSITIONER_CLASS provided on the content element', async () => {
		const fixture = TestBed.createComponent(PositionerClassHost);
		await settle(fixture);
		await open(fixture, 'token');
		expect([...(positionerOf('token')?.classList ?? [])]).toEqual(['from-token', 'layer']);
		expect(document.querySelector('[data-testid="token"]')?.classList.contains('from-token')).toBe(false);
		fixture.destroy();
	});

	it('puts the positionerClass input on the positioner in place of the token, and follows its changes', async () => {
		const fixture = TestBed.createComponent(PositionerClassHost);
		await settle(fixture);
		await open(fixture, 'input');
		expect([...(positionerOf('input')?.classList ?? [])]).toEqual(['from-input']);
		fixture.componentInstance.positionerClass.set('changed other');
		await settle(fixture);
		expect([...(positionerOf('input')?.classList ?? [])]).toEqual(['changed', 'other']);
		fixture.destroy();
	});
});
