import React from 'react';
import {Composition} from 'remotion';
import {DEFAULT_AUDIO_CONFIG, VIDEO_SPEC} from './config/brand';
import {OijiStudioVideo, OijiStudioPromoProps} from './Video';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id={VIDEO_SPEC.id}
      component={OijiStudioVideo}
      durationInFrames={VIDEO_SPEC.durationInFrames}
      fps={VIDEO_SPEC.fps}
      width={VIDEO_SPEC.width}
      height={VIDEO_SPEC.height}
      defaultProps={
        {
          audioSrc: DEFAULT_AUDIO_CONFIG.localTrackPath,
          audioVolume: DEFAULT_AUDIO_CONFIG.volume,
          enableAudio: true,
        } satisfies OijiStudioPromoProps
      }
    />
  );
};
