import {
  lazy,
  Suspense,
  useState,
} from "react";

import Footer from "./Footer/Footer.jsx";
import Nav from "./Nav/Nav.jsx";

const SphereContent = lazy(
  () => import("./SphereContent/SphereContent.jsx")
);

function App() {
  const [selectedGenre, setSelectedGenre] =
    useState("all");

  const [customColor, setCustomColor] =
    useState(null);

  return (
    <main aria-label="VibeSphere">
      <Nav
        selectedGenre={selectedGenre}
        onGenreChange={setSelectedGenre}
        customColor={customColor}
        onColorChange={setCustomColor}
        onColorReset={() => setCustomColor(null)}
      />

      <Suspense
        fallback={
          <div
            className="sphere-loading"
            aria-hidden="true"
          />
        }
      >
        <SphereContent
          customColor={customColor}
          selectedGenre={selectedGenre}
        />
      </Suspense>

      <Footer />
    </main>
  );
}

export default App;