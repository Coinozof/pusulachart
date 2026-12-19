// Preserve the production origin and allow exactly one explicitly approved HTTPS host.
export function isSiteOrigin(value,primary,alternate) {
  if (typeof value!=='string' || !value) return false;
  if (value===primary) return true;
  if (typeof alternate!=='string' || value!==alternate) return false;
  try {
    const url=new URL(alternate);
    return url.protocol==='https:' && url.origin===alternate && !url.port && url.hostname.includes('.') &&
      !/^\d+\.\d+\.\d+\.\d+$/.test(url.hostname);
  } catch { return false; }
}
