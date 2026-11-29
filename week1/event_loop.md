# Event Loop

### 1. What is an event loop

The event loop is what allows Node.js to perform non-blocking I/O operations without blocking the main thread

### 2. Why an event loop exists

With respect to a typical backend system most of the work is network related like waiting for the disk or waiting for the response of another server to get the response now these tasks are not compute heavy rather network heavy, here the server has to wait for some time without performing any work

There are two ways to deal with it

1> Thread per request -> Each request gets an OS thread which is responsible for recieving the response and it goes to sleep while waiting for an I/O but every thread costs some memory around 1MB of stack reserved and context switches, so at scale lets say there are 10k requests means 10k threads consuming a lot of memory

2> Event-driven, non blocking I/O -> In this approach a single thread starts the I/O process but it does not wait for the response to comeback but handles it to the OS kernel, which tells it later when the task is done, hence even at scale around 10k requests at the same moment a single thread is only used which reduces significant memory

Hence this makes Node.js as concurrent and not parallel means if many operations are in progress at once, but only one piece is executed by javascript

### The architecture

1> V8 -> Javascript engine for chrome it does all the compiling and running of the code it owns the call stack and heap and owns the promise microtask queue, but knows nothing about the files, sockets or timers
2> Node.js core -> It contains (fs, net, http, crypto) and other system call functions which we use via the apis, it also has the process.nextTick queue
3> libuv -> C library which handles the event loop provides worker threads for performing compute intensive work
4> OS kernel -> The OS kernel does the I/O, On Linux libuv watches sockets with epoll, on macOS and BSD with kqueue, on Windows with IOCP.

### Phases of event loop

There are six phases and each phase holds a callback that needs to be executed in the call stack

<p align="center">
  <img src="image.png" width="720" alt="Event loop phases: timer, I/O, check and close queues, with the microtask queue (nextTick and promise) drained between each phase">
</p>

1. Timer queue -> holds the callback for the timeouts (setTimeout and setInterval)
2. I/O queue -> holds the callbacks associated with async method (fs, http) etc
3. check queue -> holds the callback associdated with the setImmediate function
4. close queue -> holds callback associdated with the closing of async tasks like sockets, http server
5. nextTick queue -> callback associdated with process.nextTick function
6. promise qyeye -> callbacks associdated with the native Promise in javascript

The four queues timer, I/O, check and close are part of the libuv, while the two microtask queue are not the part of libuv, but they are still a part of the Node runtime and are in the order of execution of callbacks

### How the execution takes place

The priority is given first to all the synchronous code once the call stack is empty the event loop comes into play
It executes the callback in a particular order

1. Any callback in the microtask queue is executed first, the nextTick queue is executed first then the promise queue
2. All callbacks in the timer queue (a min-heap) which are executed whose timer callbacks are not ready to be processed
3. Callbacks in the microtask queue (if present) are executed after every callback in the timer queue. First, tasks in the nextTick queue, and then tasks in the promise queue.
4. Callbacks in the I/O queue is executed
5. Callbacks in the microtask queues are executed, starting with the nextTickQueue and then the Promise queue
6. All callbacks in the check queue are executed
7. Callbacks in the microtask queues (if present) are executed after every callback in the check queue. First, tasks in the nextTick queue, and then tasks in the promise queue.
8. Callbacks in the close queue are executed
9. For one final time in the same loop, the microtask queues are executed. First, tasks in the nextTick queue, and then tasks in the promise queue.

If there are no more callbacks left to be processed then the loop exits if there are more callbacks tobe processed then it continues the same step

```typescript
function spin() {
  process.nextTick(spin);
}

spin();
setTimeout(() => console.log("never printed"), 0);
```

Because the queue drains completely, a microtask that keep scheduling another microtask is an never ending loop, so the timers never fire, socket never get read, the process looks frozen using 100% CPU

### CommonJS vs ESM: why the order changes

The same two lines can print in a different order depending on the module system

```typescript
Promise.resolve().then(() => console.log("1"));
process.nextTick(() => console.log("2"));
```

- CommonJS (`require`, `.js`/`.cjs`) -> prints `2 1`
- ESM (`import`, `.mjs` or `"type": "module"`) -> prints `1 2`

Why: in CommonJS the file runs as plain synchronous code. When it finishes, the call stack is empty and Node drains the nextTick queue first, then the promise queue, as described above

In ESM the module is loaded asynchronously, so its top-level code is itself running inside a promise job (a microtask). When the sync code ends we are still inside the promise queue, so V8 keeps draining it and the `.then` callback runs first. Only after the promise queue is empty does Node get the chance to run the nextTick queue

Rule of thumb: nextTick before promises is only guaranteed in CommonJS top-level code. In ESM (and inside any `.then` or `async` function) promises already queued run before nextTick. The libuv phases (timers, I/O, check, close) work the same in both
