import { beforeAll, beforeEach, describe, expect, jest, test } from '@jest/globals';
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
  test('does not ask when it is already allowed', async () => {
    // Arrange
    check.mockResolvedValue(true);

    // Act & Assert
    expect(await requestMicPermission()).toBe('granted');
    expect(request).not.toHaveBeenCalled();
  });

  test.each([
    [GRANTED, 'granted'],
    [DENIED, 'denied'],
    [NEVER_ASK_AGAIN, 'blocked'],
  ] as const)('turns the Android answer %s into %s', async (answer, expected) => {
    // Arrange
    request.mockResolvedValue(answer);

    // Act & Assert
    expect(await requestMicPermission()).toBe(expected);
  });
});
