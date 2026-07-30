import type { Metadata } from "next";
import { HowToPlay } from "@/components/screens/HowToPlay";

export const metadata: Metadata = {
  title: "How to play · Bingo",
  description:
    "Objective, turns, calling and marking numbers, winning conditions, keyboard shortcuts, voice chat and accessibility features.",
};

export default function HowToPlayPage() {
  return <HowToPlay />;
}
