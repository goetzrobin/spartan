import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { find, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" [open]="true">
			<button brnPopoverTrigger>Trigger</button>
			<div brnPopoverPopup *brnPopoverPortal [id]="popupId()" data-testid="popup">
				<h2 brnPopoverTitle [id]="titleId()" data-testid="title">Title</h2>
				<p brnPopoverDescription [id]="descriptionId()" data-testid="description">Description</p>
			</div>
		</div>
	`,
})
class PartIdsHost {
	public readonly popupId = signal<string | undefined>(undefined);
	public readonly titleId = signal<string | undefined>(undefined);
	public readonly descriptionId = signal<string | undefined>(undefined);
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" [open]="true">
			<button brnPopoverTrigger>Trigger</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				@if (withOld()) {
					<h2 brnPopoverTitle [id]="oldTitleId()">Old</h2>
					<p brnPopoverDescription [id]="oldDescriptionId()">Old</p>
				}
				@if (withNew()) {
					<h2 brnPopoverTitle id="new-title">New</h2>
					<p brnPopoverDescription id="new-description">New</p>
				}
			</div>
		</div>
	`,
})
class TwoLabelsHost {
	public readonly withOld = signal(true);
	public readonly withNew = signal(true);
	public readonly oldTitleId = signal<string | undefined>('old-title');
	public readonly oldDescriptionId = signal<string | undefined>('old-description');
}

describe.each(brnChangeDetectionModes)('BrnPopover part ids (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	describe('prop: id', () => {
		let fixture: ComponentFixture<PartIdsHost>;
		let host: PartIdsHost;

		beforeEach(async () => {
			fixture = TestBed.createComponent(PartIdsHost);
			host = fixture.componentInstance;
			await until(fixture, () => find('popup') !== null);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it('keeps the generated id of the popup when undefined [popup-10]', () => {
			const popup = get('popup');

			expect(popup.id).not.toBe('');
			expect(document.querySelector('[aria-haspopup="dialog"]')?.getAttribute('aria-controls')).toBe(popup.id);
		});

		it('labels the popup element with a custom id [title-5]', async () => {
			host.titleId.set('custom-title');
			await settle(fixture);

			expect(get('title').id).toBe('custom-title');
			expect(get('popup').getAttribute('aria-labelledby')).toBe('custom-title');
		});

		it('keeps the generated id of the title when undefined [title-4]', () => {
			expect(get('title').id).not.toBe('');
			expect(get('popup').getAttribute('aria-labelledby')).toBe(get('title').id);
		});

		it('describes the popup element with a custom id [description-1]', async () => {
			host.descriptionId.set('custom-description');
			await settle(fixture);

			expect(get('description').id).toBe('custom-description');
			expect(get('popup').getAttribute('aria-describedby')).toBe('custom-description');
		});

		it('keeps the generated id of the description when undefined [description-2]', () => {
			expect(get('description').id).not.toBe('');
			expect(get('popup').getAttribute('aria-describedby')).toBe(get('description').id);
		});
	});

	describe.each([
		{
			parts: 'titles',
			attribute: 'aria-labelledby',
			newest: 'new-title',
			clears: 'does not let an older title without an id clear the newer title [title-9]',
			unmounts: 'does not let an older title that unmounts clear the newer title [title-8]',
		},
		{
			parts: 'descriptions',
			attribute: 'aria-describedby',
			newest: 'new-description',
			clears: 'does not let an older description without an id clear the newer description [description-6]',
			unmounts: 'does not let an older description that unmounts clear the newer description [description-5]',
		},
	])('with two $parts', ({ attribute, newest, unmounts, clears }) => {
		let fixture: ComponentFixture<TwoLabelsHost>;
		let host: TwoLabelsHost;

		beforeEach(async () => {
			fixture = TestBed.createComponent(TwoLabelsHost);
			host = fixture.componentInstance;
			await until(fixture, () => find('popup') !== null);
			await settle(fixture);
			expect(get('popup').getAttribute(attribute)).toBe(newest);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it(clears, async () => {
			host.oldTitleId.set(undefined);
			host.oldDescriptionId.set(undefined);
			await settle(fixture);

			expect(get('popup').getAttribute(attribute)).toBe(newest);
		});

		it(unmounts, async () => {
			host.withOld.set(false);
			await settle(fixture);

			expect(get('popup').getAttribute(attribute)).toBe(newest);
		});
	});
});
