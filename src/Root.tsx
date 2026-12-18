import React from "react";
import { Composition } from "remotion";
import { StoryVideo } from "./engine/StoryVideo";
import { computeStoryTiming } from "./engine/timeline";
import { STORIES } from "./stories";
import { DEMO_2D_FRAMES, Demo2D } from "./two-d/Demo2D";
import { FilmPlayer, loadFilmMetadata, type FilmPlayerProps } from "./two-d/film/FilmPlayer";
import { FILMS } from "./two-d/films";
import { compositionId, endingPlatforms, thumbnailId } from "./two-d/film/schema";
import { ProbeFrame, Thumbnail, thumbnailSize } from "./two-d/film/Thumbnail";
import { DesertGallery } from "./two-d/library/DesertGallery";
import { QabeelaTest3D, TEST3D_FRAMES } from "./three-d/QabeelaTest3D";
import { FeelTest3D, FEEL_TEST_FRAMES } from "./three-d/FeelTest3D";
import { WalkViewsTest, WALK_TEST_FRAMES } from "./three-d/WalkViewsTest";
import { GolSirSheet, ToonKankarTest, TOON_TEST_FRAMES } from "./three-d/ToonKankarTest";
import { ENV_TEST_FRAMES, EnvRealTest } from "./three-d/EnvRealTest";
import { EPIC_SAMPLE_FRAMES, EpicCrownSample } from "./three-d/EpicCrownSample";
import { RegistanSheet } from "./two-d/films/RegistanOont";
import { KaantonSheet } from "./two-d/films/KaantonDaali";
import { RaahChaltaSheet } from "./two-d/films/RaahChaltaAadmi";
import { KabhiKhaaliSheet } from "./two-d/films/KabhiKhaali";
import { DoHalkeKalimeSheet } from "./two-d/films/DoHalkeKalime";
import { Turnaround, turnaroundPages } from "./two-d/Turnaround";
import { HandsTest } from "./two-d/HandsTest";
import { MountainGallery } from "./two-d/library/MountainGallery";
import { VillageGallery } from "./two-d/library/VillageGallery";
import { SAMPLE_HOOK_FRAMES, SampleHook2D } from "./two-d/samples/SampleHook2D";
import { MAHAL25_FRAMES, ToonMahal25D } from "./two-d/samples/ToonMahal25D";
import { INK_TEST_FRAMES, InkStyleTest } from "./two-d/samples/InkStyleTest";

// Each story gets two compositions: landscape for YouTube and portrait for Shorts.
export const RemotionRoot: React.FC = () => (
  <>
    {Object.entries(FILMS).flatMap(([id, { film }]) =>
      film.languages.flatMap((lang) => endingPlatforms(film).map((platform) => (
      <Composition
        key={`${id}-${lang}-${platform}`}
        id={compositionId(id, lang, platform)}
        component={FilmPlayer}
        width={1920}
        height={1080}
        fps={30}
        durationInFrames={300}
        defaultProps={{ filmId: id, timing: null, lang, platform }}
        calculateMetadata={async ({ props }: { props: FilmPlayerProps }) => {
          const meta = await loadFilmMetadata(props.filmId, props.lang, props.platform);
          return { durationInFrames: meta.durationInFrames, fps: meta.fps, width: meta.width, height: meta.height, props: { ...props, timing: meta.timing } };
        }}
      />
      ))),
    )}
    {Object.entries(FILMS).flatMap(([id, { film, visuals }]) =>
      film.thumbnail || film.cover
        ? film.languages.flatMap((lang) =>
            [0, ...(visuals.thumbnails ?? []).map((_, i) => i).slice(1)].map((v) => (
              <Composition
                key={`thumb-${id}-${lang}-${v}`}
                id={v ? `${thumbnailId(id, lang)}-v${v + 1}` : thumbnailId(id, lang)}
                component={Thumbnail}
                durationInFrames={1}
                fps={30}
                {...thumbnailSize(id)}
                defaultProps={{ filmId: id, lang, variant: v }}
              />
            )),
          )
        : [],
    )}
    <Composition id="probe-frame" component={ProbeFrame} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{ filmId: "ek-dubki", at: 0 }} />
    <Composition id="library-village" component={VillageGallery} durationInFrames={90} fps={30} width={1920} height={1080} />
    <Composition id="library-mountain" component={MountainGallery} durationInFrames={90} fps={30} width={1920} height={1080} />
    <Composition id="library-desert" component={DesertGallery} durationInFrames={90} fps={30} width={1920} height={1080} />
    <Composition id="turnaround" component={Turnaround} durationInFrames={turnaroundPages()} fps={30} width={1920} height={1080} />
    <Composition id="test-feel-3d" component={FeelTest3D} durationInFrames={FEEL_TEST_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="test-walk-views" component={WalkViewsTest} durationInFrames={WALK_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="test-toon-kankar" component={ToonKankarTest} durationInFrames={TOON_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="test-env-real" component={EnvRealTest} durationInFrames={ENV_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="test-golsir-sheet" component={GolSirSheet} durationInFrames={2} fps={30} width={1920} height={1080} />
    <Composition id="sheet-registan-ka-oont" component={RegistanSheet} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="sheet-kaanton-wali-daali" component={KaantonSheet} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="sheet-raah-chalta-aadmi" component={RaahChaltaSheet} durationInFrames={1} fps={30} width={1920} height={1080} />
    {/* "thumb-" prefix: preview.yml renders it with the covers (turnaround sheet for docs/turnarounds/) */}
    <Composition id="thumb-kabhi-khaali-na-hone-wala-haath-turnaround" component={KabhiKhaaliSheet} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="thumb-khaali-ghar-ka-chor-hands" component={HandsTest} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="thumb-do-halke-kalime-turnaround" component={DoHalkeKalimeSheet} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="sample-epic-crown" component={EpicCrownSample} durationInFrames={EPIC_SAMPLE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="test-3d-qabeela" component={QabeelaTest3D} durationInFrames={TEST3D_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ink-style-test" component={InkStyleTest} durationInFrames={INK_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="sample-hook-2d" component={SampleHook2D} durationInFrames={SAMPLE_HOOK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="sample-toon-mahal-25d" component={ToonMahal25D} durationInFrames={MAHAL25_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="demo-2d" component={Demo2D} durationInFrames={DEMO_2D_FRAMES} fps={30} width={1920} height={1080} />
    {STORIES.map((story) => {
      const { totalFrames } = computeStoryTiming(story);
      return (
        <React.Fragment key={story.id}>
          <Composition
            id={story.id}
            component={StoryVideo}
            durationInFrames={totalFrames}
            fps={story.fps}
            width={1920}
            height={1080}
            defaultProps={{ story }}
          />
          <Composition
            id={`${story.id}-short`}
            component={StoryVideo}
            durationInFrames={totalFrames}
            fps={story.fps}
            width={1080}
            height={1920}
            defaultProps={{ story }}
          />
        </React.Fragment>
      );
    })}
  </>
);
