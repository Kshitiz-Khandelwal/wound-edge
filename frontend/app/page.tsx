import { CinematicSidebar } from "@/components/landing/CinematicSidebar";
import { FinalBrandScene } from "@/components/landing/FinalBrandScene";
import { HealingJourney } from "@/components/landing/HealingJourney";
import { HumanWoundScene } from "@/components/landing/HumanWoundScene";
import { ProductReveal } from "@/components/landing/ProductReveal";
import { ProductShowcase } from "@/components/landing/ProductShowcase";
import { VascularGallery } from "@/components/landing/VascularGallery";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#080808]">
      {/* Emerging Sticky Sidebar — hidden on Scene 1 Gallery, reveals from Scene 2 */}
      <CinematicSidebar />

      <main>
        <VascularGallery />
        <HumanWoundScene />
        <ProductReveal />
        <HealingJourney />
        <ProductShowcase />
        <FinalBrandScene />
      </main>
    </div>
  );
}
