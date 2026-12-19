// Device tiering. Runs before React renders and tags <html> so CSS can drop the
// expensive effects (backdrop blur, big blurred layers) where they cost frames.
//   .ff   Firefox: backdrop-filter and big filter layers are CPU-heavy there
//   .lite weak hardware (few cores / low memory / data saver): same design, cheaper paint
const ua = navigator.userAgent;
export const isFirefox = /firefox/i.test(ua);
const cores = navigator.hardwareConcurrency || 4;
const mem = navigator.deviceMemory || 8;
const saveData = navigator.connection?.saveData === true;
export const isLite = cores <= 4 || mem <= 4 || saveData;

const cl = document.documentElement.classList;
if (isFirefox) cl.add("ff");
if (isLite) cl.add("lite");
