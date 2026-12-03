import React, { useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Toast from './components/Toast';
import AuthModal from './components/AuthModal';
import BookingModal from './components/BookingModal';

// Pages
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import StationFinder from './pages/StationFinder';
import DemandPredictor from './pages/DemandPredictor';
import EmergencyAssist from './pages/EmergencyAssist';
import CostEstimator from './pages/CostEstimator';
import MyBookings from './pages/MyBookings';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  const [activePage, setActivePage] = useState('landing');
  const [selectedStation, setSelectedStation] = useState(null);
  
  // Modals & Toasts
  const [bookingStation, setBookingStation] = useState(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'info' });

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  const handleOpenBooking = (station) => {
    setBookingStation(station);
    setIsBookingOpen(true);
  };

  const renderPage = () => {
    switch (activePage) {
      case 'landing':
        return (
          <LandingPage 
            setActivePage={setActivePage} 
            onOpenAuth={() => setIsAuthOpen(true)} 
          />
        );
      case 'dashboard':
        return (
          <Dashboard 
            setActivePage={setActivePage}
            setSelectedStation={setSelectedStation}
            onBookStation={handleOpenBooking}
          />
        );
      case 'stations':
        return (
          <StationFinder 
            selectedStation={selectedStation}
            setSelectedStation={setSelectedStation}
            onBookStation={handleOpenBooking}
          />
        );
      case 'demand':
        return <DemandPredictor />;
      case 'emergency':
        return <EmergencyAssist onBookStation={handleOpenBooking} />;
      case 'cost':
        return <CostEstimator />;
      case 'bookings':
        return (
          <MyBookings 
            onOpenAuth={() => setIsAuthOpen(true)}
            onToast={showToast}
          />
        );
      case 'admin':
        return <AdminDashboard onToast={showToast} />;
      default:
        return <LandingPage setActivePage={setActivePage} onOpenAuth={() => setIsAuthOpen(true)} />;
    }
  };

  const isLanding = activePage === 'landing';

  return (
    <AuthProvider>
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col antialiased">
        <Navbar 
          activePage={activePage} 
          setActivePage={setActivePage} 
          onOpenAuth={() => setIsAuthOpen(true)} 
        />

        <div className="flex-1 flex max-w-7xl w-full mx-auto">
          {/* Sidebar on desktop (hide on landing for clean hero presentation) */}
          {!isLanding && (
            <Sidebar activePage={activePage} setActivePage={setActivePage} />
          )}

          <main className={`flex-1 px-4 sm:px-6 lg:px-8 pb-16 ${!isLanding ? 'overflow-y-auto' : ''}`}>
            {renderPage()}
          </main>
        </div>

        {/* Global Modals */}
        <AuthModal 
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          onSuccess={(msg) => showToast(msg, 'success')}
        />

        <BookingModal
          station={bookingStation}
          isOpen={isBookingOpen}
          onClose={() => setIsBookingOpen(false)}
          onSuccess={(msg) => showToast(msg, 'success')}
          onOpenAuth={() => {
            setIsBookingOpen(false);
            setIsAuthOpen(true);
          }}
        />

        <Toast 
          message={toast.message}
          type={toast.type}
          onClose={() => setToast({ message: '', type: 'info' })}
        />
      </div>
    </AuthProvider>
  );
}
