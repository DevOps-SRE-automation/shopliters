export const DEFAULT_DURATION_BUCKETS = [
  0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10,
];

const MAX_SUMMARY_SAMPLES = 1024;
const SUMMARY_QUANTILES = [0.5, 0.95, 0.99];

function escapeLabelValue(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/"/g, '\\"');
}

function formatLabels(labels) {
  const entries = Object.entries(labels);
  if (entries.length === 0) return '';
  const body = entries
    .map(([key, value]) => `${key}="${escapeLabelValue(value)}"`)
    .join(',');
  return `{${body}}`;
}

function makeLabelKey(method, route, statusCode) {
  return `${method}\0${route}\0${statusCode}`;
}

function computeQuantile(sortedValues, quantile) {
  if (sortedValues.length === 0) return 0;
  const index = Math.ceil(quantile * sortedValues.length) - 1;
  const clamped = Math.max(0, Math.min(sortedValues.length - 1, index));
  return sortedValues[clamped];
}

export function normalizeRoute(pathname) {
  if (
    pathname === '/' ||
    pathname === '/health' ||
    pathname === '/metrics' ||
    pathname === '/api/categories' ||
    pathname === '/api/products'
  ) {
    return pathname;
  }
  if (/^\/api\/categories\/[^/]+\/products$/.test(pathname)) {
    return '/api/categories/:idOrSlug/products';
  }
  if (/^\/api\/categories\/[^/]+$/.test(pathname)) {
    return '/api/categories/:idOrSlug';
  }
  if (/^\/api\/products\/[^/]+$/.test(pathname)) {
    return '/api/products/:idOrSlug';
  }
  return 'unmatched';
}

export function createMetricsRegistry({
  buckets = DEFAULT_DURATION_BUCKETS,
  maxSummarySamples = MAX_SUMMARY_SAMPLES,
} = {}) {
  const sortedBuckets = [...buckets].sort((a, b) => a - b);
  const requestCounts = new Map();
  const histograms = new Map();
  const summarySamples = [];
  let summaryCursor = 0;
  let summarySum = 0;
  let summaryCount = 0;
  let inFlight = 0;

  function beginRequest() {
    inFlight += 1;
  }

  function recordRequest({ method, route, statusCode, durationSeconds }) {
    inFlight = Math.max(0, inFlight - 1);

    const safeMethod = String(method || 'UNKNOWN').toUpperCase();
    const safeRoute = String(route || 'unmatched');
    const safeStatus = String(statusCode || 0);
    const safeDuration = Math.max(0, Number.isFinite(durationSeconds) ? durationSeconds : 0);
    const key = makeLabelKey(safeMethod, safeRoute, safeStatus);

    const existingCount = requestCounts.get(key);
    if (existingCount) {
      existingCount.value += 1;
    } else {
      requestCounts.set(key, {
        labels: { method: safeMethod, route: safeRoute, status_code: safeStatus },
        value: 1,
      });
    }

    let histogram = histograms.get(key);
    if (!histogram) {
      histogram = {
        labels: { method: safeMethod, route: safeRoute, status_code: safeStatus },
        counts: new Array(sortedBuckets.length).fill(0),
        count: 0,
        sum: 0,
      };
      histograms.set(key, histogram);
    }

    for (let i = 0; i < sortedBuckets.length; i += 1) {
      if (safeDuration <= sortedBuckets[i]) {
        histogram.counts[i] += 1;
      }
    }
    histogram.count += 1;
    histogram.sum += safeDuration;

    summaryCount += 1;
    summarySum += safeDuration;
    if (summarySamples.length < maxSummarySamples) {
      summarySamples.push(safeDuration);
    } else {
      summarySamples[summaryCursor] = safeDuration;
      summaryCursor = (summaryCursor + 1) % maxSummarySamples;
    }
  }

  function render() {
    const lines = [];

    // HTTP requests counter
    lines.push('# HELP http_requests_total Total number of HTTP requests processed.');
    lines.push('# TYPE http_requests_total counter');
    for (const entry of requestCounts.values()) {
      lines.push(`http_requests_total${formatLabels(entry.labels)} ${entry.value}`);
    }

    // In-flight gauge
    lines.push('# HELP http_requests_in_flight Number of HTTP requests currently in flight.');
    lines.push('# TYPE http_requests_in_flight gauge');
    lines.push(`http_requests_in_flight ${inFlight}`);

    // HTTP latency histogram (for PromQL histogram_quantile p95/p99 queries)
    lines.push('# HELP http_request_duration_seconds HTTP request latency in seconds.');
    lines.push('# TYPE http_request_duration_seconds histogram');
    for (const histogram of histograms.values()) {
      for (let i = 0; i < sortedBuckets.length; i += 1) {
        const labels = { ...histogram.labels, le: String(sortedBuckets[i]) };
        lines.push(`http_request_duration_seconds_bucket${formatLabels(labels)} ${histogram.counts[i]}`);
      }
      lines.push(
        `http_request_duration_seconds_bucket${formatLabels({ ...histogram.labels, le: '+Inf' })} ${histogram.count}`,
      );
      lines.push(`http_request_duration_seconds_sum${formatLabels(histogram.labels)} ${histogram.sum}`);
      lines.push(`http_request_duration_seconds_count${formatLabels(histogram.labels)} ${histogram.count}`);
    }

    // Rolling summary quantiles (p50, p95, p99) for direct inspection
    lines.push(
      `# HELP http_request_duration_summary_seconds Rolling HTTP request latency quantiles in seconds (last ${maxSummarySamples} requests).`,
    );
    lines.push('# TYPE http_request_duration_summary_seconds summary');
    const sortedSamples = [...summarySamples].sort((a, b) => a - b);
    for (const q of SUMMARY_QUANTILES) {
      const value = computeQuantile(sortedSamples, q);
      lines.push(`http_request_duration_summary_seconds{quantile="${q}"} ${value}`);
    }
    lines.push(`http_request_duration_summary_seconds_sum ${summarySum}`);
    lines.push(`http_request_duration_summary_seconds_count ${summaryCount}`);

    // Process & Node.js runtime metrics
    const mem = process.memoryUsage();
    lines.push('# HELP process_uptime_seconds Process uptime in seconds.');
    lines.push('# TYPE process_uptime_seconds gauge');
    lines.push(`process_uptime_seconds ${process.uptime()}`);

    lines.push('# HELP process_resident_memory_bytes Resident memory size in bytes.');
    lines.push('# TYPE process_resident_memory_bytes gauge');
    lines.push(`process_resident_memory_bytes ${mem.rss}`);

    lines.push('# HELP nodejs_heap_size_total_bytes Total V8 heap size in bytes.');
    lines.push('# TYPE nodejs_heap_size_total_bytes gauge');
    lines.push(`nodejs_heap_size_total_bytes ${mem.heapTotal}`);

    lines.push('# HELP nodejs_heap_size_used_bytes Used V8 heap size in bytes.');
    lines.push('# TYPE nodejs_heap_size_used_bytes gauge');
    lines.push(`nodejs_heap_size_used_bytes ${mem.heapUsed}`);

    lines.push('# HELP nodejs_external_memory_bytes V8 external memory size in bytes.');
    lines.push('# TYPE nodejs_external_memory_bytes gauge');
    lines.push(`nodejs_external_memory_bytes ${mem.external}`);

    return `${lines.join('\n')}\n`;
  }

  return {
    buckets: sortedBuckets,
    beginRequest,
    recordRequest,
    render,
  };
}

export const PROMETHEUS_CONTENT_TYPE = 'text/plain; version=0.0.4; charset=utf-8';
