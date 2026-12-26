import type { Page } from '@playwright/test';

/** Google's loader is real; only the script it downloads is replaced */
export const fakeGoogle = async (page: Page) => {
  await page.route('**/functions/v1/get-google-maps-token', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"apiKey":"test"}' }));
  await page.route('https://maps.googleapis.com/**', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: `(() => {
    const listen = function (name, fn) { (this.on ??= {})[name] = fn; };
    class Map { constructor(el) { el.dataset.drawn = 'yes'; el.addEventListener('click', () => this.on.click({ latLng: { lat: () => 3.76, lng: () => 8.79 } })); } }
    class Marker { constructor() { (window.markers ??= []).push(this); } setPosition() {} setMap() {} }
    class InfoWindow {
      constructor(options) { this.content = options.content; }
      close() {}
      // As Google does: text is put in as HTML
      open() { const el = document.createElement('div'); el.dataset.testid = 'map-popup'; if (typeof this.content === 'string') el.innerHTML = this.content; else el.append(this.content); document.body.append(el); }
    }
    class Size {} class Point {}
    Map.prototype.addListener = Marker.prototype.addListener = listen;
    Object.assign(google.maps, { Map, Marker, InfoWindow, Size, Point, MapTypeId: {}, event: { clearInstanceListeners() {} }, importLibrary: async () => ({}) });
    const done = new URL(document.querySelector('script[src*="maps.googleapis.com"]').src).searchParams.get('callback');
    done.split('.').reduce((o, k) => o[k], window)();
  })()` }));
};
