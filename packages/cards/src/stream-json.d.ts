declare module 'stream-json' {
  import type { Transform } from 'node:stream';
  const StreamJson: { parser: (opts?: object) => Transform };
  export default StreamJson;
}
declare module 'stream-json/streamers/StreamArray.js' {
  import type { Transform } from 'node:stream';
  const StreamArray: { streamArray: (opts?: object) => Transform };
  export default StreamArray;
}
