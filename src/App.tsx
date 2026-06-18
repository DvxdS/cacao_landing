import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';

// /data tire Recharts (lourd) : on le charge à la demande pour alléger la landing.
const DataPage = lazy(() =>
  import('./pages/DataPage').then((m) => ({ default: m.DataPage })),
);

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/data"
        element={
          <Suspense fallback={<div className="min-h-screen bg-ivory-100" />}>
            <DataPage />
          </Suspense>
        }
      />
    </Routes>
  );
}

export default App;
