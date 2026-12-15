import React from 'react';
import { Composition } from 'remotion';
import { PromoFilm } from './video/PromoFilm';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="MainComposition"
    component={PromoFilm}
    durationInFrames={300}
    fps={30}
    width={1920}
    height={1080}
  />
);
