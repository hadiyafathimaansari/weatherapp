import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Settings as SettingsIcon, Download, Bell, MapPin, LocateFixed, Search } from 'lucide-react';
import { WeatherCard } from './WeatherCard';
import { HourlyChart } from './HourlyChart';
import { DailyForecast } from './DailyForecast';
import { Settings, UserSettings } from './Settings';
import { ExportModal } from './ExportModal';
import { WeatherService, CurrentWeather, HourlyWeather, DailyWeather } from '../../services/weather';
import { logout } from '../../services/firebase';

interface DashboardProps {
  user: any;
  onLogout: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [currentWeather, setCurrentWeather] = useState<CurrentWeather | null>(null);
  const [hourlyWeather, setHourlyWeather] = useState<HourlyWeather[]>([]);
  const [dailyWeather, setDailyWeather] = useState<DailyWeather[]>([]);
  const [location, setLocation] = useState({ lat: 0, lon: 0 });
  const [placeName, setPlaceName] = useState<string>('');
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ name: string; country?: string; lat: number; lon: number }>>([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [settings, setSettings] = useState<UserSettings>({
    temperatureUnit: 'celsius',
    windSpeedUnit: 'kmh',
    theme: 'auto',
    pushNotifications: true
  });

  useEffect(() => {
    const getCurrentLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            setLocation({ lat: latitude, lon: longitude });
            setPlaceName('My location');
            fetchWeatherData(latitude, longitude, 'My location');
          },
          (error) => {
            console.error('Location error:', error);
            // Default to London coordinates
            setLocation({ lat: 51.5074, lon: -0.1278 });
            setPlaceName('London');
            fetchWeatherData(51.5074, -0.1278, 'London');
          },
          { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
        );
      } else {
        setLocation({ lat: 51.5074, lon: -0.1278 });
        setPlaceName('London');
        fetchWeatherData(51.5074, -0.1278, 'London');
      }
    };

    getCurrentLocation();
  }, []);

  const fetchWeatherData = async (lat: number, lon: number, nameOverride?: string) => {
    try {
      setLoading(true);
      const [current, hourly, daily] = await Promise.all([
        WeatherService.getCurrentWeather(lat, lon, nameOverride || placeName),
        WeatherService.getHourlyWeather(lat, lon, 24),
        WeatherService.getDailyWeather(lat, lon, 7)
      ]);

      setCurrentWeather(current);
      setHourlyWeather(hourly);
      setDailyWeather(daily);
    } catch (error) {
      console.error('Error fetching weather data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchText.trim()) return;
    try {
      setSearching(true);
      const results = await WeatherService.searchCityByName(searchText.trim());
      setSearchResults(results);
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  const selectSearchResult = (r: { name: string; country?: string; lat: number; lon: number }) => {
    setLocation({ lat: r.lat, lon: r.lon });
    const name = r.country ? `${r.name}, ${r.country}` : r.name;
    setPlaceName(name);
    setSearchResults([]);
    setSearchText(name);
    fetchWeatherData(r.lat, r.lon, name);
  };

  const retryMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setLocation({ lat: latitude, lon: longitude });
        setPlaceName('My location');
        setSearchText('My location');
        fetchWeatherData(latitude, longitude, 'My location');
      },
      (error) => {
        console.error('Location retry error:', error);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  const handleLogout = async () => {
    try {
      await logout();
      onLogout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleSettingsChange = (newSettings: UserSettings) => {
    setSettings(newSettings);
  };

  const getUnits = () => {
    return settings.temperatureUnit === 'fahrenheit' ? 'imperial' : 'metric';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Top Navigation */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-20 flex items-center justify-between p-6"
      >
        <div className="flex items-center gap-4">
          <motion.h1
            className="text-3xl font-bold text-white bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent"
            whileHover={{ scale: 1.05 }}
          >
            SkyPulse AI
          </motion.h1>
          <span className="text-white/60">|</span>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-white/60" />
            <span className="text-white/80">{currentWeather?.location}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.1, y: -2 }}
            whileTap={{ scale: 0.9 }}
            className="p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-white hover:bg-white/20 transition-all duration-200 shadow-lg"
          >
            <Bell className="w-5 h-5" />
          </motion.button>
          
          <form onSubmit={handleSearch} className="hidden md:flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-3 py-2">
            <Search className="w-4 h-4 text-white/70" />
            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search city..."
              className="bg-transparent text-white placeholder-white/60 outline-none w-56"
            />
            <button type="submit" className="text-white/80 text-sm">
              {searching ? 'Searching...' : 'Search'}
            </button>
          </form>

          <motion.button
            whileHover={{ scale: 1.1, y: -2 }}
            whileTap={{ scale: 0.9 }}
            onClick={retryMyLocation}
            className="p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-white hover:bg-white/20 transition-all duration-200 shadow-lg"
          >
            <LocateFixed className="w-5 h-5" />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.1, y: -2 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowExport(true)}
            className="p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-white hover:bg-white/20 transition-all duration-200 shadow-lg"
          >
            <Download className="w-5 h-5" />
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.1, y: -2 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowSettings(true)}
            className="p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-white hover:bg-white/20 transition-all duration-200 shadow-lg"
          >
            <SettingsIcon className="w-5 h-5" />
          </motion.button>

          <motion.button
            onClick={handleLogout}
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-3 p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-white hover:bg-white/20 transition-all duration-200 shadow-lg"
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                className="w-8 h-8 rounded-full border-2 border-white/30"
              />
            ) : (
              <User className="w-5 h-5" />
            )}
            <span className="font-medium hidden sm:block">{user?.displayName || 'User'}</span>
          </motion.button>
        </div>
      </motion.nav>

      {searchResults.length > 0 && (
        <div className="absolute z-30 left-1/2 -translate-x-1/2 mt-2 bg-white/10 border border-white/20 rounded-xl backdrop-blur-xl w-[380px] max-w-[90vw] p-2">
          {searchResults.map((r, idx) => (
            <button
              key={`${r.name}-${r.lat}-${idx}`}
              onClick={() => selectSearchResult(r)}
              className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/15 text-white/90"
            >
              {r.name}{r.country ? `, ${r.country}` : ''}
            </button>
          ))}
        </div>
      )}

      {/* Main Content */}
      <div className="relative z-10 px-6 pb-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Current Weather */}
            <div className="lg:col-span-1 space-y-8">
              {currentWeather && <WeatherCard weather={currentWeather} units={getUnits()} />}
              
              {/* AI Suggestions Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.6 }}
                className="bg-gradient-to-br from-white/20 via-white/10 to-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/30 shadow-2xl"
              >
                <h3 className="text-white text-2xl font-bold mb-6 bg-gradient-to-r from-green-300 to-blue-300 bg-clip-text text-transparent">
                  AI Suggestions
                </h3>
                <div className="space-y-4">
                  <motion.div 
                    className="flex items-center gap-4 p-4 bg-white/10 rounded-xl hover:bg-white/15 transition-all cursor-pointer"
                    whileHover={{ scale: 1.02, x: 5 }}
                  >
                    <span className="text-3xl">👕</span>
                    <div>
                      <div className="text-white/90 font-medium">Light jacket recommended</div>
                      <div className="text-white/60 text-sm">Temperature feels cool today</div>
                    </div>
                  </motion.div>
                  <motion.div 
                    className="flex items-center gap-4 p-4 bg-white/10 rounded-xl hover:bg-white/15 transition-all cursor-pointer"
                    whileHover={{ scale: 1.02, x: 5 }}
                  >
                    <span className="text-3xl">☔</span>
                    <div>
                      <div className="text-white/90 font-medium">Carry an umbrella</div>
                      <div className="text-white/60 text-sm">Rain expected this afternoon</div>
                    </div>
                  </motion.div>
                  <motion.div 
                    className="flex items-center gap-4 p-4 bg-white/10 rounded-xl hover:bg-white/15 transition-all cursor-pointer"
                    whileHover={{ scale: 1.02, x: 5 }}
                  >
                    <span className="text-3xl">🚗</span>
                    <div>
                      <div className="text-white/90 font-medium">Good conditions for travel</div>
                      <div className="text-white/60 text-sm">Clear roads ahead</div>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            </div>

            {/* Middle Column - Charts */}
            <div className="lg:col-span-1 space-y-8">
              <HourlyChart data={hourlyWeather} units={getUnits()} />
            </div>

            {/* Right Column - Daily Forecast */}
            <div className="lg:col-span-1">
              <DailyForecast data={dailyWeather} />
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <Settings
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        onSettingsChange={handleSettingsChange}
      />
      
      <ExportModal
        isOpen={showExport}
        onClose={() => setShowExport(false)}
        currentLocation={location}
      />
    </div>
  );
};