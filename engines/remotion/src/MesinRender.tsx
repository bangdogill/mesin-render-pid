import React from "react";
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from "remotion";
import {Overlay, wordsContoh} from "./Overlay";
export const MesinRender: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const masuk = spring({frame, fps, config: {damping: 14}});
  const bar = interpolate(frame, [10, 70], [0, 900], {extrapolateRight: "clamp"});
  const bola = interpolate(frame, [0, 45, 90], [0, -520, 0]);
  return (
    <AbsoluteFill style={{backgroundColor: "#0e2a1f", fontFamily: "sans-serif"}}>
      <h1 style={{color: "#fff", fontSize: 110, marginLeft: 60, marginTop: 300,
        transform: `translateY(${(1 - masuk) * 140}px)`, opacity: masuk}}>REMOTION</h1>
      <p style={{color: "#a7e8c5", fontSize: 48, marginLeft: 64}}>satu template, banyak episode</p>
      <div style={{marginLeft: 60, marginTop: 260, height: 64, width: bar, backgroundColor: "#2ee6a8", borderRadius: 32}} />
      <div style={{position: "absolute", left: 300, top: 1400, width: 200, height: 200,
        borderRadius: "50%", backgroundColor: "#ffd166", transform: `translateY(${bola}px)`}} />
      <Overlay kicker="MESIN RENDER" title="Remotion — satu template, banyak episode" badge="REMOTION" credit="CC : aset 3D polyfork (4.0)" words={wordsContoh} />
    </AbsoluteFill>
  );
};
