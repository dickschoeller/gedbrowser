import 'zone.js';
import 'zone.js/testing';

import { getTestBed } from '@angular/core/testing';
import {
  BrowserTestingModule,
  platformBrowserTesting
} from '@angular/platform-browser/testing';
import { beforeEach } from 'vitest';

// Patch XMLHttpRequest request headers tracking and response handling for templates
const originalOpen = XMLHttpRequest.prototype.open;
const originalSend = XMLHttpRequest.prototype.send;
const originalSetRequestHeader = XMLHttpRequest.prototype.setRequestHeader;

// Track headers for each request
const requestHeaders: { [key: number]: { [header: string]: string } } = {};
let requestId = 0;

// WeakMap to store metadata for XMLHttpRequest instances
interface XHRMetadata {
  xhrId: number;
  originalUrl: string;
  originalMethod: string;
}
const xhrMetadata = new WeakMap<XMLHttpRequest, XHRMetadata>();

XMLHttpRequest.prototype.open = function(method: string, url: string, ...args: any[]) {
  const id = requestId++;
  xhrMetadata.set(this, {
    xhrId: id,
    originalUrl: url,
    originalMethod: method
  });
  requestHeaders[id] = {};
  return originalOpen.apply(this, [method, url, ...args]);
};

XMLHttpRequest.prototype.setRequestHeader = function(header: string, value: string) {
  const metadata = xhrMetadata.get(this);
  if (metadata && requestHeaders[metadata.xhrId]) {
    requestHeaders[metadata.xhrId][header] = value;
  }
  return originalSetRequestHeader.apply(this, [header, value]);
};

XMLHttpRequest.prototype.send = function(body?: any) {
  const metadata = xhrMetadata.get(this);
  const url = metadata?.originalUrl || '';
  const self = this;
  
  // For template/stylesheet requests in tests, return empty content
  if ((url.endsWith('.html') || url.endsWith('.css')) && !url.includes('node_modules')) {
    // Schedule response asynchronously like real XHR
    Promise.resolve().then(() => {
      self.status = 200;
      self.statusText = 'OK';
      self.responseText = '';
      self.response = '';
      self.readyState = 4;
      
      // Trigger load event
      const loadEvent = new ProgressEvent('load', { lengthComputable: true, loaded: 0, total: 0 });
      if (self.onload) {
        try {
          self.onload(loadEvent);
        } catch { }
      }
      
      // Trigger readystatechange
      if (self.onreadystatechange) {
        try {
          self.onreadystatechange(new Event('readystatechange'));
        } catch { }
      }
    });
    return;
  }
  
  return originalSend.apply(this, [body]);
};

// Initialize the Angular testing environment
// Guard against multiple initializations when tests run in shared context
// This can happen with --no-isolate or when setupFiles is run multiple times
if (!getTestBed().ngModule) {
  getTestBed().initTestEnvironment(
    BrowserTestingModule,
    platformBrowserTesting()
  );
}

// Reset TestBed before each test to avoid state pollution between tests
// This is especially important when running with --no-isolate
beforeEach(() => {
  getTestBed().resetTestingModule();
});
