import React from "react";
import {useCurrentFrame, useVideoConfig} from "remotion";

// Header + subtitle Remotion, nilai sama persis overlay.css terkunci Hendra:
// badge Bitter 500 28px oranye atas kanan, kicker Bitter 30px kuning rata
// kiri, judul Roboto Slab 35px rata kiri, subtitle Josefin Slab 56px center
// kata aktif kuning, kredit Josefin Slab 15px kanan bawah.
export type Word = {word: string; start: number; end: number};
export const wordsContoh: Word[] = [
  {word: "Header", start: 0.0, end: 0.35},
  {word: "dan", start: 0.35, end: 0.55},
  {word: "subtitle", start: 0.55, end: 1.0},
  {word: "sekarang", start: 1.0, end: 1.45},
  {word: "masuk", start: 1.45, end: 1.8},
  {word: "semua", start: 1.8, end: 2.2},
  {word: "mesin", start: 2.2, end: 2.6},
  {word: "render", start: 2.6, end: 3.0},
];

export const Overlay: React.FC<{
  kicker: string; title: string; badge: string; credit: string; words: Word[];
}> = ({kicker, title, badge, credit, words}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const groups: Word[][] = [];
  for (let i = 0; i < words.length; i += 3) groups.push(words.slice(i, i + 3));
  const group = groups.find(
    (g) => t >= g[0].start && t < g[g.length - 1].end + 0.15,
  );
  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Bitter:wght@500;700&family=Josefin+Slab:wght@500;700&family=Roboto+Slab:wght@700&display=swap"
      />
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, height: "12%",
        boxSizing: "border-box", padding: "44px 56px 0", color: "#fff",
        textAlign: "left",
        background: "linear-gradient(rgba(10,24,38,.72),rgba(10,24,38,0))",
      }}>
        <div style={{
          fontFamily: "'Bitter',serif", fontSize: 30, fontWeight: 700,
          letterSpacing: 6, color: "#ffd23f", maxWidth: "68%",
        }}>{kicker}</div>
        <div style={{
          fontFamily: "'Roboto Slab',serif", fontSize: 35, fontWeight: 700,
          lineHeight: 1.15, marginTop: 10, maxWidth: "68%",
          textShadow: "0 3px 14px rgba(0,0,0,.5)",
        }}>{title}</div>
        <div style={{
          position: "absolute", top: 44, right: 56, background: "#ff7a1a",
          color: "#fff", fontFamily: "'Bitter',serif", fontSize: 28,
          fontWeight: 500, padding: "10px 22px", borderRadius: 999,
        }}>{badge}</div>
      </div>
      <div style={{
        position: "absolute", left: 0, right: 0, bottom: 0, height: "18%",
        boxSizing: "border-box", display: "flex", alignItems: "flex-start",
        justifyContent: "center", paddingTop: 36,
        background: "linear-gradient(rgba(10,24,38,0),rgba(10,24,38,.72))",
      }}>
        <div style={{
          fontFamily: "'Josefin Slab',serif", padding: "30px 44px",
          maxWidth: "88%", textAlign: "center", color: "#e8f0f8",
          fontSize: 56, fontWeight: 700, lineHeight: 1.25,
          textShadow: "0 3px 14px rgba(0,0,0,.6)",
        }}>
          {group?.map((w, i) => (
            <span key={i} style={{
              color: t >= w.start && t < w.end ? "#ffd23f" : "#e8f0f8",
            }}>{i ? " " : ""}{w.word}</span>
          ))}
        </div>
      </div>
      <div style={{
        position: "absolute", right: 28, bottom: 26, textAlign: "right",
        fontFamily: "'Josefin Slab',serif", fontSize: 15, fontWeight: 500,
        color: "rgba(255,255,255,.9)",
        textShadow: "0 2px 8px rgba(0,0,0,.5)",
      }}>{credit}</div>
    </>
  );
};
