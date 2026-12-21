import { lazy, Suspense } from 'react'

import Footer from './Footer/Footer.jsx'
import Nav from './Nav/Nav.jsx'

const SphereContent = lazy(
  () => import('./SphereContent/SphereContent.jsx'),
)

function App() {
  return (
    <main aria-label="VibeSphere">
      <Nav />
      <Suspense fallback={<div className="sphere-loading" aria-hidden="true" />}>
        <SphereContent />
      </Suspense>
      <Footer />
    </main>
  )
}

export default App
