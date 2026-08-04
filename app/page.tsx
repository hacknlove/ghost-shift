import type { Metadata } from "next";
import { GhostShiftGame } from "./ghost-shift-game";

export const metadata: Metadata = {
  title: "Ghost Shift — Reverse Arcade",
  description:
    "Seven reversed arcade waves in chronological order: command an invasion, launch fragmenting meteors, hunt PAC-AI, weaponize a crossing, defend a tower, shape a highway, then control a street gang.",
};

export default function Home() {
  return <GhostShiftGame />;
}
