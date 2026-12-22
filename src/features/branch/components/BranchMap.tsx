import type { ComponentRef } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';
import { Card, ErrorState } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import type { Branch, Coordinates } from '../branches';
import { mapCommand, parseMapMessage } from '../map/mapBridge';
import { buildMapHtml, OSM_COPYRIGHT_URL } from '../map/mapHtml';

/** The map server requires the app to name itself, and refuses a WebView that looks like a browser. */
const USER_AGENT = 'WondrTraining/1.0';

/** What the map shows. A new object moves the map, also when the points are the same. */
export interface MapView {
  points: Coordinates[];
  /** Height at the bottom that is covered by the card. */
  bottom: number;
}

interface BranchMapProps {
  branches: Branch[];
  selectedId: string | null;
  /** Blue dot. Null while the location is unknown. */
  user: Coordinates | null;
  view: MapView;
  onPinPress: (id: string) => void;
  onMapPress: () => void;
}

/** Leaflet map with a pin for each branch. */
export default function BranchMap({ branches, selectedId, user, view, onPinPress, onMapPress }: BranchMapProps) {
  const { styles } = useScreenStyles(createStyles);
  const webView = useRef<ComponentRef<typeof WebView>>(null);
  // Built once: another source would load the page again.
  const [source] = useState(() => ({ html: buildMapHtml(branches) }));
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pageKey, setPageKey] = useState(0);

  // `ready` is a dependency, so a page that starts again gets everything again.
  useEffect(() => {
    if (ready) webView.current?.injectJavaScript(mapCommand.setSelected(selectedId));
  }, [ready, selectedId]);

  useEffect(() => {
    if (ready) webView.current?.injectJavaScript(mapCommand.setUser(user));
  }, [ready, user]);

  useEffect(() => {
    if (ready) webView.current?.injectJavaScript(mapCommand.focus(view.points, view.bottom));
  }, [ready, view]);

  function handleMessage({ nativeEvent }: WebViewMessageEvent) {
    const message = parseMapMessage(nativeEvent.data);
    switch (message?.type) {
      case 'ready': setReady(true); break;
      case 'pinPress': onPinPress(message.id); break;
      case 'mapPress': onMapPress(); break;
      case 'tilesFailed': setFailed(true); break;
      case 'tilesLoaded': setFailed(false); break;
    }
  }

  /** Only the map page itself opens here. */
  function allowPage(url: string) {
    if (url === OSM_COPYRIGHT_URL) void Linking.openURL(url).catch(() => undefined);
    return url === 'about:blank';
  }

  /** Android can stop the page's process when memory is low. */
  function restart() {
    setReady(false);
    setPageKey(key => key + 1);
  }

  return (
    <View style={styles.map}>
      <WebView
        key={pageKey}
        ref={webView}
        source={source}
        originWhitelist={['*']}
        userAgent={USER_AGENT}
        onMessage={handleMessage}
        onShouldStartLoadWithRequest={({ url }) => allowPage(url)}
        onRenderProcessGone={restart}
        onContentProcessDidTerminate={restart}
        setSupportMultipleWindows={false}
        scrollEnabled={false}
        overScrollMode="never"
        textZoom={100}
        style={styles.page}
      />
      {failed && (
        <Card style={styles.error}>
          <ErrorState
            message="Peta belum bisa dimuat. Cek koneksi internetmu."
            onRetry={() => webView.current?.injectJavaScript(mapCommand.reloadTiles())}
          />
        </Card>
      )}
    </View>
  );
}

const createStyles = (u: number) => StyleSheet.create({
  map: { flex: 1 },
  page: { flex: 1, backgroundColor: colors.divider },
  error: { position: 'absolute', top: 36 * u, left: 24 * u, right: 80 * u, paddingHorizontal: 16 * u },
});
