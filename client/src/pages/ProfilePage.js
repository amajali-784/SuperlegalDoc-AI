import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentUser } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

// Indian States and Cities data
const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli',
  'Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
];

const STATE_CITIES = {
  'Karnataka': ['Bangalore', 'Mysore', 'Hubli', 'Mangalore', 'Belgaum', 'Gulbarga', 'Davangere', 'Shimoga', 'Tumkur', 'Raichur'],
  'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Aurangabad', 'Solapur', 'Amravati', 'Kolhapur', 'Sangli', 'Jalgaon'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tirunelveli', 'Erode', 'Vellore', 'Dindigul', 'Thanjavur'],
  'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar', 'Jamnagar', 'Gandhinagar', 'Junagadh', 'Gandhidham', 'Anand'],
  'Delhi': ['New Delhi', 'Delhi'],
  'West Bengal': ['Kolkata', 'Howrah', 'Durgapur', 'Asansol', 'Siliguri', 'Bardhaman', 'Malda', 'Kharagpur', 'Haldia', 'Jalpaiguri'],
  'Rajasthan': ['Jaipur', 'Jodhpur', 'Kota', 'Bikaner', 'Ajmer', 'Udaipur', 'Bhilwara', 'Alwar', 'Bharatpur', 'Sikar'],
  'Uttar Pradesh': ['Lucknow', 'Kanpur', 'Agra', 'Varanasi', 'Meerut', 'Allahabad', 'Bareilly', 'Ghaziabad', 'Aligarh', 'Moradabad'],
  'Telangana': ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Ramagundam', 'Khammam', 'Mahbubnagar', 'Nalgonda', 'Adilabad', 'Suryapet'],
  'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Nellore', 'Kurnool', 'Rajahmundry', 'Tirupati', 'Kakinada', 'Kadapa', 'Anantapur'],
  'Kerala': ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Malappuram', 'Kannur', 'Kollam', 'Alappuzha', 'Palakkad', 'Kottayam'],
  'Punjab': ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Pathankot', 'Hoshiarpur', 'Batala', 'Moga', 'Abohar'],
  'Haryana': ['Faridabad', 'Gurgaon', 'Panipat', 'Ambala', 'Yamunanagar', 'Rohtak', 'Hisar', 'Karnal', 'Sonipat', 'Panchkula'],
  'Madhya Pradesh': ['Indore', 'Bhopal', 'Gwalior', 'Jabalpur', 'Ujjain', 'Raipur', 'Dewas', 'Satna', 'Ratlam', 'Rewa'],
  'Odisha': ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Berhampur', 'Sambalpur', 'Puri', 'Balasore', 'Bhadrak', 'Baripada', 'Jharsuguda'],
  'Assam': ['Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat', 'Nagaon', 'Tinsukia', 'Tezpur', 'Bongaigaon', 'Dhubri', 'Diphu'],
  'Bihar': ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Purnia', 'Darbhanga', 'Bihar Sharif', 'Arrah', 'Begusarai', 'Katihar'],
  'Jharkhand': ['Jamshedpur', 'Dhanbad', 'Ranchi', 'Bokaro', 'Hazaribagh', 'Deoghar', 'Giridih', 'Ramgarh', 'Medininagar', 'Chirkunda'],
  'Chhattisgarh': ['Raipur', 'Bhilai', 'Bilaspur', 'Korba', 'Rajpur', 'Raigarh', 'Jagdalpur', 'Ambikapur', 'Durg', 'Rajnandgaon'],
  'Himachal Pradesh': ['Shimla', 'Mandi', 'Solan', 'Dharamshala', 'Kullu', 'Chamba', 'Palampur', 'Nahan', 'Bilaspur', 'Una'],
  'Uttarakhand': ['Dehradun', 'Haridwar', 'Roorkee', 'Haldwani', 'Rudrapur', 'Kashipur', 'Rishikesh', 'Nainital', 'Almora', 'Pithoragarh'],
  'Goa': ['Panaji', 'Vasco da Gama', 'Margao', 'Mapusa', 'Ponda', 'Bicholim', 'Curchorem', 'Valpoi', 'Canacona', 'Sanguem'],
  'Tripura': ['Agartala', 'Udaipur', 'Dharmanagar', 'Kailasahar', 'Belonia', 'Khowai', 'Ambassa', 'Sabroom', 'Amarpur', 'Teliamura'],
  'Manipur': ['Imphal', 'Thoubal', 'Bishnupur', 'Churachandpur', 'Ukhrul', 'Kakching', 'Lilong', 'Mayang Imphal', 'Moirang', 'Nambol'],
  'Meghalaya': ['Shillong', 'Tura', 'Jowai', 'Nongpoh', 'Williamnagar', 'Baghmara', 'Resubelpara', 'Mairang', 'Mawkyrwat', 'Ampati'],
  'Mizoram': ['Aizawl', 'Lunglei', 'Saiha', 'Champhai', 'Kolasib', 'Serchhip', 'Lawngtlai', 'Mamit', 'Khawzawl', 'Hnahthial'],
  'Nagaland': ['Kohima', 'Dimapur', 'Mokokchung', 'Tuensang', 'Wokha', 'Zunheboto', 'Mon', 'Phek', 'Kiphire', 'Longleng'],
  'Arunachal Pradesh': ['Itanagar', 'Naharlagun', 'Tawang', 'Bomdila', 'Pasighat', 'Ziro', 'Tezu', 'Daporijo', 'Along', 'Khonsa'],
  'Sikkim': ['Gangtok', 'Namchi', 'Mangan', 'Gyalshing', 'Singtam', 'Rangpo', 'Jorethang', 'Ravangla', 'Pakyong', 'Soreng']
};

const COUNTRIES = ['India', 'United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'Japan', 'China', 'Singapore', 'Other'];

const ProfilePage = () => {
  const navigate = useNavigate();
  const { t, language, changeLanguage } = useLanguage();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    languagePref: 'english',
    password: '',
    confirmPassword: '',
    notifications: true,
    lastLogin: '',
    city: '',
    state: '',
    country: 'India'
  });
  const [availableStates, setAvailableStates] = useState(INDIAN_STATES);
  const [availableCities, setAvailableCities] = useState([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDownloadConfirm, setShowDownloadConfirm] = useState(false);
  const [downloadPassword, setDownloadPassword] = useState('');
  const [error, setError] = useState('');

  // Fetch user data from API
  useEffect(() => {
    const fetchUser = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await getCurrentUser();

        if (response.data) {
          setUser(response.data);
          const userData = response.data;
          const country = userData.country || 'India';
          const state = userData.state || '';
          const city = userData.city || '';
          
          setFormData({
            name: userData.name,
            email: userData.email,
            phone: userData.phone || '',
            languagePref: userData.languagePref || 'english',
            password: '',
            confirmPassword: '',
            notifications: userData.notifications !== undefined ? userData.notifications : true,
            lastLogin: userData.lastLogin || '',
            city: city,
            state: state,
            country: country
          });
          
          // Set available states and cities based on loaded data
          if (country === 'India') {
            setAvailableStates(INDIAN_STATES);
            if (state && STATE_CITIES[state]) {
              setAvailableCities(STATE_CITIES[state]);
            }
          } else {
            setAvailableStates([]);
            setAvailableCities([]);
          }
        } else {
          setError('Failed to load user profile');
        }
      } catch (err) {
        console.error('Error fetching user profile:', err);
        setError(err.response?.data?.msg || 'Failed to load user profile');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    // Handle country/state changes to update available options
    if (name === 'country') {
      setFormData({
        ...formData,
        [name]: value,
        state: '', // Reset state when country changes
        city: ''   // Reset city when country changes
      });
      if (value === 'India') {
        setAvailableStates(INDIAN_STATES);
        setAvailableCities([]);
      } else {
        setAvailableStates([]);
        setAvailableCities([]);
      }
    } else if (name === 'state') {
      setFormData({
        ...formData,
        [name]: value,
        city: '' // Reset city when state changes
      });
      // Update available cities based on selected state
      if (formData.country === 'India' && STATE_CITIES[value]) {
        setAvailableCities(STATE_CITIES[value]);
      } else {
        setAvailableCities([]);
      }
    } else {
      setFormData({
        ...formData,
        [name]: type === 'checkbox' ? checked : value
      });
    }
  };
  
  // Update cities when component loads with existing state
  useEffect(() => {
    if (formData.country === 'India' && formData.state && STATE_CITIES[formData.state]) {
      setAvailableCities(STATE_CITIES[formData.state]);
    }
  }, [formData.country, formData.state]);

  const handleSave = async () => {
    try {
      // In a real app, this would be an API call to update user profile
      console.log('Saving profile:', formData);

      // Since we don't have a specific user profile update API,
      // we'll simulate the update locally for now
      setUser({
        ...user,
        name: formData.name,
        phone: formData.phone,
        languagePref: formData.languagePref,
        notifications: formData.notifications,
        city: formData.city,
        state: formData.state,
        country: formData.country
      });

      setIsEditing(false);
      alert('Profile updated successfully!');
    } catch (err) {
      console.error('Error updating profile:', err);
      setError(err.response?.data?.msg || 'Failed to update profile');
      alert('Error updating profile: ' + (err.response?.data?.msg || 'Unknown error'));
    }
  };

  const handleChangePassword = async () => {
    if (formData.password !== formData.confirmPassword) {
      alert('Passwords do not match!');
      return;
    }

    if (formData.password.length < 6) {
      alert('Password must be at least 6 characters long!');
      return;
    }

    try {
      // Since we don't have a specific password change API,
      // we'll simulate the password change
      console.log('Changing password');
      setFormData({
        ...formData,
        password: '',
        confirmPassword: ''
      });
      alert('Password changed successfully!');
    } catch (err) {
      console.error('Error changing password:', err);
      setError(err.response?.data?.msg || 'Failed to change password');
      alert('Error changing password: ' + (err.response?.data?.msg || 'Unknown error'));
    }
  };

  const handleDeleteAccount = async () => {
    try {
      // Since we don't have a specific account deletion API,
      // we'll simulate the deletion
      console.log('Deleting account');
      setShowDeleteConfirm(false);
      alert('Account deleted successfully!');
      // Redirect to login or home page
      navigate('/login');
    } catch (err) {
      console.error('Error deleting account:', err);
      setError(err.response?.data?.msg || 'Failed to delete account');
      alert('Error deleting account: ' + (err.response?.data?.msg || 'Unknown error'));
    }
  };

  const handleDownloadData = async () => {
    try {
      // Simulate password verification
      if (!downloadPassword) {
        alert('Please enter your password');
        return;
      }

      // In a real app, this would verify the password and download user data
      console.log('Downloading data with password verification');

      // Create text content for download
      const userData = `
User Profile Data
=================

Name: ${user.name}
Email: ${user.email}
Phone: ${user.phone || 'Not provided'}
Address: 
  City: ${user.city || 'Not provided'}
  State: ${user.state || 'Not provided'}
  Country: ${user.country || 'Not provided'}
Language Preference: ${user.languagePref}
Notifications: ${user.notifications ? 'Enabled' : 'Disabled'}
Role: ${user.role}
Last Login: ${user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}
      `.trim();

      // Create and download text file
      const blob = new Blob([userData], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `user-profile-data-${user.email}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setShowDownloadConfirm(false);
      setDownloadPassword('');
      alert('Data downloaded successfully!');
    } catch (err) {
      console.error('Error downloading data:', err);
      setError(err.response?.data?.msg || 'Failed to download data');
      alert('Error downloading data: ' + (err.response?.data?.msg || 'Unknown error'));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-red-600 font-medium">{error}</div>
          <button
            onClick={() => navigate('/dashboard')}
            className="mt-4 px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* animated gradient background + blobs */}
      <style>{`
        .ai-gradient { background: linear-gradient(135deg,#06b6d4 0%,#7c3aed 50%,#a78bfa 100%); background-size: 300% 300%; animation: gradientShift 12s ease infinite; }
        @keyframes gradientShift { 0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%} }
        .floaty { position:absolute; border-radius:50%; filter:blur(40px); opacity:0.45; animation: floaty 8s ease-in-out infinite; }
        .floaty.slow { animation-duration:14s; }
        @keyframes floaty { 0%{transform:translateY(0) translateX(0) scale(1)}50%{transform:translateY(-30px) translateX(20px) scale(1.05)}100%{transform:translateY(0) translateX(0) scale(1)} }
      `}</style>

      <div className="ai-gradient absolute inset-0 -z-10 opacity-95" />
      <div className="floaty slow" style={{ width: 360, height: 360, background: 'rgba(99,102,241,0.18)', top: -80, left: -80 }} />
      <div className="floaty" style={{ width: 240, height: 240, background: 'rgba(6,182,212,0.14)', bottom: -40, right: -40 }} />
      <div className="floaty" style={{ width: 160, height: 160, background: 'rgba(168,85,247,0.12)', top: 120, right: 40 }} />

      {/* Header */}
      <div className="bg-white/10 backdrop-blur-sm shadow-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="bg-white/10 text-white p-2 rounded-lg shadow backdrop-blur-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-white">{t('profile')}</h1>
            </div>
            <div className="flex items-center space-x-3">
              {/* Language Selector */}
              <select
                value={language}
                onChange={(e) => changeLanguage(e.target.value)}
                className="block pl-3 pr-10 py-2 text-base border border-white/20 rounded-md bg-white/10 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm"
              >
                <option value="english" className="bg-gray-800">English</option>
                <option value="kannada" className="bg-gray-800">ಕನ್ನಡ</option>
                <option value="hindi" className="bg-gray-800">हिंदी</option>
              </select>

              <button
                onClick={() => navigate('/dashboard')}
                className="px-4 py-2 border border-white/20 text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
              >
                {t('backToDashboard')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 overflow-hidden">
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Profile Info */}
              <div className="md:col-span-2">
                <div className="bg-white/5 rounded-lg p-6 border border-white/10 backdrop-blur-sm">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-lg font-medium text-white">{t('personalInformation')}</h2>
                    {!isEditing && (
                      <button
                        onClick={() => setIsEditing(true)}
                        className="px-3 py-1 border border-white/20 text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
                      >
                        {t('edit')}
                      </button>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="space-y-4">
                      <div>
                        <label htmlFor="name" className="block text-sm font-medium text-white">
                          {t('fullName')}
                        </label>
                        <input
                          type="text"
                          id="name"
                          name="name"
                          value={formData.name}
                          onChange={handleInputChange}
                          className="mt-1 block w-full px-3 py-2 border border-white/20 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm bg-white/10 text-white backdrop-blur-sm"
                        />
                      </div>

                      <div>
                        <label htmlFor="email" className="block text-sm font-medium text-white">
                          {t('email')}
                        </label>
                        <input
                          type="email"
                          id="email"
                          name="email"
                          value={formData.email}
                          readOnly
                          className="mt-1 block w-full px-3 py-2 border border-white/20 rounded-md shadow-sm bg-white/10 text-white sm:text-sm backdrop-blur-sm opacity-70"
                        />
                        <p className="mt-1 text-xs text-white/70">
                          {t('email')} cannot be changed
                        </p>
                      </div>

                      <div>
                        <label htmlFor="phone" className="block text-sm font-medium text-white">
                          {t('phone')}
                        </label>
                        <input
                          type="tel"
                          id="phone"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          className="mt-1 block w-full px-3 py-2 border border-white/20 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm bg-white/10 text-white backdrop-blur-sm"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label htmlFor="country" className="block text-sm font-medium text-white">
                            Country
                          </label>
                          <select
                            id="country"
                            name="country"
                            value={formData.country}
                            onChange={handleInputChange}
                            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-white/20 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm bg-white/10 text-white backdrop-blur-sm"
                          >
                            {COUNTRIES.map(country => (
                              <option key={country} value={country} className="bg-gray-800 text-white">
                                {country}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label htmlFor="state" className="block text-sm font-medium text-white">
                            State
                          </label>
                          {formData.country === 'India' && availableStates.length > 0 ? (
                            <select
                              id="state"
                              name="state"
                              value={formData.state}
                              onChange={handleInputChange}
                              className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-white/20 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm bg-white/10 text-white backdrop-blur-sm"
                            >
                              <option value="" className="bg-gray-800 text-white">Select State</option>
                              {availableStates.map(state => (
                                <option key={state} value={state} className="bg-gray-800 text-white">
                                  {state}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              id="state"
                              name="state"
                              value={formData.state}
                              onChange={handleInputChange}
                              placeholder="Enter state"
                              className="mt-1 block w-full px-3 py-2 border border-white/20 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm bg-white/10 text-white backdrop-blur-sm"
                            />
                          )}
                        </div>

                        <div>
                          <label htmlFor="city" className="block text-sm font-medium text-white">
                            City
                          </label>
                          {formData.country === 'India' && formData.state && availableCities.length > 0 ? (
                            <select
                              id="city"
                              name="city"
                              value={formData.city}
                              onChange={handleInputChange}
                              className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-white/20 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm bg-white/10 text-white backdrop-blur-sm"
                            >
                              <option value="" className="bg-gray-800 text-white">Select City</option>
                              {availableCities.map(city => (
                                <option key={city} value={city} className="bg-gray-800 text-white">
                                  {city}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              id="city"
                              name="city"
                              value={formData.city}
                              onChange={handleInputChange}
                              placeholder="Enter city"
                              className="mt-1 block w-full px-3 py-2 border border-white/20 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm bg-white/10 text-white backdrop-blur-sm"
                            />
                          )}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="languagePref" className="block text-sm font-medium text-white">
                          {t('preferredLanguage')}
                        </label>
                        <select
                          id="languagePref"
                          name="languagePref"
                          value={formData.languagePref}
                          onChange={handleInputChange}
                          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm rounded-md bg-white/10 text-white backdrop-blur-sm"
                        >
                          <option value="english" className="text-gray-900">English</option>
                          <option value="kannada" className="text-gray-900">ಕನ್ನಡ</option>
                          <option value="hindi" className="text-gray-900">हिंदी</option>
                        </select>
                      </div>

                      {/* Notifications Toggle */}
                      <div className="flex items-center">
                        <input
                          id="notifications"
                          name="notifications"
                          type="checkbox"
                          checked={formData.notifications}
                          onChange={handleInputChange}
                          className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-white/20 rounded bg-white/10"
                        />
                        <label htmlFor="notifications" className="ml-2 block text-sm text-white">
                          {t('enableNotifications')}
                        </label>
                      </div>

                      <div className="flex space-x-3 pt-4">
                        <button
                          onClick={handleSave}
                          className="px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
                        >
                          {t('saveChanges')}
                        </button>
                        <button
                          onClick={() => setIsEditing(false)}
                          className="px-4 py-2 border border-white/20 text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 transition-colors"
                        >
                          {t('cancel')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-white/70">
                          Full Name
                        </label>
                        <p className="mt-1 text-sm text-white">{user.name}</p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-white/70">
                          Email Address
                        </label>
                        <p className="mt-1 text-sm text-white">{user.email}</p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-white/70">
                          Phone Number
                        </label>
                        <p className="mt-1 text-sm text-white">{user.phone || 'Not provided'}</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-white/70">
                            City
                          </label>
                          <p className="mt-1 text-sm text-white">{user.city || 'Not provided'}</p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-white/70">
                            State
                          </label>
                          <p className="mt-1 text-sm text-white">{user.state || 'Not provided'}</p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-white/70">
                            Country
                          </label>
                          <p className="mt-1 text-sm text-white">{user.country || 'Not provided'}</p>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-white/70">
                          Preferred Language
                        </label>
                        <p className="mt-1 text-sm text-white">
                          {user.languagePref === 'english' ? 'English' :
                            user.languagePref === 'kannada' ? 'ಕನ್ನಡ' : 'हिंदी'}
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-white/70">
                          Notifications
                        </label>
                        <p className="mt-1 text-sm text-white">
                          {user.notifications ? 'Enabled' : 'Disabled'}
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-white/70">
                          Last Login
                        </label>
                        <p className="mt-1 text-sm text-white">
                          {user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-white/70">
                          Role
                        </label>
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 mt-1">
                          {user.role}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Password Change */}
                <div className="mt-6 bg-white/5 rounded-lg p-6 border border-white/10 backdrop-blur-sm">
                  <h2 className="text-lg font-medium text-white mb-4">{t('changePassword')}</h2>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="password" className="block text-sm font-medium text-white">
                        {t('newPassword')}
                      </label>
                      <input
                        type="password"
                        id="password"
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        className="mt-1 block w-full px-3 py-2 border border-white/20 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm bg-white/10 text-white backdrop-blur-sm"
                      />
                    </div>

                    <div>
                      <label htmlFor="confirmPassword" className="block text-sm font-medium text-white">
                        {t('confirmNewPassword')}
                      </label>
                      <input
                        type="password"
                        id="confirmPassword"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        className="mt-1 block w-full px-3 py-2 border border-white/20 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm bg-white/10 text-white backdrop-blur-sm"
                      />
                    </div>

                    <button
                      onClick={handleChangePassword}
                      className="px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
                    >
                      {t('changePassword')}
                    </button>
                  </div>
                </div>
              </div>

              {/* Account Actions */}
              <div>
                <div className="bg-white/5 rounded-lg p-6 border border-white/10 backdrop-blur-sm">
                  <h2 className="text-lg font-medium text-white mb-4">{t('accountActions')}</h2>

                  <div className="space-y-4">
                    <button
                      onClick={() => setShowDownloadConfirm(true)}
                      className="w-full flex items-center justify-between px-4 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
                    >
                      <span>{t('downloadData')}</span>
                      <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                    </button>

                    <button className="w-full flex items-center justify-between px-4 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors">
                      <span>{t('notificationSettings')}</span>
                      <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                      </svg>
                    </button>

                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="w-full flex items-center justify-between px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600/80 hover:bg-red-700 transition-colors"
                    >
                      <span>{t('deleteAccount')}</span>
                      <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Download Data Confirmation Modal */}
      {showDownloadConfirm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100">
                <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="text-lg leading-6 font-medium text-gray-900 mt-4 text-center">
                Download Your Data
              </h3>
              <div className="mt-2 px-7 py-3">
                <p className="text-sm text-gray-500 text-center">
                  For security purposes, please enter your password to download your data.
                </p>
                <div className="mt-4">
                  <label htmlFor="downloadPassword" className="block text-sm font-medium text-gray-700">
                    Password
                  </label>
                  <input
                    type="password"
                    id="downloadPassword"
                    value={downloadPassword}
                    onChange={(e) => setDownloadPassword(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  />
                </div>
              </div>
              <div className="items-center px-4 py-3">
                <button
                  onClick={handleDownloadData}
                  className="px-4 py-2 bg-indigo-600 text-white text-base font-medium rounded-md w-full shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  Download Data
                </button>
                <button
                  onClick={() => {
                    setShowDownloadConfirm(false);
                    setDownloadPassword('');
                  }}
                  className="mt-3 px-4 py-2 bg-white border border-gray-300 text-gray-700 text-base font-medium rounded-md w-full shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-lg leading-6 font-medium text-gray-900 mt-4">
                Delete Account
              </h3>
              <div className="mt-2 px-7 py-3">
                <p className="text-sm text-gray-500">
                  Are you sure you want to delete your account? This action cannot be undone. All your data will be permanently removed.
                </p>
              </div>
              <div className="items-center px-4 py-3">
                <button
                  onClick={handleDeleteAccount}
                  className="px-4 py-2 bg-red-600 text-white text-base font-medium rounded-md w-full shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  Delete Account
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="mt-3 px-4 py-2 bg-white border border-gray-300 text-gray-700 text-base font-medium rounded-md w-full shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;