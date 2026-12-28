import {
	ChangeDetectionStrategy,
	Component,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
} from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogService, BrnDialogTitle } from '../index';
import { get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogTitle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<h2 brnDialogTitle>From the service</h2>
		<input data-testid="field" />
	`,
})
class Content {}

@Component({
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="opener">Opener</button>
		<p data-testid="text" style="position: fixed; top: 300px; left: 20px">Plain text of the page</p>
	`,
})
class Page {}

describe.each([
	{ mode: 'zone', providers: [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }] },
	{ mode: 'zoneless', providers: [provideZonelessChangeDetection()] },
])('a service dialog that closes on the press, $mode', ({ providers }) => {
	it('returns the focus to what opened it, although its view is destroyed at once', async () => {
		TestBed.configureTestingModule({ providers: [...providers, provideBrnPopoverConfig({ outsidePress: 'sloppy' })] });
		const fixture = TestBed.createComponent(Page);
		await settle(fixture);
		get('opener').focus();
		TestBed.inject(BrnDialogService).open(Content, { modal: false });
		await vi.waitFor(() => expect(document.activeElement).toBe(get('field')));

		await userEvent.click(get('text'));

		await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());
		await vi.waitFor(() => expect(document.activeElement).toBe(get('opener')));
		fixture.destroy();
	});
});
