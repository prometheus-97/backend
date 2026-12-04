import { monitorEventLoopDelay } from "node:perf_hooks";

// monitorEventLoopDelay tells how late is the eventloop
// Node.js sets a timer every 10ms if the eventloop is blocked the timer fires late
// Node records these timings in a histogram, so you can ask for averages and percentiles.
const histogram = monitorEventLoopDelay({
  resolution: 10, // samples every 10ms
});

histogram.enable();

const getMilliseconds = (nanoseconds: number) =>
  Number((nanoseconds / 1e6).toFixed(2));

setTimeout(() => {
  const timingDetails = {
    min: getMilliseconds(histogram.min),
    max: getMilliseconds(histogram.max),
    mean: getMilliseconds(histogram.mean),
    p50: getMilliseconds(histogram.percentile(50)),
    p95: getMilliseconds(histogram.percentile(95)),
    p99: getMilliseconds(histogram.percentile(99)),
  };

  console.log("Event loop delay", timingDetails);

  histogram.reset();
}, 10000);

// eventLoopUtilization -> tells how much is the event loop utilized gives a number between 0 and 1

let last = performance.eventLoopUtilization();

setTimeout(() => {
  const current = performance.eventLoopUtilization();
  const difference = performance.eventLoopUtilization(current, last);
  console.log({
    utilization: Number(current.utilization.toFixed(3)) * 100,
    active: Number(current.active.toFixed(2)),
    idle: Number(current.idle.toFixed(2)),
  });
  last = current;
}, 5000);

// ELU is not CPU usage, if we call fs.readFileSync on a slow disk, the CPU does little but the loop is stuck so ELU counts it active
// if we await on a database query it counts as idle, because the loop is free

// Low Delay + Low ELU:
// Healthy, with plenty of spare capacity.

// Low Delay + High ELU:
// Busy with many small tasks; close to its limit.

// High Delay + Low ELU:
// Occasional long-running blocking tasks,
// such as a huge JSON.parse.

// High Delay + High ELU:
// The event loop is overloaded.
// Too much work is being performed, causing
// significant delays and reduced responsiveness.
