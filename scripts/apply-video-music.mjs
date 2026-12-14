/**
 * Royal Bawarchi — Custom Video Music Mixer
 * ---------------------------------------------------------------------------
 * Drop your own MP3/M4A/WAV songs into the local `music/` folder named:
 *   1.mp3 .. 6.mp3  (or any sorted list of audio files)
 * and run:  npm run apply-music
 *
 * It replaces the audio on all 6 `public/videos/*.mp4` reels cleanly with
 * smooth fade-in / fade-out and `-c:v copy` (zero video quality loss).
 */

import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";

const WORKSPACE = process.cwd();
const MUSIC_DIR = path.join(WORKSPACE, "music");
const VIDEOS_DIR = path.join(WORKSPACE, "public/videos");

const REEL_ORDER = [
  "chef-royal-haleem.mp4",
  "chef-kitchen-tiffin.mp4",
  "chef-dum-biryani-craft.mp4",
  "royal-curry-simmer.mp4",
  "dum-biryani-layering.mp4",
  "fresh-tiffin-prep.mp4",
];

function probeDuration(filePath) {
  const out = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { encoding: "utf8" }
  ).trim();
  return parseFloat(out) || 18;
}

if (!fs.existsSync(MUSIC_DIR)) {
  fs.mkdirSync(MUSIC_DIR, { recursive: true });
  console.log(
    "Created music/ folder. Add 1 to 6 MP3/M4A/WAV files there and re-run `npm run apply-music`."
  );
  process.exit(0);
}

const audioFiles = fs
  .readdirSync(MUSIC_DIR)
  .filter((f) => /\.(mp3|m4a|wav|aac|ogg)$/i.test(f))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

if (audioFiles.length === 0) {
  console.log(
    "No audio files found in music/. Drop MP3/M4A/WAV tracks in music/ and re-run `npm run apply-music`."
  );
  process.exit(0);
}

REEL_ORDER.forEach((videoName, idx) => {
  const videoPath = path.join(VIDEOS_DIR, videoName);
  if (!fs.existsSync(videoPath)) return;

  const trackName = audioFiles[idx % audioFiles.length];
  const trackPath = path.join(MUSIC_DIR, trackName);
  const dur = probeDuration(videoPath);
  const fadeOut = Math.max(0.5, dur - 2.0);
  const tmpOut = path.join(VIDEOS_DIR, `.tmp_${videoName}`);

  // Start slightly into the song (~15s) if song is longer than 45s so chorus/melody hits fast
  const trackDur = probeDuration(trackPath);
  const startOffset = trackDur > dur + 20 ? 15 : 0;

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-v",
      "error",
      "-i",
      videoPath,
      "-ss",
      String(startOffset),
      "-stream_loop",
      "-1",
      "-i",
      trackPath,
      "-t",
      dur.toFixed(2),
      "-filter_complex",
      `[1:a]afade=t=in:st=0:d=0.9,afade=t=out:st=${fadeOut.toFixed(2)}:d=1.8,volume=0.88[af]`,
      "-map",
      "0:v",
      "-map",
      "[af]",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      "-shortest",
      tmpOut,
    ],
    { stdio: "inherit" }
  );

  fs.renameSync(tmpOut, videoPath);
  console.log(`Mixed ${trackName} -> ${videoName} (${dur.toFixed(1)}s)`);
});

console.log("All 6 preparation reels updated with your custom music!");
