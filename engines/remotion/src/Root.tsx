import React from "react";
import {Composition} from "remotion";
import {MesinRender} from "./MesinRender";
export const Root: React.FC = () => (
  <Composition id="MesinRender" component={MesinRender} durationInFrames={90} fps={30} width={1080} height={1920} />
);
