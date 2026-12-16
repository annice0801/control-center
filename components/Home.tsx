"use client";

import SplashScreen from "@/components/SplashScreen";
import Scene from "@/components/Scene";
import { useStore } from "@/lib/store";

export default function Home() {
  const { booted, setBooted } = useStore();
  return booted ? <Scene /> : <SplashScreen onDone={() => setBooted(true)} />;
}
