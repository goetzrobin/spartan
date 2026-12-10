import { NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { onTestFinished } from 'vitest';
import { BrnButtonAnnouncer } from './brn-button-announcer';

const REGION_DELAY = 100;
const HALF_REGION_DELAY = 50;
const LIFETIME = 7000;

function addButton(id: string): HTMLButtonElement {
	const button = document.createElement('button');
	button.id = id;
	button.textContent = 'Save';
	document.body.appendChild(button);
	onTestFinished(() => button.remove());
	return button;
}

function setup() {
	vi.useFakeTimers();
	const announcer = TestBed.inject(BrnButtonAnnouncer);
	return { announcer, button: addButton('brn-announced-button') };
}

function announcements(): Element[] {
	return Array.from(document.querySelectorAll('[aria-live] [aria-labelledby]'));
}

describe('BrnButtonAnnouncer', () => {
	afterEach(() => {
		vi.useRealTimers();
		TestBed.resetTestingModule();
	});

	it('removes an announcement once it has been read [ngbtn-64]', () => {
		const { announcer } = setup();
		announcer.announceName('brn-announced-button');
		vi.advanceTimersByTime(REGION_DELAY);
		expect(announcements()).toHaveLength(1);

		vi.advanceTimersByTime(LIFETIME);
		expect(announcements()).toHaveLength(0);
	});

	it('skips the announcement when the element left the DOM before it was added [ngbtn-65]', () => {
		const { announcer, button } = setup();
		announcer.announceName('brn-announced-button');
		button.remove();
		vi.advanceTimersByTime(REGION_DELAY);
		expect(announcements()).toHaveLength(0);
	});

	it('keeps announcements in order while a new region is being registered [ngbtn-66]', () => {
		const { announcer } = setup();
		addButton('brn-announced-other');

		announcer.announceName('brn-announced-button');
		vi.advanceTimersByTime(HALF_REGION_DELAY);
		announcer.announceName('brn-announced-other');
		vi.advanceTimersByTime(HALF_REGION_DELAY);

		expect(announcements().map((node) => node.getAttribute('aria-labelledby'))).toEqual([
			'brn-announced-button',
			'brn-announced-other',
		]);
	});

	it('labels the announcement by what names an element named by aria-labelledby [ngbtn-67]', () => {
		const { announcer, button } = setup();
		const label = document.body.appendChild(document.createElement('span'));
		label.id = 'brn-announced-label';
		label.textContent = 'Save changes';
		onTestFinished(() => label.remove());
		button.setAttribute('aria-labelledby', 'brn-announced-label');

		announcer.announceName('brn-announced-button');
		vi.advanceTimersByTime(REGION_DELAY);

		expect(announcements()[0]).toHaveAttribute('aria-labelledby', 'brn-announced-label');
		expect(announcements()[0]).toHaveAccessibleName('Save changes');
	});

	it('labels the announcement by the element when its aria-labelledby names nothing in the page [ngbtn-68]', () => {
		const { announcer, button } = setup();
		button.setAttribute('aria-labelledby', 'brn-missing-label');

		announcer.announceName('brn-announced-button');
		vi.advanceTimersByTime(REGION_DELAY);

		expect(announcements()[0]).toHaveAttribute('aria-labelledby', 'brn-announced-button');
		expect(announcements()[0]).toHaveAccessibleName('Save');
	});

	it('runs its timers outside the Angular zone [ngbtn-69]', () => {
		const { announcer } = setup();
		const runOutsideAngular = vi.spyOn(TestBed.inject(NgZone), 'runOutsideAngular');

		announcer.announceName('brn-announced-button');
		vi.advanceTimersByTime(REGION_DELAY);

		expect(runOutsideAngular).toHaveBeenCalledTimes(2);
	});

	it('removes its live region when the application is destroyed', () => {
		const { announcer } = setup();
		announcer.announceName('brn-announced-button');
		expect(document.querySelectorAll('[aria-live][data-brn-button-announcer]')).toHaveLength(1);

		TestBed.resetTestingModule();

		expect(document.querySelectorAll('[aria-live][data-brn-button-announcer]')).toHaveLength(0);
	});
});
