import type { Metadata } from "next";
import { GhostShiftGame } from "./ghost-shift-game";

export const metadata: Metadata = {
  title: "Ghost Shift — Reverse Arcade",
  description:
    "Select and direct four ghosts independently. Catch PAC-AI before it clears every pellet.",
};

export default function Home() {
  return <GhostShiftGame />;
}
