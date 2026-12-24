import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { createBrnPopoverHandle, toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import { BrnHoverCardImports } from '../index';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<button brnHoverCardTrigger [handle]="handle" id="one">One</button>
		}
	`,
})
class RegisteredHost {
	public readonly handle = createBrnPopoverHandle();
	public readonly shown = signal(true);
}

it('BrnHoverCardTrigger answers with its id while it is registered, and with none once destroyed', async () => {
	const fixture = TestBed.createComponent(RegisteredHost);
	await fixture.whenStable();
	const { handle, shown } = fixture.componentInstance;
	const entry = handle.triggers().get(toBrnTriggerId('one'));
	expect(entry?.registeredAs()).toBe('one');

	shown.set(false);
	await fixture.whenStable();
	expect(entry?.registeredAs()).toBeNull();
});
