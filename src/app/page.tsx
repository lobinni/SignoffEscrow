import { DeskProvider } from "@/components/desk-context";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { TaskHub } from "@/components/TaskHub";
import { Console } from "@/components/Console";
import { TaskSamples } from "@/components/TaskSamples";
import { Footer, Lifecycle, Operations } from "@/components/Sections";

export default function HomePage() {
  return (
    <DeskProvider>
      <Header />
      <main className="pb-0">
        <div className="sd-shell">
          <Hero />
        </div>
        <TaskHub />
        <Lifecycle />
        <TaskSamples />
        <Console />
        <Operations />
      </main>
      <Footer />
    </DeskProvider>
  );
}
