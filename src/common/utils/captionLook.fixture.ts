/**
 * File: captionLook.fixture.ts
 * Path: src/common/utils/captionLook.fixture.ts
 * Description: Sample Final Cut XML exports for tests: one project, one clip, with or without a
 *   caption title above it, at any FCPXML version. Shaped like what Final Cut writes (File, then
 *   Export XML), and like the real "Glow Caption" sample Liam provided. Test support only.
 */

export interface CaptionSampleOptions {
  /** FCPXML version, e.g. "1.10" to "1.15". */
  version?: string;
  /** The whole <title> element connected above the clip. Omit for a typical Glow Caption title; "" for none. */
  title?: string;
  /** Effect resources to write. Omit for the Glow Caption effect the typical title uses. */
  effects?: string;
  /** Leave the spine's asset-clip out of the sequence. */
  noClip?: boolean;
}

export const GLOW_CAPTION_EFFECT =
  '    <effect id="r20" name="Glow Caption" uid="~/Titles.localized/Subtitles.localized/Glow Caption/Glow Caption.moti" src="file:///Users/me/Glow%20Caption.moti"/>';

export const GLOW_CAPTION_TITLE = `<title ref="r20" lane="1" offset="0s" name="What are things - Glow Caption" start="3600s" duration="24/30s" role="subtitles.en-ZA">
              <param name="Position" key="9999/10003/12134/1/100/101" value="0 -75"/>
              <param name="Layout Method" key="9999/10003/12134/2/314" value="1 (Paragraph)"/>
              <text>
                <text-style ref="ts127">What are things</text-style>
              </text>
              <text-style-def id="ts127">
                <text-style font="Avenir Next Condensed" fontSize="85" fontFace="Medium" fontColor="0 0.811938 1 1" strokeColor="0 0 0 0.3" strokeWidth="-20" shadowColor="0 0 0 1" shadowBlurRadius="20" alignment="center"/>
              </text-style-def>
            </title>`;

export function captionSampleExport(o: CaptionSampleOptions = {}): string {
  const version = o.version ?? "1.13";
  const effects = o.effects ?? GLOW_CAPTION_EFFECT;
  const title = o.title ?? GLOW_CAPTION_TITLE;
  const clip = o.noClip
    ? ""
    : `<asset-clip ref="r2" offset="0s" name="Clip" duration="300300/30000s" format="r1" tcFormat="NDF">
              ${title}
            </asset-clip>`;
  return `<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE fcpxml>
<fcpxml version="${version}">
  <resources>
    <format id="r1" name="FFVideoFormat1080p2997" frameDuration="1001/30000s" width="1920" height="1080" colorSpace="1-1-1 (Rec. 709)"/>
    <asset id="r2" name="Clip" start="0s" duration="300300/30000s" hasVideo="1" format="r1" hasAudio="1" audioSources="1" audioChannels="2" audioRate="48000">
      <media-rep kind="original-media" src="file:///Users/me/Clip.mp4"/>
    </asset>
${effects}
  </resources>
  <library location="file:///Users/me/Movies/Library.fcpbundle/">
    <event name="Captions" uid="AAAA">
      <project name="My captions" uid="BBBB">
        <sequence format="r1" duration="300300/30000s" tcStart="0s" tcFormat="NDF" audioLayout="stereo" audioRate="48k">
          <spine>
            ${clip}
          </spine>
        </sequence>
      </project>
    </event>
  </library>
</fcpxml>
`;
}
