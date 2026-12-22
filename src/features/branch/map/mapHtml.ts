import { colors } from '@/shared/theme/colors';
import type { Branch } from '../branches';
import { leafletCss, leafletJs } from './leafletAssets';

/** Free server without a guarantee, fine for a demo: https://operations.osmfoundation.org/policies/tiles/ */
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright';

const PIN_SHAPE = 'M20 48C20 48 38 31 38 19A18 18 0 1 0 2 19C2 31 20 48 20 48Z';
// MaterialCommunityIcons "atm" on a 24 grid.
const PIN_ICON = 'M8.016 9L8.016 10.5L10.266 10.5L10.266 15L11.766 15L11.766 10.5L14.016 10.5L14.016 9ZM6 9L3 9Q2.578 9 2.297 9.281Q2.016 9.563 2.016 9.984L2.016 15L3.516 15L3.516 13.5L5.484 13.5L5.484 15L6.984 15L6.984 9.984Q6.984 9.563 6.703 9.281Q6.422 9 6 9ZM5.484 12L3.516 12L3.516 10.5L5.484 10.5ZM21 9L16.5 9Q16.078 9 15.797 9.281Q15.516 9.563 15.516 9.984L15.516 15L17.016 15L17.016 10.5L18 10.5L18 14.016L19.5 14.016L19.5 10.5L20.484 10.5L20.484 15L21.984 15L21.984 9.984Q21.984 9.563 21.703 9.281Q21.422 9 21 9Z';

const pageCss = `
html, body, #map { height: 100%; margin: 0; }
#map { background: ${colors.divider}; font-family: sans-serif; }
.pin svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 2px 3px rgba(17, 17, 17, 0.25)); }
.user { box-sizing: border-box; border: 3px solid ${colors.white}; border-radius: 50%; background: #3F7CF4; box-shadow: 0 0 0 39px rgba(63, 124, 244, 0.16); }
.leaflet-top.leaflet-right { margin: 6px 14px 0 0; }
.leaflet-touch .leaflet-bar { border: 0; border-radius: 22px; overflow: hidden; box-shadow: 0 2px 6px rgba(17, 17, 17, 0.25); }
.leaflet-touch .leaflet-bar a { width: 44px; height: 44px; line-height: 44px; color: ${colors.ink}; }
.leaflet-container .leaflet-control-attribution { margin: 0; padding: 2px 8px; font-size: 11px; }
`;

/** Text that is safe inside a script tag. */
const toScript = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

/**
 * Runs inside the page, so it is plain JavaScript. It draws the map and does as it is told: which pin is selected and
 * what is in view is decided by the app, through `window.wondrMap` (see mapBridge.ts).
 */
export const mapScript = (branches: Branch[]) => `
(function () {
  function send(message) { window.ReactNativeWebView.postMessage(JSON.stringify(message)); }
  function latLng(point) { return [point.latitude, point.longitude]; }

  var map = L.map('map', { zoomControl: false, attributionControl: false, minZoom: 5, maxZoom: 19 });
  L.control.attribution({ position: 'topleft', prefix: false }).addTo(map);
  L.control.zoom({ position: 'topright', zoomInTitle: 'Perbesar peta', zoomOutTitle: 'Perkecil peta' }).addTo(map);

  // Tiles that failed stay empty, so the first batch that loads again also redraws them.
  var tiles = L.tileLayer(${toScript(TILE_URL)}, {
    maxZoom: 19,
    attribution: '\\u00a9 <a href="${OSM_COPYRIGHT_URL}">OpenStreetMap contributors</a>'
  });
  var errors = 0;
  var failed = false;
  tiles.on('loading', function () { errors = 0; });
  tiles.on('tileerror', function () { errors += 1; });
  tiles.on('load', function () {
    if (errors > 0) { failed = true; send({ type: 'tilesFailed' }); return; }
    if (failed) { failed = false; tiles.redraw(); return; }
    send({ type: 'tilesLoaded' });
  });

  function pinIcon(selected) {
    var size = selected ? [52, 65] : [40, 50];
    return L.divIcon({
      className: 'pin',
      iconSize: size,
      iconAnchor: [size[0] / 2, size[1]],
      html: '<svg viewBox="0 0 40 50"><path d="${PIN_SHAPE}" stroke="${colors.white}" stroke-width="2" fill="'
        + (selected ? '${colors.orange}' : '${colors.turquoise}')
        + '"/><path transform="translate(8 7)" d="${PIN_ICON}" fill="${colors.ink}"/></svg>'
    });
  }

  var pins = {};
  var selectedId = null;
  ${toScript(branches.map(({ id, name, latitude, longitude }) => ({ id, name, latitude, longitude })))}.forEach(function (branch) {
    pins[branch.id] = L.marker(latLng(branch), { icon: pinIcon(false), title: branch.name })
      .on('click', function () { send({ type: 'pinPress', id: branch.id }); })
      .addTo(map);
  });
  map.on('click', function () { send({ type: 'mapPress' }); });

  function drawPin(id, selected) {
    if (!pins[id]) return;
    pins[id].setIcon(pinIcon(selected)).setZIndexOffset(selected ? 1000 : 0);
  }

  var user = L.marker([0, 0], {
    icon: L.divIcon({ className: 'user', iconSize: [18, 18] }),
    interactive: false, keyboard: false, zIndexOffset: -1000
  });

  window.wondrMap = {
    setSelected: function (id) {
      if (id === selectedId) return;
      drawPin(selectedId, false);
      drawPin(id, true);
      selectedId = id;
    },
    setUser: function (point) {
      if (point) user.setLatLng(latLng(point)).addTo(map);
      else user.remove();
    },
    // The card covers the bottom of the map: the points go in the part that is left.
    focus: function (points, bottom) {
      if (points.length === 0) return;
      var covered = Math.max(0, Math.min(bottom, map.getSize().y - 200));
      map.fitBounds(L.latLngBounds(points.map(latLng)), {
        paddingTopLeft: [40, 80], paddingBottomRight: [40, covered + 24], maxZoom: 16
      });
    },
    reloadTiles: function () { failed = false; tiles.redraw(); }
  };

  // The WebView can start without a size. Leaflet would remember that size, so do not ask Leaflet for it here.
  function start() {
    if (map.getContainer().clientHeight === 0) return;
    window.removeEventListener('resize', start);
    map.setView([-6.186, 106.826], 13);
    tiles.addTo(map);
    send({ type: 'ready' });
  }
  window.addEventListener('resize', start);
  start();
})();
`;

/** The whole map page. Everything but the map images is inside it. */
export const buildMapHtml = (branches: Branch[]) => `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>${leafletCss}${pageCss}</style>
</head>
<body>
<div id="map"></div>
<script>${leafletJs}</script>
<script>${mapScript(branches)}</script>
</body>
</html>`;
