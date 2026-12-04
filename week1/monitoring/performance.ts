import { performance } from "node:perf_hooks";
import { monitorEventLoopDelay } from "node:perf_hooks";

// Two types of clocks

/*
System Clock
-> Represent Real world time
-> Usually synchronized forward or backward by using NTP(Network Time Protocol)
-> Can be adjusted by operating system

For example, suppose your server's clock is 10:00 AM.

An administrator or NTP synchronization adjusts it to 9:59 AM.
*/

/*
Monotonic Clock
-> It always progress forwards
-> It measures the passage of time rather than actual date or time
*/

// High Resolution Time API -> Provides submilliseconds time measurements using monotonic timestamp

const apiUrl = "https://jsonplaceholder.typicode.com/photos";

interface Result {
  albumId: number;
  id: number;
  title: string;
  urll: string;
  thumbnailUrl: string;
}

const doTask = async () => {
  let timer: undefined | NodeJS.Timeout;

  const deadline = new Promise<"timeout">(
    (resolve) =>
      (timer = setTimeout(() => {
        resolve("timeout");
      }, 5000)),
  );

  try {
    const getComments = await Promise.race([fetch(apiUrl), deadline]);
    if (getComments == "timeout") {
      console.log("Timeout");
      return;
    }
    const result: Result[] = await getComments.json();

    for (let i = 0; i < result.length; i++) {
      result.sort((a, b) => b.id - a.id);
    }

    return result;
  } catch (err: unknown) {
    console.log("Error occured", err);
  } finally {
    clearTimeout(timer);
  }
};

const startTime = Date.now();
await doTask();
console.log(`Task Done in ${Date.now() - startTime} ms`);
const startTime2 = performance.now();
await doTask();
(console.log(`Task Done in ${performance.now() - startTime2} ms`),
  // performance.now() -> Time elasped since the time of the nodeProcess initialization
  console.log(performance));

/*
Performance {
  nodeTiming: PerformanceNodeTiming {
    name: 'node',
    entryType: 'node',
    startTime: 0,
    duration: 37.30075,
    nodeStart: 2.028249740600586,
    v8Start: 6.941374778747559,
    bootstrapComplete: 17.060041904449463, -> Time taken Nodejs environment to finish the complete setup and start executig the scripts
    environment: 14.224332809448242,
    loopStart: -1, -> Timestamp when the event loop started
    loopExit: -1, -> Timestamp when the event loop exited; a value of -1 suggests ot was still active at the time of recording
    idleTime: 0 -> Amount of time the event loop spent idle
  },
  timeOrigin: 1796383472716.946
}
*/

const options = {
  detail: {
    apiUrl,
  },
};
const mark1 = performance.mark("mark_fetch_start", options);
await fetch(apiUrl);
const mark2 = performance.mark("mark_fetch_end", options);

console.log(mark1);
console.log(mark2);

//In this example, the startTime for each PerformanceMark object reflects a high-resolution timestamp, akin to what performance.now() provides. The duration for such objects is always zero since they represent specific moments in time.
// we can use detail property to add more information
console.log(performance.getEntries());
// Remove only `PerformanceMark` objects named `mark_fetch_start`
performance.clearMarks("mark_fetch_start");
console.log(performance.getEntries()); // an array of performance timeline
// Remove all `PerformanceMark` objects
performance.clearMarks();
console.log(performance.getEntries());

//Performance.clearMeasures()
// This function does the same thing as clearMarks() but removes PerformanceMeasure objects instead.

// PerformanceResourceTiming
// It is a specialized tool for capturing network timing data allowing to calculate the duration of network requests

// Managing Resources Buffer Sizes in Node
//The Performance Timeline has a default capacity limit for PerformanceResourceTiming objects, set at 250. To adjust this limit, you can utilize the setResourceTimingBufferSize() method:

performance.setResourceTimingBufferSize(500);
//This command increases the buffer size, allowing up to 500 PerformanceResourceTiming objects to be stored simultaneously in the Performance Timeline.
// To clear existing PerformanceResource Objects

performance.clearResourceTimings();

// dynamically changing the buffersize

performance.addEventListener("resourcetimingbufferfull", (event) => {
  if (performance.getEntriesByType("resource").length < 1000) {
    performance.setResourceTimingBufferSize(1000);
  } else {
    performance.clearResourceTimings();
  }
});
