import { pbkdf2Sync } from "node:crypto";
import http from "node:http";
import { eventLoopUtilization, monitorEventLoopDelay } from "node:perf_hooks";

const arr = Array.from({ length: 2_000_000 }, () => Math.random());

const histogram = monitorEventLoopDelay({ resolution: 10 });

histogram.enable();

const convertMilliseconds = (nanoseconds: number) =>
  Number((nanoseconds / 1e6).toFixed(0));

setInterval(() => {
  const metrics = {
    min: convertMilliseconds(histogram.min),
    max: convertMilliseconds(histogram.max),
    mean: convertMilliseconds(histogram.mean),
    p50: convertMilliseconds(histogram.percentile(50)),
    p95: convertMilliseconds(histogram.percentile(95)),
    p99: convertMilliseconds(histogram.percentile(99)),
  };

  console.log("Event loop delay", metrics);

  histogram.reset();
}, 5000);

let last = performance.eventLoopUtilization();

setInterval(() => {
  const current = performance.eventLoopUtilization();
  const difference = performance.eventLoopUtilization(current, last);
  console.log({
    utilization: Number(current.utilization.toFixed(3)) * 100,
    active: Number(current.active.toFixed(2)),
    idle: Number(current.idle.toFixed(2)),
  });
  last = current;
}, 5000);

const mb = (bytes: number) => (bytes / 1024 / 1024).toFixed(1) + " MB";

function logMemory(label: string) {
  const m = process.memoryUsage();
  console.log(label, {
    rss: mb(m.rss),
    heapTotal: mb(m.heapTotal),
    heapUsed: mb(m.heapUsed),
    external: mb(m.external),
    arrayBuffers: mb(m.arrayBuffers),
  });
}

const big = {
  users: Array.from({ length: 500_000 }, (_, i) => ({
    id: i,
    name: `user_${i}`,
    email: `user_${i}@example.com`,
    active: i % 2 === 0,
    tags: ["a", "b", "c"],
    profile: { age: 20 + (i % 40), city: "Rourkela", score: Math.random() },
  })),
};

const server = http.createServer((req, res) => {
  if (req.url === "/light") {
    const startTime = performance.now();
    arr.sort((a, b) => a - b);
    console.log(`Task Time: ${performance.now() - startTime} ms`);
    res.end("ok");
  }
  if (req.url === "/medium") {
    const startTime = performance.now();
    for (let i = 0; i < 10; i++) {
      pbkdf2Sync("pw", "salt", 100_000, 512, "sha512");
    }
    console.log(`Task Time: ${performance.now() - startTime} ms`);
    res.end("ok");
  }
  if (req.url === "/heavy") {
    const startTime = performance.now();
    for (let i = 0; i < 100; i++) {
      const json = JSON.stringify(big);
    }
    console.log(`Task Time: ${performance.now() - startTime} ms`);
    res.end("ok");
  }
});

server.listen(3000, () => {
  console.log("Server is listening at PORT 3000");
});

type Task = "light" | "medium" | "heavy";

const loadTest = async (task: Task) => {
  const url = `http://localhost:3000/${task}`;
  const requests = Array.from({ length: 50 }, () => fetch(url));
  logMemory("Before");
  const responses = await Promise.all(requests);
  logMemory("After");
};

loadTest("light");
// Event loop delay { min: 9, max: 611, mean: 15, p50: 11, p95: 39, p99: 52 }
//{ utilization: 31.8, active: 1564.35, idle: 3349.21 }

loadTest("medium");
//Event loop delay { min: 1265, max: 1279, mean: 1273, p50: 1276, p95: 1279, p99: 1279 }
// { utilization: 100, active: 25352.15, idle: 0 }

// loadTest("heavy");
