import React from "react";
import { Composition, registerRoot } from "remotion";
import { FerrymanShort, FERRY_FRAMES } from "../../videos/ferryman/Ferryman";
const Root: React.FC = () => <Composition id="Ferryman" component={FerrymanShort} durationInFrames={FERRY_FRAMES} fps={30} width={1080} height={1920} />;
registerRoot(Root);
