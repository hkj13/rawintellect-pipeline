import React from 'react';
import {Composition, staticFile} from 'remotion';
import {Short} from './Short';
import {Cover, OUTRO_SEC, Reel, ReelProps, ReelTimeline} from './dnz/Reel';
import {ShortProps, Timeline} from './types';

const FPS = 30;

const reelMeta = async ({props}: {props: ReelProps}) => {
  const res = await fetch(staticFile(`${props.id}/timeline.json`));
  const timeline = (await res.json()) as ReelTimeline;
  const tail = timeline.meta.outro === 'final' ? 0.8 : OUTRO_SEC;
  return {durationInFrames: Math.ceil((timeline.duration + tail) * FPS), props: {...props, timeline}};
};

export const Root: React.FC = () => (
  <>
  <Composition
    id="Reel"
    component={Reel}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={FPS * 20}
    defaultProps={{id: 'dnz-01-degree-vs-skills', timeline: null} as ReelProps}
    calculateMetadata={reelMeta}
  />
  <Composition
    id="Cover"
    component={Cover}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={1}
    defaultProps={{id: 'dnz-01-degree-vs-skills', timeline: null} as ReelProps}
    calculateMetadata={async (a) => ({...(await reelMeta(a)), durationInFrames: 1})}
  />
  <Composition
    id="Short"
    component={Short}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={FPS * 30}
    defaultProps={{id: '001-blind-spot', timeline: null} satisfies ShortProps}
    calculateMetadata={async ({props}) => {
      const res = await fetch(staticFile(`${props.id}/timeline.json`));
      const timeline = (await res.json()) as Timeline;
      return {
        durationInFrames: Math.ceil(timeline.duration * FPS),
        props: {...props, timeline},
      };
    }}
  />
  </>
);
