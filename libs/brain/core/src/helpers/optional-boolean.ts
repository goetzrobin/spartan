import { booleanAttribute } from '@angular/core';

export function brnOptionalBoolean(value: unknown): boolean | undefined {
	return value === undefined || value === null ? undefined : booleanAttribute(value);
}

export function brnBooleanOrTrue(value: unknown): boolean {
	return brnOptionalBoolean(value) ?? true;
}
