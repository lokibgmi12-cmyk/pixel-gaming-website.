
const CHANNEL_ID = "UCDhUm53vaoGZzS4zElkvUiw";

function decodeXml(value = "") {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export const handler = async (event) => {
  if (event.httpMethod !== "GET") {
    return {
      statusCode: 405,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "Method not allowed" })
    };
  }

  try {
    const feedUrl =
      `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

    const response = await fetch(feedUrl);

    if (!response.ok) {
      throw new Error(`YouTube feed returned ${response.status}`);
    }

    const xml = await response.text();

    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)];

    const videos = entries.map(([_, entry]) => {
      const id = entry.match(
        /<yt:videoId>([\s\S]*?)<\/yt:videoId>/
      )?.[1];

      const title = entry.match(
        /<title>([\s\S]*?)<\/title>/
      )?.[1];

      const published = entry.match(
        /<published>([\s\S]*?)<\/published>/
      )?.[1];

      return {
        id: id?.trim() || "",
        title: decodeXml(title?.trim() || ""),
        published: published?.trim() || ""
      };
    }).filter(video => video.id);

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=300"
      },
      body: JSON.stringify({ videos })
    };

  } catch (error) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        error: "Unable to load YouTube videos",
        details: error.message
      })
    };
  }
};

