import type { Provider } from '@angular/core';
import { ControlContainer } from '@angular/forms';

export function provideBrnFormIsolation(): Provider {
	return { provide: ControlContainer, useValue: null };
}
