const fs = require("fs");

// update_time();
// run_due_timers();

// while (loop_is_alive()) {
//   run_pending_callbacks(); // deffered I/O callbacks
//   run_idle_and_prepare(); // internal
//   timeout = compute_poll_timeout(); // 0 if setImmediate queue
//   poll_for_info(timeout); //  // epoll_wait / kqueue / IOCP, runs I/O callbacks
//   run_check_callbacks(); // setImmediate
//   run_closing_handles(); // 'close' events
//   update_time();
//   run_due_timers(); // setTimeout / setInterval
// }

// Prediction 1
console.log("1");
process.nextTick(() => console.log("2"));
console.log("3");

// 1 3 2
// call stack -> cl_1, empty, process.nextTick(cb), empty, cl_2, empty, event loop now starts

// Predicition 2
// index.js
Promise.resolve().then(() => console.log("1"));
process.nextTick(() => console.log("2"));
// 2 1
// call stack -> promise.resolve.then(cb), empty, process.nextTick(cb), empty, event loop starts

// Predicition 3
process.nextTick(() => console.log("this is process.nextTick 1"));
process.nextTick(() => {
  console.log("this is process.nextTick 2");
  process.nextTick(() => {
    console.log("this is the inner next tick inside the next tick");
  });
});
process.nextTick(() => console.log("this is process.nextTick 3"));

Promise.resolve().then(() => console.log("this is Promise.resolve 1"));
Promise.resolve().then(() => {
  console.log("this is Promise.resolve 2");
  process.nextTick(() => {
    console.log("this is the inner next tick inside Promise then block");
  });
});
Promise.resolve().then(() => console.log("this is Promise.resolve 3"));

// this is process.nextTick 1
// this is process.nextTick 2
// this is process.nextTick 3
// this is the inner next tick inside the next tick
// this is Promise.resolve 1
// this is Promise.resolve 2
// this is Promise.resolve 3
// this is the inner next tick inside Promise then block

// in the last two statements i made a mistake of swapping them now eventough the process.nextTick queue has more priority than promise queue
// but while Node.js is draining or processing a queue it does not see the other queues

// Predicition 4
// index.js
setTimeout(() => console.log("this is setTimeout 1"), 0);
setTimeout(() => console.log("this is setTimeout 2"), 0);
setTimeout(() => console.log("this is setTimeout 3"), 0);

process.nextTick(() => console.log("this is process.nextTick 1"));
process.nextTick(() => {
  console.log("this is process.nextTick 2");
  process.nextTick(() =>
    console.log("this is the inner next tick inside next tick"),
  );
});
process.nextTick(() => console.log("this is process.nextTick 3"));

Promise.resolve().then(() => console.log("this is Promise.resolve 1"));
Promise.resolve().then(() => {
  console.log("this is Promise.resolve 2");
  process.nextTick(() =>
    console.log("this is the inner next tick inside Promise then block"),
  );
});
Promise.resolve().then(() => console.log("this is Promise.resolve 3"));
// this is process.nextTick 1
// this is process.nextTick 2
// this is process.nextTick 3
// this is the inner next tick inside next tick
// this is Promise.resolve 1
// this is Promise.resolve 2
// this is Promise.resolve 3
// this is the inner next tick inside Promise then block
// this is setTimeout 1
// this is setTimeout 2
// this is setTimeout 3

// Predicition 5
// index.js
setTimeout(() => console.log("this is setTimeout 1"), 0);
setTimeout(() => {
  console.log("this is setTimeout 2");
  process.nextTick(() =>
    console.log("this is inner nextTick inside setTimeout"),
  );
}, 0);
setTimeout(() => console.log("this is setTimeout 3"), 0);

process.nextTick(() => console.log("this is process.nextTick 1"));
process.nextTick(() => {
  console.log("this is process.nextTick 2");
  process.nextTick(() =>
    console.log("this is the inner next tick inside next tick"),
  );
});
process.nextTick(() => console.log("this is process.nextTick 3"));

Promise.resolve().then(() => console.log("this is Promise.resolve 1"));
Promise.resolve().then(() => {
  console.log("this is Promise.resolve 2");
  process.nextTick(() =>
    console.log("this is the inner next tick inside Promise then block"),
  );
});
Promise.resolve().then(() => console.log("this is Promise.resolve 3"));
// this is process.nextTick 1
// this is process.nextTick 2
// this is process.nextTick 3
// this is the inner next tick inside next tick
// this is Promise.resolve 1
// this is Promise.resolve 2
// this is Promise.resolve 3
// this is the inner next tick inside Promise then block
// this is setTimeout 1
// this is setTimeout 2
// this is inner nextTick inside setTimeout
// this is setTimeout 3

// Here the swapping did not happen because the rule was only for microtaskqueue and since timer queue does not come under microtask queue so it does not follow

// Predicition 6
setTimeout(() => console.log("this is setTimeout 1"), 1000);
setTimeout(() => console.log("this is setTimeout 2"), 500);
setTimeout(() => console.log("this is setTimeout 3"), 0);
// this is setTimeout 3
// this is setTimeout 2
// this is setTimeout 1

// Predicition 7
fs.readFile(__filename, () => {
  console.log("this is readFile 1");
});

process.nextTick(() => console.log("this is process.nextTick 1"));
Promise.resolve().then(() => console.log("this is Promise.resolve 1"));

// this is process.nextTick 1
// this is Promise.resolve 1
// this is readFile 1

// Prediction 8
setTimeout(() => console.log("this is setTimeout 1"), 0);

fs.readFile(__filename, () => {
  console.log("this is readFile 1");
});

// here we are not certain which is executed first sometimes it is setTimeout first and sometimes it is fs.readFile first
// this happens because whenever we assign a value to the timer in C++ code for the DOM timer it calculates the value which is max(1, userInputTimer in ms)
// so even if we pass 0ms it is converted to 1ms and with a 1ms delay it depends on the execution speed of Node.js
// so when the event loop starts Node.js needs to know what time has elapsed

// Predicition 9

fs.readFile(__filename, () => {
  console.log("this is readFile 1");
});

process.nextTick(() => console.log("this is process.nextTick 1"));
Promise.resolve().then(() => console.log("this is Promise.resolve 1"));
setTimeout(() => console.log("this is setTimeout 1"), 0);

for (let i = 0; i < 2000000000; i++) {}
// this is process.nextTick 1
// this is Promise.resolve 1
// this is setTimeout 1
// this is readFile 1

// Prediction 10

fs.readFile(__filename, () => {
  console.log("this is readFile 1");
});

process.nextTick(() => console.log("this is process.nextTick 1"));
Promise.resolve().then(() => console.log("this is Promise.resolve 1"));
setTimeout(() => console.log("this is setTimeout 1"), 0);
setImmediate(() => console.log("this is setImmediate 1"));

for (let i = 0; i < 2000000000; i++) {}
// this is process.nextTick 1
// this is Promise.resolve 1
// this is setTimeout 1
// this is setImmediate 1
// this is readFile1

// why setImmediate got executed before fs.readFile
// fs.readFile isn't one async operation, it is a chain of operation open -> stat -> read -> close
// Each step goes to the libuv thread pool and next step can only start after the previous step's callack has run on the main thread during the long for loop only the opening of file was finished because the next step need the mainthread to be free

// Predicition 12
fs.readFile(__filename, () => {
  console.log("this is readFile 1");
  setImmediate(() => console.log("this is setImmediate 1"));
});

process.nextTick(() => console.log("this is process.nextTick 1"));
Promise.resolve().then(() => console.log("this is Promise.resolve 1"));
setTimeout(() => console.log("this is setTimeout 1"), 0);

for (let i = 0; i < 2000000000; i++) {}

// this is process.nextTick 1
// this is Promise.resolve 1
// this is setTimeout 1
// this is readFile 1
// this is setImmediate 1

// Predicition 13
setImmediate(() => console.log("this is setImmediate 1"));
setImmediate(() => {
  console.log("this is setImmediate 2");
  process.nextTick(() => console.log("this is process.nextTick 1"));
  Promise.resolve().then(() => console.log("this is Promise.resolve 1"));
});
setImmediate(() => console.log("this is setImmediate 3"));
// this is setImmediate 1
// this is setImmediate 2
// this is process.nextTick 1
// this is Promise.resolve 1
// this is setImmediate 3

// Prediction 14
// index.js
setTimeout(() => console.log("this is setTimeout 1"), 0);
setImmediate(() => console.log("this is setImmediate 1"));

// The order of execution can never be guaranteed when running setTimeout() with a delay of 0ms and the setImmediate() method.

// Prediction 15

const readableStream = fs.createReadStream(__filename);
readableStream.close();

readableStream.on("close", () => {
  console.log("this is from readableStream close event callback");
});
setImmediate(() => console.log("this is setImmediate 1"));
setTimeout(() => console.log("this is setTimeout 1"), 0);
Promise.resolve().then(() => console.log("this is Promise.resolve 1"));
process.nextTick(() => console.log("this is process.nextTick 1"));
// this is process.nextTick 1
// this is Promise.resolve 1
// this is setTimeout 1
// this is setImmediate 1
// this is from readableStream close event callback
