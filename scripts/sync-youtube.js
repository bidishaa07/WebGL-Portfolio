const fs = require("fs");
const path = require("path");

const CHANNEL_ID = "UC5kuYOPoM6sUiaABrKpUN3Q";
const HANDLE = "@GenzCartoon-nbr";
const SNAPSHOT_PATH = path.join(__dirname, "..", "models", "youtube-snapshot.json");

function decodeXml(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function fmtK(n) {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n);
}

(async () => {
  let prev = {};
  try {
    prev = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8"));
  } catch {}

  const aboutRes = await fetch(`https://www.youtube.com/${HANDLE}/about`, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "Accept-Language": "en-US,en;q=0.9",
      "Cookie": "SOCS=CAESHAgBEhJnd3NfMjAyMzA4MTAtMF9SQ0EaAmVuIAEaBgiA_LyaBg"
    }
  });
  const aboutHtml = aboutRes.ok ? await aboutRes.text() : "";

  let rssXml = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    await new Promise((r) => setTimeout(r, 400 + attempt * 600));
    const rssRes = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" }
    });
    if (rssRes.ok) {
      rssXml = await rssRes.text();
      break;
    }
  }

  const parseCount = (re) => {
    const m = aboutHtml.match(re);
    return m ? Number(m[1].replace(/,/g, "")) : null;
  };

  const subscribers = parseCount(/"subscriberCountText":"([\d,]+)\s+subscriber/) ?? prev.subscribers ?? 65;
  const totalViews = parseCount(/"viewCountText":"([\d,]+)\s+view/) ?? prev.totalViews ?? 38818;
  const videoCount = parseCount(/"videoCountText":"([\d,]+)\s+video/) ?? prev.videoCount ?? 36;

  const entries = [];
  const entryMatches = rssXml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
  for (const e of entryMatches) {
    const id = (e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
    const title = decodeXml((e.match(/<title>([^<]+)<\/title>/) || [])[1]);
    const published = (e.match(/<published>([^<]+)<\/published>/) || [])[1];
    const views = Number((e.match(/<media:statistics\s+views="(\d+)"/) || [])[1] || 0);
    if (id && title) {
      entries.push({
        id,
        title,
        views,
        published,
        url: `https://www.youtube.com/shorts/${id}`,
        thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
      });
    }
  }

  const seed = Array.isArray(prev.topVideos) && prev.topVideos.length
    ? prev.topVideos
    : [
        { id: "HnCdJri0OdU", title: "Kya apke akho se nikla hai asu", views: 2000, url: "https://www.youtube.com/shorts/HnCdJri0OdU", thumb: "https://i.ytimg.com/vi/HnCdJri0OdU/hqdefault.jpg" },
        { id: "-sN-tvgVh5o", title: "Hichki Aati Hai Toh Body Mein Kya Hota Hai?", views: 1800, url: "https://www.youtube.com/shorts/-sN-tvgVh5o", thumb: "https://i.ytimg.com/vi/-sN-tvgVh5o/hqdefault.jpg" },
        { id: "8Tb3Fis0bQE", title: "Did you know that 🙀🤓", views: 1600, url: "https://www.youtube.com/shorts/8Tb3Fis0bQE", thumb: "https://i.ytimg.com/vi/8Tb3Fis0bQE/hqdefault.jpg" },
        { id: "hZF4UInQu60", title: "Eye twitch...", views: 1500, url: "https://www.youtube.com/shorts/hZF4UInQu60", thumb: "https://i.ytimg.com/vi/hZF4UInQu60/hqdefault.jpg" },
        { id: "pNOXP2-WSFU", title: "Why Does Your Body Suddenly JERK When Falling Asleep", views: 1500, url: "https://www.youtube.com/shorts/pNOXP2-WSFU", thumb: "https://i.ytimg.com/vi/pNOXP2-WSFU/hqdefault.jpg" },
        { id: "1fcwMr6HKdI", title: "Headphones Bahar Ka Shor Kaise Gayab Kar Dete Hain?", views: 1400, url: "https://www.youtube.com/shorts/1fcwMr6HKdI", thumb: "https://i.ytimg.com/vi/1fcwMr6HKdI/hqdefault.jpg" }
      ];

  const byId = new Map(seed.map((v) => [v.id, v]));
  for (const v of entries) {
    const old = byId.get(v.id);
    byId.set(v.id, old ? { ...old, ...v, views: Math.max(old.views || 0, v.views || 0) } : v);
  }

  const topVideos = Array.from(byId.values())
    .sort((a, b) => (b.views || 0) - (a.views || 0))
    .slice(0, 6);

  const peakViews = topVideos[0]?.views || 2000;
  const payload = {
    channelId: CHANNEL_ID,
    handle: HANDLE,
    channelName: "Genz Cartoon",
    totalViews,
    totalViewsDisplay: `${(totalViews / 1000).toFixed(1)}K+`,
    subscribers,
    videoCount,
    peakViews,
    peakViewsDisplay: fmtK(peakViews),
    topVideos,
    latestVideos: entries.slice(0, 6),
    syncedAt: Date.now()
  };

  fs.mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
  fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(payload, null, 2) + "\n");
  console.log({ totalViews, subscribers, videoCount, peakViews, topCount: topVideos.length, latestCount: entries.length });
})();
