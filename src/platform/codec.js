// @ts-check
// Share-code compression (spec 18.3): canonical JSON -> deflate-raw -> base64url. CompressionStream is a browser (and
// modern Node) feature, which is why this lives in platform/ and not in core/.

/** @param {Uint8Array} bytes @returns {string} */
export function toBase64Url(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** @param {string} text @returns {Uint8Array} */
export function fromBase64Url(text) {
  const b = atob(text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

/** @param {Uint8Array} data @param {'compress'|'decompress'} mode */
async function pipe(data, mode) {
  const stream = new Blob([/** @type {any} */ (data)]).stream().pipeThrough(mode === 'compress' ? new CompressionStream('deflate-raw') : new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Replay text to a share code. @param {string} text @returns {Promise<string>} */
export async function encodeText(text) { return toBase64Url(await pipe(new TextEncoder().encode(text), 'compress')); }

/** A share code back to replay text. @param {string} code @returns {Promise<string>} */
export async function decodeText(code) { return new TextDecoder().decode(await pipe(fromBase64Url(code.trim()), 'decompress')); }
