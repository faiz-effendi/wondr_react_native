import { beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PermissionsAndroid, Platform } from 'react-native';
import { requestMicPermission } from '../services/micPermission';

const { DENIED, GRANTED, NEVER_ASK_AGAIN } = PermissionsAndroid.RESULTS;
const check = jest.spyOn(PermissionsAndroid, 'check');
const request = jest.spyOn(PermissionsAndroid, 'request');

beforeAll(() => {
  jest.replaceProperty(Platform, 'OS', 'android');
});

beforeEach(() => {
  check.mockReset().mockResolvedValue(false);
  request.mockReset();
});

describe('requestMicPermission', () => {
  it('does not ask when it is already allowed', async () => {
    check.mockResolvedValue(true);
    expect(await requestMicPermission()).toBe('granted');
    expect(request).not.toHaveBeenCalled();
  });

  it.each([
    [GRANTED, 'granted'],
    [DENIED, 'denied'],
    [NEVER_ASK_AGAIN, 'blocked'],
  ] as const)('turns the Android answer %s into %s', async (answer, expected) => {
    request.mockResolvedValue(answer);
    expect(await requestMicPermission()).toBe(expected);
  });
});
