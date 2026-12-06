import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnHoverCardImports } from '../index';
import { find, get, isOpen, parkRealPointer, pointer, settle } from './brn-hover-card-test-helpers';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnHoverCard>
			<div brnHoverCardTrigger tabindex="0" [delay]="0" [closeDelay]="20" data-testid="trigger">
				&#64;spartan
				<button data-testid="child">Follow</button>
			</div>
			<div brnHoverCardContent *brnHoverCardPortal data-testid="content">
				<a href="#inside" data-testid="inside">Profile</a>
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {}

describe('BrnHoverCard and focus', () => {
	beforeEach(parkRealPointer);

	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openByFocus(): Promise<void> {
		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(document.activeElement).toBe(get('trigger'));
		expect(get('trigger').matches(':focus-visible')).toBe(true);
		expect(isOpen('content')).toBe(true);
	}

	it('stays open while focus moves to an element inside the trigger, and closes when it leaves from there [ngpc-15]', async () => {
		await openByFocus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 60);
		expect(document.activeElement).toBe(get('child'));
		expect(isOpen('content')).toBe(true);
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 60);
		expect(document.activeElement).toBe(get('after'));
		expect(find('content')).toBeNull();
	});

	it('stays open when focus moves from the trigger into the card, and closes when it leaves the card [ngpc-16, ngpc-17]', async () => {
		await openByFocus();
		get('inside').focus();
		await settle(fixture, 60);
		expect(isOpen('content')).toBe(true);
		get('after').focus();
		await settle(fixture, 60);
		expect(find('content')).toBeNull();
	});

	it('stays open when focus leaves the card while the pointer is on it', async () => {
		await openByFocus();
		pointer('pointerenter', get('content'));
		get('inside').focus();
		get('after').focus();
		await settle(fixture, 60);
		expect(isOpen('content')).toBe(true);
	});

	it('does not open when a script focuses the trigger after a mouse press elsewhere [ngpc-12]', async () => {
		await userEvent.click(get('after'));
		await userEvent.unhover(get('after'));
		get('trigger').focus();
		await settle(fixture, 40);
		expect(document.activeElement).toBe(get('trigger'));
		expect(get('trigger').matches(':focus-visible')).toBe(false);
		expect(find('content')).toBeNull();
	});

	it('takes a blur on a trigger that never opened anything [ngpc-14]', async () => {
		get('trigger').focus();
		get('trigger').blur();
		await settle(fixture, 40);
		expect(find('content')).toBeNull();
	});

	it('stays closed after Escape when focus comes back to the trigger with the window [pc-44]', async () => {
		await openByFocus();
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();
		const trigger = get('trigger');
		trigger.dispatchEvent(new FocusEvent('blur'));
		trigger.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
		window.dispatchEvent(new FocusEvent('blur'));
		window.dispatchEvent(new FocusEvent('focus'));
		trigger.dispatchEvent(new FocusEvent('focus'));
		trigger.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
		await settle(fixture, 60);
		expect(find('content')).toBeNull();
	});

	it('opens again on the next keyboard focus after such a return', async () => {
		await openByFocus();
		const trigger = get('trigger');
		trigger.dispatchEvent(new FocusEvent('blur'));
		trigger.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
		trigger.dispatchEvent(new FocusEvent('focus'));
		trigger.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
		await settle(fixture, 60);
		expect(find('content')).toBeNull();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(isOpen('content')).toBe(true);
	});
});
