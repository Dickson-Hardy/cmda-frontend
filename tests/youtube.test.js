import test from "node:test";
import assert from "node:assert/strict";
import { extractYouTubeVideoId, getYouTubeEmbedUrl } from "../src/utilities/youtube.js";

test("extracts YouTube video IDs from watch, short, live, embed, and dirty legacy slugs", () => {
  assert.equal(extractYouTubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s&list=PL123"), "dQw4w9WgXcQ");
  assert.equal(extractYouTubeVideoId("https://youtu.be/dQw4w9WgXcQ?si=abc123"), "dQw4w9WgXcQ");
  assert.equal(extractYouTubeVideoId("https://www.youtube.com/live/dQw4w9WgXcQ?feature=share"), "dQw4w9WgXcQ");
  assert.equal(extractYouTubeVideoId("https://www.youtube.com/shorts/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(extractYouTubeVideoId("", "dQw4w9WgXcQ&feature=shared"), "dQw4w9WgXcQ");
  assert.equal(
    getYouTubeEmbedUrl("dQw4w9WgXcQ"),
    "https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1"
  );
});
