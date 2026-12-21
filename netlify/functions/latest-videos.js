// Netlify Function for the latest public uploads from @PIXELGAMIN12.
// Add YOUTUBE_API_KEY to Netlify environment variables.
export default async () => {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const respond = (statusCode, body) => ({
    statusCode,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" },
    body: JSON.stringify(body)
  });

  if (!apiKey) return respond(500, { videos: [], error: "Missing YOUTUBE_API_KEY environment variable in Netlify." });

  try {
    const channelUrl = new URL("https://www.googleapis.com/youtube/v3/channels");
    channelUrl.search = new URLSearchParams({
      part: "contentDetails,snippet", forHandle: "PIXELGAMIN12", key: apiKey
    });
    const channelResponse = await fetch(channelUrl);
    const channelData = await channelResponse.json();

    if (!channelResponse.ok) return respond(channelResponse.status, {
      videos: [], error: channelData.error?.message || "YouTube channel lookup failed."
    });

    const uploads = channelData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploads) return respond(404, {
      videos: [], error: "No channel found for @PIXELGAMIN12. Check the handle."
    });

    const playlistUrl = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
    playlistUrl.search = new URLSearchParams({
      part: "snippet,contentDetails", playlistId: uploads, maxResults: "24", key: apiKey
    });
    const playlistResponse = await fetch(playlistUrl);
    const playlistData = await playlistResponse.json();

    if (!playlistResponse.ok) return respond(playlistResponse.status, {
      videos: [], error: playlistData.error?.message || "YouTube uploads request failed."
    });

    const videos = (playlistData.items || []).map(item => ({
      id: item.contentDetails?.videoId || item.snippet?.resourceId?.videoId,
      title: item.snippet?.title || "Untitled video",
      published: item.contentDetails?.videoPublishedAt || item.snippet?.publishedAt || ""
    })).filter(video => video.id);

    return respond(200, { videos });
  } catch (error) {
    return respond(500, { videos: [], error: error?.message || "Unexpected video-feed error." });
  }
};
