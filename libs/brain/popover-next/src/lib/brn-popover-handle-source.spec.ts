import { ChangeDetectionStrategy, Component, Directive, Injector, inject, input } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { BrnPopover } from './brn-popover';
import { type BrnPopoverHandle, createBrnPopoverHandle } from './brn-popover-handle';
import { BRN_POPOVER_HANDLE_SOURCE } from './brn-popover-relations';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Directive({
	selector: '[brnWrappingPopover]',
	providers: [
		{
			provide: BRN_POPOVER_HANDLE_SOURCE,
			useFactory: () => {
				const injector = inject(Injector);
				return () => injector.get(WrappingPopover).given()?.popover;
			},
		},
	],
	hostDirectives: [BrnPopover],
})
class WrappingPopover {
	public readonly given = input<{ readonly popover: BrnPopoverHandle } | undefined>(undefined);
}

@Component({
	imports: [BrnPopoverImports, WrappingPopover],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnPopoverTrigger [handle]="wrapped.popover" id="outside">Outside</button>
		<div brnWrappingPopover [given]="wrapped">
			<div brnPopoverPopup *brnPopoverPortal data-testid="content">Content</div>
		</div>
		<div brnWrappingPopover>
			<button brnPopoverTrigger id="inside">Inside</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="own-content">Own</div>
		</div>
	`,
})
class SourceHost {
	public readonly wrapped = { popover: createBrnPopoverHandle() };
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
	}
}

function byId(id: string): HTMLElement {
	const element = document.getElementById(id);
	if (element === null) throw new Error(`no element "${id}"`);
	return element;
}

const find = (testId: string) => document.querySelector(`[data-testid="${testId}"]`);

describe.each(brnChangeDetectionModes)('BrnPopover handle from a primitive that hosts it (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('links the popover to the handle the primitive gives, so a trigger outside it opens it', async () => {
		const fixture = TestBed.createComponent(SourceHost);
		await settle(fixture);
		byId('outside').click();
		await settle(fixture);
		expect(find('content')).not.toBeNull();
		expect(find('own-content')).toBeNull();
		expect(byId('outside').getAttribute('aria-expanded')).toBe('true');
		fixture.componentInstance.wrapped.popover.close();
		await settle(fixture);
		expect(find('content')).toBeNull();
		fixture.destroy();
	});

	it('keeps a popover of its own when the primitive gives no handle', async () => {
		const fixture = TestBed.createComponent(SourceHost);
		await settle(fixture);
		byId('inside').click();
		await settle(fixture);
		expect(find('own-content')).not.toBeNull();
		expect(find('content')).toBeNull();
		fixture.destroy();
	});
});
