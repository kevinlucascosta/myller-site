import { issueSignedToken, presignUrl } from '@vercel/blob';

/**
 * Gallery media is stored in a private Vercel Blob store. Nothing in the
 * public API exposes the Blob hostname or pathname: anonymous clients receive
 * a same-origin `/api/v1/gallery/:id/content` URL that re-checks publication
 * status and only then redirects to a short-lived signed URL.
 *
 * Short TTLs bound the residual window where a URL issued before an unpublish
 * can still be fetched. They do not replace the database check on each new
 * request.
 */
export const PUBLIC_MEDIA_URL_TTL_SECONDS = 300;
export const ADMIN_MEDIA_URL_TTL_SECONDS = 900;
const MAX_TTL_SECONDS = 3600;

export function galleryStorageToken(): string | null {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  return token ? token : null;
}

/** Extracts the `gallery/` pathname from a Vercel Blob URL, if it is ours. */
export function galleryBlobPathname(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'https:') return null;
    if (!url.hostname.endsWith('.blob.vercel-storage.com')) return null;
    const pathname = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    if (!pathname.startsWith('gallery/')) return null;
    if (pathname.includes('..') || pathname.length > 900) return null;
    return pathname;
  } catch {
    return null;
  }
}

function expiry(ttlSeconds: number) {
  const ttl = Math.min(MAX_TTL_SECONDS, Math.max(30, Math.floor(ttlSeconds) || 0));
  return Date.now() + ttl * 1000;
}

/**
 * Signs several gallery pathnames with one delegation request. Returns `null`
 * for entries that are not gallery Blob URLs or when storage is not configured.
 */
export async function signedReadUrls(
  urls: string[],
  ttlSeconds: number,
): Promise<Array<string | null>> {
  const token = galleryStorageToken();
  if (!token || urls.length === 0) return urls.map(() => null);
  const validUntil = expiry(ttlSeconds);
  const signed = await issueSignedToken({
    token,
    pathname: '*',
    operations: ['get'],
    validUntil,
  });
  return Promise.all(
    urls.map(async (rawUrl) => {
      const pathname = galleryBlobPathname(rawUrl);
      if (!pathname) return null;
      const { presignedUrl } = await presignUrl(signed, {
        access: 'private',
        operation: 'get',
        pathname,
        validUntil,
      });
      return presignedUrl;
    }),
  );
}

export async function signedReadUrl(
  rawUrl: string,
  ttlSeconds: number = PUBLIC_MEDIA_URL_TTL_SECONDS,
): Promise<string | null> {
  const [presignedUrl] = await signedReadUrls([rawUrl], ttlSeconds);
  return presignedUrl ?? null;
}
