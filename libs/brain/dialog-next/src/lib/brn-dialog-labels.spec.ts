import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDialogImports } from '../index';
import { get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog defaultOpen>
			<div brnDialogContent *brnDialogPortal data-testid="content" style="position: fixed; top: 100px; left: 100px">
				@if (first()) {
					<h2 brnDialogTitle data-testid="first-title">First</h2>
					<p brnDialogDescription data-testid="first-description">First text</p>
				}
				@if (second()) {
					<h2 brnDialogTitle data-testid="second-title" [id]="titleId()">Second</h2>
					<p brnDialogDescription data-testid="second-description" [id]="descriptionId()">Second text</p>
				}
				<button brnDialogClose>Close</button>
			</div>
		</div>
	`,
})
class Host {
	public readonly first = signal(true);
	public readonly second = signal(false);
	public readonly titleId = signal<string | undefined>(undefined);
	public readonly descriptionId = signal<string | undefined>(undefined);
}

describe('BrnDialog title and description', () => {
	let fixture: ComponentFixture<Host>;
	const labelledBy = () => get('content').getAttribute('aria-labelledby');
	const describedBy = () => get('content').getAttribute('aria-describedby');

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('keeps the newer title and description when the older ones are removed [dlg-112, dlg-114]', async () => {
		fixture.componentInstance.second.set(true);
		await settle(fixture);
		expect(labelledBy()).toBe(get('second-title').id);
		expect(describedBy()).toBe(get('second-description').id);

		fixture.componentInstance.first.set(false);
		await settle(fixture);
		expect(labelledBy()).toBe(get('second-title').id);
		expect(describedBy()).toBe(get('second-description').id);
	});

	it('goes back to the older title and description when the newer ones are removed', async () => {
		fixture.componentInstance.second.set(true);
		await settle(fixture);
		fixture.componentInstance.second.set(false);
		await settle(fixture);
		expect(labelledBy()).toBe(get('first-title').id);
		expect(describedBy()).toBe(get('first-description').id);
	});

	it('swaps the title and description for new ones, then drops both attributes when none is left and no trigger opened it [dlg-5, ngdlg-8, ngdlg-9, old-dlg-2]', async () => {
		fixture.componentInstance.first.set(false);
		fixture.componentInstance.second.set(true);
		await settle(fixture);
		expect(labelledBy()).toBe(get('second-title').id);
		expect(describedBy()).toBe(get('second-description').id);

		fixture.componentInstance.second.set(false);
		await settle(fixture);
		expect(get('content').hasAttribute('aria-labelledby')).toBe(false);
		expect(get('content').hasAttribute('aria-describedby')).toBe(false);
	});

	it('follows a title and a description whose id changes after they were created [dlg-111, dlg-113]', async () => {
		fixture.componentInstance.first.set(false);
		fixture.componentInstance.second.set(true);
		await settle(fixture);
		fixture.componentInstance.titleId.set('my-title');
		fixture.componentInstance.descriptionId.set('my-description');
		await settle(fixture);

		expect(get('second-title').id).toBe('my-title');
		expect(labelledBy()).toBe('my-title');
		expect(get('second-description').id).toBe('my-description');
		expect(describedBy()).toBe('my-description');
	});
});

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<p id="external-description">Described elsewhere</p>
		<div brnDialog defaultOpen>
			<div
				brnDialogContent
				*brnDialogPortal
				data-testid="content"
				aria-describedby="external-description"
				style="position: fixed; top: 100px; left: 100px"
			>
				<p brnDialogDescription>Some description</p>
				<button brnDialogClose>Close</button>
			</div>
		</div>
	`,
})
class GivenDescriptionHost {}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog defaultOpen>
			<div brnDialogContent *brnDialogPortal data-testid="content" [aria-describedby]="given()">
				<p brnDialogDescription id="own-description">Some description</p>
			</div>
		</div>
	`,
})
class BoundDescriptionHost {
	public readonly given = signal<string | null>('first');
}

describe('BrnDialog with an aria-describedby of its own', () => {
	it('keeps the aria-describedby written on the content over its description [old-dlg-3]', async () => {
		const fixture = TestBed.createComponent(GivenDescriptionHost);
		await settle(fixture);
		expect(get('content').getAttribute('aria-describedby')).toBe('external-description');
		fixture.destroy();
	});

	it('follows a bound aria-describedby, and falls back to its description when it is null', async () => {
		const fixture = TestBed.createComponent(BoundDescriptionHost);
		await settle(fixture);
		expect(get('content').getAttribute('aria-describedby')).toBe('first');

		fixture.componentInstance.given.set('second');
		await settle(fixture);
		expect(get('content').getAttribute('aria-describedby')).toBe('second');

		fixture.componentInstance.given.set(null);
		await settle(fixture);
		expect(get('content').getAttribute('aria-describedby')).toBe('own-description');
		fixture.destroy();
	});
});
