export interface ParsedVideoSource {
  kind: 'youtube' | 'vimeo' | 'direct' | 'external';
  embedUrl?: string;
  externalUrl: string;
}

export function parseSafeVideoUrl(rawUrl: string): ParsedVideoSource | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }

    const host = parsed.hostname.toLowerCase();
    // YouTube
    if (host.includes('youtube.com') || host === 'youtu.be') {
      let videoId = '';
      if (host === 'youtu.be') {
        videoId = parsed.pathname.replace(/^\//, '').split('/')[0] || '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return {
          kind: 'youtube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
          externalUrl: parsed.toString(),
        };
      }
    }

    // Vimeo
    if (host.includes('vimeo.com')) {
      const match = parsed.pathname.match(/\/(\d{5,15})/);
      if (match?.[1]) {
        return {
          kind: 'vimeo',
          embedUrl: `https://player.vimeo.com/video/${match[1]}`,
          externalUrl: parsed.toString(),
        };
      }
    }

    // Direct MP4 / WebM
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
      return {
        kind: 'direct',
        embedUrl: parsed.toString(),
        externalUrl: parsed.toString(),
      };
    }

    return {
      kind: 'external',
      externalUrl: parsed.toString(),
    };
  } catch {
    return null;
  }
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface ParsedGpxSummary {
  title: string;
  distanceKm: number;
  durationMinutes: number;
  elevationGainM: number;
  routePoints: { x: number; y: number }[];
}

export function parseGpxXml(xmlText: string): ParsedGpxSummary {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('File GPX tidak valid atau rusak.');
  }

  const nameNode = doc.querySelector('trk > name') || doc.querySelector('metadata > name');
  const title = nameNode?.textContent?.trim() || 'Aktivitas GPX Impor';

  const trkpts = Array.from(doc.querySelectorAll('trkpt'));
  if (trkpts.length < 2) {
    throw new Error('File GPX minimal harus memiliki 2 titik koordinat (<trkpt>).');
  }

  const pts = trkpts
    .map((el) => {
      const lat = Number(el.getAttribute('lat'));
      const lon = Number(el.getAttribute('lon'));
      const eleText = el.querySelector('ele')?.textContent;
      const timeText = el.querySelector('time')?.textContent;
      return {
        lat,
        lon,
        ele: eleText ? Number(eleText) : null,
        timeMs: timeText ? Date.parse(timeText) : NaN,
      };
    })
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon));

  if (pts.length < 2) {
    throw new Error('Koordinat GPS di dalam file GPX tidak valid.');
  }

  let distanceKm = 0;
  let elevationGainM = 0;
  for (let i = 1; i < pts.length; i++) {
    distanceKm += haversineKm(pts[i - 1].lat, pts[i - 1].lon, pts[i].lat, pts[i].lon);
    if (pts[i - 1].ele !== null && pts[i].ele !== null) {
      const diff = (pts[i].ele as number) - (pts[i - 1].ele as number);
      if (diff > 0 && diff < 100) elevationGainM += diff;
    }
  }

  const validTimes = pts.map((p) => p.timeMs).filter((t) => Number.isFinite(t));
  let durationMinutes = Math.max(10, Math.round(distanceKm * 6.5));
  if (validTimes.length >= 2) {
    const diffMin = (validTimes[validTimes.length - 1] - validTimes[0]) / 60000;
    if (diffMin >= 1 && diffMin <= 600) {
      durationMinutes = Math.round(diffMin);
    }
  }

  // Downsample and normalize route points into 0..100 SVG box
  const lats = pts.map((p) => p.lat);
  const lons = pts.map((p) => p.lon);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const latSpan = Math.max(0.0001, maxLat - minLat);
  const lonSpan = Math.max(0.0001, maxLon - minLon);

  const step = Math.max(1, Math.floor(pts.length / 40));
  const sampled = pts.filter((_, idx) => idx % step === 0 || idx === pts.length - 1);
  const routePoints = sampled.map((p) => ({
    x: Math.round((8 + ((p.lon - minLon) / lonSpan) * 84) * 10) / 10,
    y: Math.round((92 - ((p.lat - minLat) / latSpan) * 84) * 10) / 10,
  }));

  return {
    title,
    distanceKm: Number(distanceKm.toFixed(2)),
    durationMinutes,
    elevationGainM: Math.round(elevationGainM),
    routePoints,
  };
}
