// Netlify Function: fetch recent public uploads through YouTube's RSS feed.
// No YouTube Data API key is required.

const CHANNEL_URL = "https://www.youtube.com/@pixelgamin12";
const CHANNEL_HANDLE = "@PIXELGAMIN12";

function response(statusCode, payload) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300"
    },
    body: JSON.stringify(payload)
  };
}

function decodeXml(value = "") {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function getTag(block, tagName) {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = block.match(new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, "i"));
  return match ? decodeXml(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").trim()) : "";
}

export default async () => {
  try {
    // Resolve the channel's permanent UC... ID from its public channel page.
    const channelResponse = await fetch(CHANNEL_URL, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; PixelGamingVideoFeed/1.0)" }
    });
    if (!channelResponse.ok) {
      return response(502, { videos: [], error: `Could not open ${CHANNEL_HANDLE} channel page (HTTP ${channelResponse.status}).` });
    }

    const channelHtml = await channelResponse.text();
    const idMatch = channelHtml.match(/(?:"channelId"\s*:\s*"|"externalId"\s*:\s*"|channel_id=)(UC[A-Za-z0-9_-]{22})/);
    const channelId = idMatch?.[1];
    if (!channelId) {
      return response(502, { videos: [], error: `Could not resolve the channel ID for ${CHANNEL_HANDLE}. YouTube may have changed its page format; try again later.` });
    }

    const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
    const feedResponse = await fetch(feedUrl, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; PixelGamingVideoFeed/1.0)" }
    });
    if (!feedResponse.ok) {
      return response(502, { videos: [], error: `YouTube RSS feed returned HTTP ${feedResponse.status}.` });
    }

    const xml = await feedResponse.text();
    const entries = [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)];
    const videos = entries.map(([_, entry]) => {
      const id = getTag(entry, "yt:videoId");
      return {
        id,
        title: getTag(entry, "title") || "Untitled video",
        published: getTag(entry, "published") || getTag(entry, "updated") || ""
      };
    }).filter(video => /^[A-Za-z0-9_-]{11}$/.test(video.id));

    return response(200, { channel: CHANNEL_HANDLE, channelId, videos });
  } catch (error) {
    return response(500, { videos: [], error: error?.message || "Unexpected YouTube RSS feed error." });
  }
};
