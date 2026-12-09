import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BottomNav } from './components/BottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PullToRefresh } from './components/PullToRefresh';
import { ScrollToTop } from './components/ScrollToTop';
import { UploadStatus } from './components/album/PhotoParts';
import { Home } from './pages/Home';
import { Schedule } from './pages/Schedule';
import { MapPage } from './pages/MapPage';
import { Checklist } from './pages/Checklist';
import { Info } from './pages/Info';
import { Together } from './pages/Together';
import { WhiskyPage } from './pages/Whisky';
import { ConbiniPage } from './pages/Conbini';
import { WeatherPage } from './pages/Weather';
import { SpotsPage } from './pages/Spots';
import { SpotDetailPage } from './pages/SpotDetail';

function Pages() {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary resetKey={pathname}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/schedule" element={<Schedule />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/checklist" element={<Checklist />} />
        <Route path="/together" element={<Together />} />
        <Route path="/info" element={<Info />} />
        <Route path="/info/whisky" element={<WhiskyPage />} />
        <Route path="/info/spots" element={<SpotsPage />} />
        <Route path="/info/spots/:id" element={<SpotDetailPage />} />
        <Route path="/info/conbini" element={<ConbiniPage />} />
        <Route path="/info/weather" element={<WeatherPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <PullToRefresh />
      <div className="app">
        <Pages />
      </div>
      <UploadStatus />
      <BottomNav />
    </HashRouter>
  );
}
