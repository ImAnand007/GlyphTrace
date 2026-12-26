# GlyphTrace

GlyphTrace is a browser-based search tool for footage. It helps editors find a shot by its visual qualities, such as a dark frame or a dominant color, and keep a shortlist with timecodes.

## Run it

Open [index.html](index.html) in a desktop browser and choose a video file that the browser can play. The standalone page runs locally without a server or an account.

## Find and export shots

1. Import a clip and choose a **Frame interval**. Shorter intervals sample more frames and take longer to index.
2. Use the search and color filters to narrow the indexed shots. Select a result to inspect the original frame and its timecode.
3. Pin shots you want to keep and export the selection as an EDL, CSV or JSON. The CMX 3600 EDL uses 30 fps non-drop timecode.

The tool indexes sampled frames by color and brightness. Video stays on the device. Exported lists point to the original clip, so keep the source footage with your edit.

The browser source lives in [public/modules](public/modules).
