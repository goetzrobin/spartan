import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmSheetImports } from '../index';

@Component({
	imports: [HlmSheetImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div *hlmSheetPortal></div>
	`,
})
class OrphanPortal {}

describe('HlmSheetPortal', () => {
	it('names its own primitive in the error of a portal outside its root', () => {
		expect(() => TestBed.createComponent(OrphanPortal)).toThrowError(
			'BrnSheet: *brnSheetPortal must be placed inside an element with brnSheet.',
		);
	});
});
