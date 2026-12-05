import { DATA_SLIDE_DURATION, DataSlideMotion } from "./DataSlideMotion";
import { RiseIntroTaglineWave, TAGLINE_WAVE_DURATION } from "./RiseIntroTaglineWave";
import { BOUNCE_WAVE_ORIG_DURATION, RiseIntroBounceWaveOrig } from "./RiseIntroBounceWaveOrig";
import { BOUNCE_WAVE_DURATION, RiseIntroBounceWave } from "./RiseIntroBounceWave";
import { PainAnswerArt, PainLayoutCards, PainLayoutHero, PainLayoutVs, PainPointArt, PainPointSlide } from "./PainPoints";
import { CLOUD_DURATION, RiseCloudPlayer } from "./RiseCloudPlayer";
import { HYPE_DURATION, RiseHype } from "./RiseHype";
import { HYPE6_DURATION, RiseHype6 } from "./RiseHype6";
import { PLAYER_DURATION, RisePlayer } from "./RisePlayer";
import { Composition } from "remotion";
import { RiseIntro } from "./RiseIntro";
import { RiseIntroAcronym } from "./RiseIntroAcronym";
import { RiseIntroAcronymOnce } from "./RiseIntroAcronymOnce";
import { RiseIntroAcronymOnceSnap } from "./RiseIntroAcronymOnceSnap";
import { RiseIntroAcronymPunch } from "./RiseIntroAcronymPunch";
import { RiseIntroAcronymRow } from "./RiseIntroAcronymRow";
import { RiseIntroAcronymSmooth } from "./RiseIntroAcronymSmooth";
import { RiseIntroBounce } from "./RiseIntroBounce";
import { BEAT_DURATION, RiseIntroBounceBeat } from "./RiseIntroBounceBeat";
import { RiseIntroCuts } from "./RiseIntroCuts";
import { RiseIntroDot } from "./RiseIntroDot";
import { RiseIntroFinal } from "./RiseIntroFinal";
import { RiseIntroFrame } from "./RiseIntroFrame";
import { RiseIntroIllusion } from "./RiseIntroIllusion";
import { RiseIntroLogoCam } from "./RiseIntroLogoCam";
import { RiseIntroLogoStart } from "./RiseIntroLogoStart";
import { RiseIntroModern } from "./RiseIntroModern";
import { RiseIntroSharp } from "./RiseIntroSharp";
import { RiseIntroSlam } from "./RiseIntroSlam";
import { RiseIntroSpeed } from "./RiseIntroSpeed";
import { RiseIntroPerspective } from "./RiseIntroPerspective";
import { RiseIntroViewTest } from "./RiseIntroViewTest";
import { RiseIntroRhythm } from "./RiseIntroRhythm";
import { RiseIntroService, SERVICE_SKYDIVE, SERVICE_SUBCLAIR } from "./RiseIntroService";
import { RiseIntroSignature } from "./RiseIntroSignature";
import { RiseIntroSnap } from "./RiseIntroSnap";
import { RiseIntroStars } from "./RiseIntroStars";

// pumpupthemind hip-hop beat (user-supplied free track) is 95 BPM: its 8th note = our 150 BPM grid at 95/75 speed
const HIPHOP_SPEED = 95 / 75;
const HIPHOP_DURATION = Math.ceil(BEAT_DURATION / HIPHOP_SPEED);

export const MyComposition = () => {
  return (
    <>
      <Composition
        id="RiseIntro"
        component={RiseIntro}
        durationInFrames={180}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroStars"
        component={RiseIntroStars}
        durationInFrames={240}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroBounce"
        component={RiseIntroBounce}
        durationInFrames={270}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroBounceBeat"
        component={RiseIntroBounceBeat}
        durationInFrames={BEAT_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroBounceNike"
        component={RiseIntroBounceBeat}
        durationInFrames={BEAT_DURATION}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ track: "rise-beat-nike.wav" }}
      />
      <Composition
        id="RiseIntroBounceMilli"
        component={RiseIntroBounceBeat}
        durationInFrames={BEAT_DURATION}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ track: "rise-beat-milli.wav" }}
      />
      <Composition
        id="RiseIntroBounceEpic"
        component={RiseIntroBounceBeat}
        durationInFrames={BEAT_DURATION}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ track: "rise-beat-epic.wav", fadeFrom: BEAT_DURATION - 6 }}
      />
      <Composition
        id="RiseIntroBounceHipHop"
        component={RiseIntroBounceBeat}
        durationInFrames={HIPHOP_DURATION}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          track: "hiphop-95.mp3",
          speed: HIPHOP_SPEED,
          // song kick + bass return at 41.422s (measured); DROP lands at 108 / speed frames
          trimBefore: Math.round((41.422 - 108 / HIPHOP_SPEED / 30) * 30),
          durationInFrames: HIPHOP_DURATION,
          fadeFrom: HIPHOP_DURATION - 9,
        }}
      />
      <Composition
        id="RiseIntroBounceHipHopHits"
        component={RiseIntroBounceBeat}
        durationInFrames={HIPHOP_DURATION}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          // same song section, pre-cut, with its own kick/snare added on every bounce (src/beats/hiphop_hits.py)
          track: "hiphop-95-hits.wav",
          speed: HIPHOP_SPEED,
          durationInFrames: HIPHOP_DURATION,
          fadeFrom: HIPHOP_DURATION - 2,
        }}
      />
      <Composition
        id="RiseIntroBounceMagic"
        component={RiseIntroBounceBeat}
        durationInFrames={230}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          // bombinsound "magic moments" 94 BPM, cut at its 71.489s bar + bounce hits (src/beats/make_hits.py)
          track: "magic-moments-hits.wav",
          speed: 94 / 75,
          durationInFrames: 230,
          fadeFrom: 228,
        }}
      />
      <Composition
        id="RiseIntroBounceSubClair"
        component={RiseIntroBounceBeat}
        durationInFrames={228}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          // sub_clair hip-hop beat 95 BPM, bass returns at 56.842s + bounce hits (src/beats/make_hits.py)
          track: "subclair-hits.wav",
          speed: 95 / 75,
          durationInFrames: 228,
          fadeFrom: 226,
        }}
      />
      <Composition
        id="RiseIntroBounceSubClairHeavy"
        component={RiseIntroBounceBeat}
        durationInFrames={228}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          // final pick (intro/1112-4.mp4): sub_clair + bounce hits, made heavier (src/beats/heavier_song.py)
          track: "subclair-heavier.wav",
          speed: 95 / 75,
          durationInFrames: 228,
          fadeFrom: 226,
        }}
      />
      <Composition
        id="RiseIntroService"
        component={RiseIntroService}
        durationInFrames={SERVICE_SUBCLAIR.duration}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={SERVICE_SUBCLAIR}
      />
      <Composition id="PainLayoutA" component={PainLayoutCards} durationInFrames={1} fps={30} width={1920} height={1080} />
      <Composition id="PainLayoutB" component={PainLayoutHero} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{ index: 0 }} />
      <Composition id="PainLayoutC" component={PainLayoutVs} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{ index: 0 }} />
      <Composition id="PainAnswer1" component={PainAnswerArt} durationInFrames={1} fps={30} width={720} height={460} defaultProps={{ index: 0 }} />
      <Composition id="PainVs1" component={PainLayoutVs} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{ index: 0 }} />
      <Composition id="PainAnswer2" component={PainAnswerArt} durationInFrames={1} fps={30} width={720} height={460} defaultProps={{ index: 1 }} />
      <Composition id="PainVs2" component={PainLayoutVs} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{ index: 1 }} />
      <Composition id="PainAnswer3" component={PainAnswerArt} durationInFrames={1} fps={30} width={720} height={460} defaultProps={{ index: 2 }} />
      <Composition id="PainVs3" component={PainLayoutVs} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{ index: 2 }} />
      <Composition id="PainArt1" component={PainPointArt} durationInFrames={1} fps={30} width={800} height={640} defaultProps={{ index: 0 }} />
      <Composition id="PainSlide1" component={PainPointSlide} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{ index: 0 }} />
      <Composition id="PainArt2" component={PainPointArt} durationInFrames={1} fps={30} width={800} height={640} defaultProps={{ index: 1 }} />
      <Composition id="PainSlide2" component={PainPointSlide} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{ index: 1 }} />
      <Composition id="PainArt3" component={PainPointArt} durationInFrames={1} fps={30} width={800} height={640} defaultProps={{ index: 2 }} />
      <Composition id="PainSlide3" component={PainPointSlide} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{ index: 2 }} />
      <Composition
        id="RiseIntroTaglineWave"
        component={RiseIntroTaglineWave}
        durationInFrames={TAGLINE_WAVE_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroBounceWaveOrig"
        component={RiseIntroBounceWaveOrig}
        durationInFrames={BOUNCE_WAVE_ORIG_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroBounceWave"
        component={RiseIntroBounceWave}
        durationInFrames={BOUNCE_WAVE_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseCloudPlayer"
        component={RiseCloudPlayer}
        durationInFrames={CLOUD_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseHype6"
        component={RiseHype6}
        durationInFrames={HYPE6_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseHype"
        component={RiseHype}
        durationInFrames={HYPE_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RisePlayer"
        component={RisePlayer}
        durationInFrames={PLAYER_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroServiceSkyDive"
        component={RiseIntroService}
        durationInFrames={SERVICE_SKYDIVE.duration}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={SERVICE_SKYDIVE}
      />
      <Composition
        id="RiseIntroBounceHeavy"
        component={RiseIntroBounceBeat}
        durationInFrames={228}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          // heavy beat made only from one-shots cut out of the 3 user songs (src/beats/heavy_samples.py)
          track: "heavy-samples.wav",
          speed: 95 / 75,
          durationInFrames: 228,
          fadeFrom: 226,
        }}
      />
      <Composition
        id="RiseIntroCuts"
        component={RiseIntroCuts}
        durationInFrames={375}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroFrame"
        component={RiseIntroFrame}
        durationInFrames={360}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroAcronym"
        component={RiseIntroAcronym}
        durationInFrames={270}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroAcronymPunch"
        component={RiseIntroAcronymPunch}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroAcronymSmooth"
        component={RiseIntroAcronymSmooth}
        durationInFrames={285}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroAcronymRow"
        component={RiseIntroAcronymRow}
        durationInFrames={285}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroAcronymOnce"
        component={RiseIntroAcronymOnce}
        durationInFrames={240}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroAcronymOnceSnap"
        component={RiseIntroAcronymOnceSnap}
        durationInFrames={240}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroRhythm"
        component={RiseIntroRhythm}
        durationInFrames={240}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroDot"
        component={RiseIntroDot}
        durationInFrames={180}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroSignature"
        component={RiseIntroSignature}
        durationInFrames={270}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroFinal"
        component={RiseIntroFinal}
        durationInFrames={195}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroIllusion"
        component={RiseIntroIllusion}
        durationInFrames={195}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroPerspective"
        component={RiseIntroPerspective}
        durationInFrames={195}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroViewTest"
        component={RiseIntroViewTest}
        durationInFrames={195}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroLogoCam"
        component={RiseIntroLogoCam}
        durationInFrames={216}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroModern"
        component={RiseIntroModern}
        durationInFrames={195}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroSharp"
        component={RiseIntroSharp}
        durationInFrames={170}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroSpeed"
        component={RiseIntroSpeed}
        durationInFrames={190}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroSlam"
        component={RiseIntroSlam}
        durationInFrames={175}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroLogoStart"
        component={RiseIntroLogoStart}
        durationInFrames={175}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="DataSlideMotion"
        component={DataSlideMotion}
        durationInFrames={DATA_SLIDE_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RiseIntroSnap"
        component={RiseIntroSnap}
        durationInFrames={290}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
