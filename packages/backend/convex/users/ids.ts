const WORKOS_USER_ID_BRAND: unique symbol = Symbol('WorkOSUserId');

export type WorkOSUserId = string & {
  readonly [WORKOS_USER_ID_BRAND]: true;
};

export const makeWorkOSUserId = (value: string): WorkOSUserId =>
  value as WorkOSUserId;

export const isWorkOSUserId = (value: unknown): value is WorkOSUserId =>
  typeof value === 'string';
