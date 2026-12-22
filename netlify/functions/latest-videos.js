const CHANNEL_ID = "UCDhUm53vaoGZzS4zElkvUiw";

function response(statusCode, payload) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-cache"
    },
    body: JSON.stringify(payload)
  };
}

export default async () => {
  try {
    if (!/^UC[A-Za-z0-9_-]{22}$/.test(CHANNEL_ID)) {
      throw new Error("Invalid YouTube Channel ID");
    }

    const feedUrl =
      `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

    const result = await fetch(feedUrl);

    if (!result.ok) {
      throw new Error("YouTube RSS error: HTTP " + result.status);
    }

    const xml = await result.text();

    const entries = [
      ...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)
    ];

    const videos = entries.map(match => {
      const entry = match[1];

      const id = entry.match(
        /<yt:videoId>(.*?)<\/yt:videoId>/
      )?.[1];

      const title = entry.match(
        /<title>(.*?)<\/title>/
      )?.[1];

      const published = entry.match(
        /<published>(.*?)<\/published>/
      )?.[1];

      return {
        id,
        title,
        published
      };
    }).filter(video =>
      video.id && /^[A-Za-z0-9_-]{11}$/.test(video.id)
    );

    return response(200, {
      channelId: CHANNEL_ID,
      videos
    });

  } catch (error) {
    return response(500, {
      videos: [],
      error: error.message
    });
  }
};
