import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmDialogImports } from '../index';

@Component({
	imports: [HlmDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div *hlmDialogPortal></div>
	`,
})
class OrphanPortal {}

describe('HlmDialogPortal', () => {
	it('names its own primitive in the error of a portal outside its root', () => {
		expect(() => TestBed.createComponent(OrphanPortal)).toThrowError(
			'BrnDialog: *brnDialogPortal must be placed inside an element with brnDialog.',
		);
	});
});
