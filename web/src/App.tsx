import Hero from "./components/Hero";
import Navbar from "./components/Navbar";
import PrivacyWorkflow from "./components/PrivacyWorkflow";
import UploadCard from "./components/UploadCard";

function App() {
  return (
    <main className="min-h-screen bg-slate-100">
      <Navbar />

      <Hero />

      <PrivacyWorkflow />

      <div
        className="scroll-mt-24"
        id="upload-document"
      >
        <UploadCard />
      </div>
    </main>
  );
}

export default App;