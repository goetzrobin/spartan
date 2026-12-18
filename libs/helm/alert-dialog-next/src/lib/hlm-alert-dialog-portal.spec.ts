import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmAlertDialogImports } from '../index';

@Component({
	imports: [HlmAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div *hlmAlertDialogPortal></div>
	`,
})
class OrphanPortal {}

describe('HlmAlertDialogPortal', () => {
	it('names its own primitive in the error of a portal outside its root', () => {
		expect(() => TestBed.createComponent(OrphanPortal)).toThrowError(
			'BrnAlertDialog: *brnAlertDialogPortal must be placed inside an element with brnAlertDialog.',
		);
	});
});
