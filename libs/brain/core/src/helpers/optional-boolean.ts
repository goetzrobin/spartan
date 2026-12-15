import { booleanAttribute } from '@angular/core';

/** The transform of a true/false input that a config, a parent or a family default can also set. */
export function brnOptionalBoolean(value: unknown): boolean | undefined {
	return value === undefined || value === null ? undefined : booleanAttribute(value);
}
