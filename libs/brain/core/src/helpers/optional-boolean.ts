import { booleanAttribute } from '@angular/core';
import { brnOptional } from './optional';

export function brnOptionalBoolean(value: unknown): boolean | undefined {
	return brnOptional(value) === undefined ? undefined : booleanAttribute(value);
}

export function brnBooleanOrTrue(value: unknown): boolean {
	return brnOptionalBoolean(value) ?? true;
}
