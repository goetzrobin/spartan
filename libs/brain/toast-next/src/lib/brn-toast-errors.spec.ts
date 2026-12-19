import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BrnToastImports } from '../index';

@Component({
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastViewport></div>
	`,
})
class ViewportOutsideProvider {}

@Component({
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider>
			<div brnToastViewport><h2 brnToastTitle>title</h2></div>
		</div>
	`,
})
class TitleOutsideRoot {}

@Component({
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider>
			<div brnToastViewport><p brnToastDescription>description</p></div>
		</div>
	`,
})
class DescriptionOutsideRoot {}

describe('BrnToast part errors', () => {
	it('throws a descriptive error when rendered outside <Toast.Provider> [toast-181]', () => {
		expect(() => TestBed.createComponent(ViewportOutsideProvider)).toThrow(
			'BrnToastViewport: it is not inside a toast provider. ' +
				'A toast part reads its toasts from the nearest BrnToastProvider. ' +
				'Fix: put the part inside an element with `brnToastProvider`.',
		);
	});

	it('throws a descriptive error when the title is rendered outside <Toast.Root> [toast-162]', () => {
		expect(() => TestBed.createComponent(TitleOutsideRoot)).toThrow(
			'BrnToastTitle: it is not inside a toast root. ' +
				'A toast part reads its toast from the nearest BrnToastRoot. ' +
				'Fix: put the part inside an element with `brnToastRoot`.',
		);
	});

	it('throws a descriptive error when the description is rendered outside <Toast.Root> [toast-162]', () => {
		expect(() => TestBed.createComponent(DescriptionOutsideRoot)).toThrow(
			'BrnToastDescription: it is not inside a toast root.',
		);
	});
});
