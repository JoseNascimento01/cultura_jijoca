const listeners = new Set();
let activeRequests = 0;
let routeLoading = false;
let routeTimer = null;
let fetchPatched = false;

function isBusy() {
  return activeRequests > 0 || routeLoading;
}

function emit() {
  const busy = isBusy();
  listeners.forEach((fn) => {
    try {
      fn(busy);
    } catch {
      /* ignore listener errors */
    }
  });
}

export function installFetchLoadingInterceptor() {
  if (typeof window === 'undefined' || fetchPatched || typeof window.fetch !== 'function') {
    return;
  }
  fetchPatched = true;
  const originalFetch = window.fetch.bind(window);
  window.fetch = (...args) => {
    activeRequests += 1;
    emit();
    return originalFetch(...args).finally(() => {
      activeRequests = Math.max(0, activeRequests - 1);
      emit();
    });
  };
}

export function triggerRouteLoading(minDurationMs = 320) {
  routeLoading = true;
  emit();
  if (routeTimer) {
    window.clearTimeout(routeTimer);
  }
  routeTimer = window.setTimeout(() => {
    routeLoading = false;
    routeTimer = null;
    emit();
  }, minDurationMs);
}

export function subscribeGlobalLoading(listener) {
  installFetchLoadingInterceptor();
  listeners.add(listener);
  listener(isBusy());
  return () => {
    listeners.delete(listener);
  };
}
