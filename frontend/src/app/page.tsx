import Navbar from "@/components/layout/Navbar";
import HomeStory from "@/components/home/HomeStory";
import AboutSection from "@/components/about/AboutSection";
import UploadSection from "@/components/upload/UploadSection";
import Footer from "@/components/footer/Footer";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1">
        <HomeStory />
        <AboutSection />
        <UploadSection />
      </main>

      <Footer />
    </div>
  );
}
