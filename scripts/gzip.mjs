import {gzip as deflate} from 'pako';

// The zlib inside Node.js differs between builds: the one from nodejs.org and one that uses the
// system zlib, such as Homebrew's, pack the same data to sizes up to 3.4 % apart. This compressor
// is plain JavaScript, so every computer writes the same bytes and measures the same sizes.
export const gzip = (data, memLevel = 8) => Buffer.from(deflate(data, {level: 9, memLevel}));
