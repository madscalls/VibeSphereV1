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

  return (
    <main aria-label="VibeSphere">
      <Nav
        selectedGenre={selectedGenre}
        onGenreChange={setSelectedGenre}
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
          selectedGenre={selectedGenre}
        />
      </Suspense>

      <Footer />
    </main>
  );
}

export default App;