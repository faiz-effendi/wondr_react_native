import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, cleanup, screen, userEvent } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { Linking } from 'react-native';
import type { WebViewProps } from 'react-native-webview';
import { renderScreen } from '@/testing/renderScreen';
import NearestBranchScreen from '../screens/nearestBranchScreen';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));

// Stands in for the map page: it records the commands of the app, and the test sends its messages.
const mockCommands: string[] = [];
let mockMap: WebViewProps = {};
jest.mock('react-native-webview', () => {
  const { useImperativeHandle } = jest.requireActual<typeof import('react')>('react');
  return {
    WebView: ({ ref, ...props }: WebViewProps & { ref: React.Ref<{ injectJavaScript: (script: string) => void }> }) => {
      mockMap = props;
      useImperativeHandle(ref, () => ({ injectJavaScript: script => { mockCommands.push(script); } }), []);
      return null;
    },
  };
});

const onBack = jest.fn();
let clearCache = () => {};
async function openScreen() {
  const { queryClient } = await renderScreen(<NearestBranchScreen onBack={onBack} />);
  clearCache = () => queryClient.clear();
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const searchField = () => screen.getByLabelText('Cari kantor cabang');
const openURL = jest.spyOn(Linking, 'openURL');

const allowLocation = (granted: boolean) => {
  const answer = { granted, canAskAgain: true } as Location.LocationPermissionResponse;
  jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(answer);
  jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue(answer);
};
const mapSends = (message: object) => act(async () => {
  const event = { nativeEvent: { data: JSON.stringify(message) } } as Parameters<NonNullable<WebViewProps['onMessage']>>[0];
  mockMap.onMessage?.(event);
});

beforeEach(() => {
  jest.clearAllMocks();
  mockCommands.length = 0;
  openURL.mockReset().mockResolvedValue(undefined);
  allowLocation(true);
  // A made-up position in central Jakarta (Monas).
  jest.mocked(Location.getLastKnownPositionAsync)
    .mockResolvedValue({ coords: { latitude: -6.1754, longitude: 106.8272 }, timestamp: 0 } as Location.LocationObject);
});

afterEach(async () => {
  await cleanup();
  // The list of branches is kept for a day, and its timer would keep Jest running.
  clearCache();
});

describe('NearestBranchScreen', () => {
  test('sorts the branches by distance from the user', async () => {
    // Act
    await openScreen();

    // Assert
    expect(await screen.findByText('Terdekat dari kamu')).toBeTruthy();
    expect(screen.getByText('8 kantor cabang')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^KC/ })[0]).toBe(button(/^KC Gambir/));
  });

  test('works without permission for the location', async () => {
    // Arrange
    const user = userEvent.setup();
    allowLocation(false);

    // Act
    await openScreen();

    // Assert
    expect(await screen.findByText('Kantor cabang BNI')).toBeTruthy();
    expect(screen.getByText('8 kantor cabang')).toBeTruthy();

    // Act
    await user.press(button('Lokasi saya'));

    // Assert
    expect(await screen.findByText('Lokasimu belum ditemukan. Cek izin lokasi dan GPS.')).toBeTruthy();
  });

  describe('the search', () => {
    test('shows the branches that match', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();
      await screen.findByText('Terdekat dari kamu');

      // Act
      await user.type(searchField(), 'kramat');

      // Assert
      expect(screen.getByText('1 kantor cabang')).toBeTruthy();
      expect(button(/^KC Kramat/)).toBeTruthy();
    });

    test('says so when nothing matches', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();
      await screen.findByText('Terdekat dari kamu');

      // Act
      await user.type(searchField(), 'bandung');

      // Assert
      expect(screen.getByText('Cabang tidak ditemukan')).toBeTruthy();
    });
  });

  describe('a branch', () => {
    test('opens from the list with its phone number, and can be called and closed', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();
      await screen.findByText('Terdekat dari kamu');

      // Act
      await user.press(button(/^KC Kramat/));

      // Assert
      expect(screen.getByLabelText('Telepon: (021) 2301137')).toBeTruthy();

      // Act
      await user.press(button('Telepon'));

      // Assert
      expect(openURL).toHaveBeenCalledWith('tel:0212301137');

      // Act
      await user.press(button('Tutup detail cabang'));

      // Assert
      expect(screen.getByText('8 kantor cabang')).toBeTruthy();
    });

    test('opens from its pin on the map', async () => {
      // Arrange
      await openScreen();
      await screen.findByText('Terdekat dari kamu');
      await mapSends({ type: 'ready' });

      // Act
      await mapSends({ type: 'pinPress', id: 'kramat' });

      // Assert
      expect(button('Petunjuk arah')).toBeTruthy();
      expect(mockCommands).toContain('window.wondrMap.setSelected("kramat"); true;');
    });

    test('says so when the directions cannot be opened', async () => {
      // Arrange
      const user = userEvent.setup();
      openURL.mockRejectedValue(new Error('no app'));
      await openScreen();
      await screen.findByText('Terdekat dari kamu');
      await user.press(button(/^KC Kramat/));

      // Act
      await user.press(button('Petunjuk arah'));

      // Assert
      expect(screen.getByText('Petunjuk arah belum bisa dibuka.')).toBeTruthy();
    });
  });

  test('"Coba lagi" loads the map images again', async () => {
    // Arrange
    const user = userEvent.setup();
    await openScreen();
    await screen.findByText('Terdekat dari kamu');
    await mapSends({ type: 'tilesFailed' });
    expect(screen.getByText('Peta belum bisa dimuat. Cek koneksi internetmu.')).toBeTruthy();

    // Act
    await user.press(button('Coba lagi'));

    // Assert
    expect(mockCommands).toContain('window.wondrMap.reloadTiles(); true;');

    // Act
    await mapSends({ type: 'tilesLoaded' });

    // Assert
    expect(screen.queryByText('Peta belum bisa dimuat. Cek koneksi internetmu.')).toBeNull();
  });
});
