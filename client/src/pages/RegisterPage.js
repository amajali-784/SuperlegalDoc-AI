import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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

const RegisterPage = () => {
  const navigate = useNavigate();
  const { t, language, changeLanguage } = useLanguage();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'user',
    languagePref: language, // Use current language as default
    licenseNumber: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',
    specialization: ''
  });

  const [availableStates, setAvailableStates] = useState(INDIAN_STATES);
  const [availableCities, setAvailableCities] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    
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
        [name]: value
      });
    }

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: ''
      });
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Name validation (min 3 characters)
    if (!formData.name.trim()) {
      newErrors.name = t('nameRequired');
    } else if (formData.name.trim().length < 3) {
      newErrors.name = 'Name must be at least 3 characters';
    }

    // Email validation (.com only)
    if (!formData.email.trim()) {
      newErrors.email = t('emailRequired');
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = t('emailInvalid');
    } else if (!formData.email.endsWith('.com')) {
      newErrors.email = 'Email must end with .com';
    }

    // Phone validation (Indian +91 with 10 digits)
    if (!formData.phone.trim()) {
      newErrors.phone = t('phoneRequired');
    } else if (!/^\+91[6-9]\d{9}$/.test(formData.phone)) {
      newErrors.phone = 'Phone must be in format +91XXXXXXXXXX (10 digits after +91, starting with 6-9)';
    }

    // Password validation (critical/strong)
    if (!formData.password) {
      newErrors.password = t('passwordRequired');
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = 'Password must contain at least one uppercase letter, one lowercase letter, and one number';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = t('passwordsDoNotMatch');
    }

    // Location fields validation
    if (!formData.city.trim()) {
      newErrors.city = 'City is required';
    }

    if (!formData.state.trim()) {
      newErrors.state = 'State is required';
    }

    if (!formData.pincode.trim()) {
      newErrors.pincode = 'Pincode is required';
    } else if (!/^\d{6}$/.test(formData.pincode)) {
      newErrors.pincode = 'Pincode must be 6 digits';
    }

    // Advocate-specific validation
    if (formData.role === 'advocate') {
      if (!formData.licenseNumber.trim()) {
        newErrors.licenseNumber = 'License number is required for advocates';
      }
      if (!formData.specialization) {
        newErrors.specialization = 'Specialization is required for advocates';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const { register: authRegister } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    setMessage('');

    try {
      const response = await authRegister(formData);

      if (response.success) {
        if (formData.role === 'advocate') {
          setMessage('Registration successful! Please wait for admin approval before logging in.');
        } else {
          setMessage(t('registrationSuccessful'));
        }
        setTimeout(() => {
          navigate('/login');
        }, formData.role === 'advocate' ? 3000 : 2000);
      }
    } catch (err) {
      if (err.response && err.response.data) {
        setMessage(err.response.data.msg || t('registrationFailed'));
      } else {
        setMessage(t('registrationFailedTryAgain'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cyan-500 to-purple-600 py-12 px-4 sm:px-6 lg:px-8">
      {/* Animated background elements */}
      <style>{`
        .floaty { position:absolute; border-radius:50%; filter:blur(40px); opacity:0.3; animation: floaty 8s ease-in-out infinite; }
        .floaty.slow { animation-duration:14s; }
        @keyframes floaty { 0%{transform:translateY(0) translateX(0) scale(1)}50%{transform:translateY(-30px) translateX(20px) scale(1.05)}100%{transform:translateY(0) translateX(0) scale(1)} }
      `}</style>
      <div className="floaty slow" style={{ width: 360, height: 360, background: 'rgba(255,255,255,0.18)', top: -80, left: -80 }} />
      <div className="floaty" style={{ width: 240, height: 240, background: 'rgba(255,255,255,0.14)', bottom: -40, right: -40 }} />
      <div className="floaty" style={{ width: 160, height: 160, background: 'rgba(255,255,255,0.12)', top: 120, right: 40 }} />

      <div className="max-w-2xl w-full space-y-8">
        {/* Language Selector */}
        <div className="flex justify-end">
          <select
            value={language}
            onChange={(e) => {
              changeLanguage(e.target.value);
              setFormData({ ...formData, languagePref: e.target.value });
            }}
            className="block pl-3 pr-10 py-2 text-base border border-white/20 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md bg-white/10 text-white backdrop-blur-sm"
          >
            <option value="english" className="text-gray-900">English</option>
            <option value="kannada" className="text-gray-900">ಕನ್ನಡ</option>
            <option value="hindi" className="text-gray-900">हिंदी</option>
          </select>
        </div>

        <div>
          <div className="flex justify-center mb-6">
            <div className="bg-white/10 p-3 rounded-xl backdrop-blur-sm border border-white/20">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-white drop-shadow-lg">
            {t('createAccount')}
          </h2>
          <p className="mt-2 text-center text-sm text-white/80">
            Create a new account to get started
          </p>
        </div>

        {message && (
          <div className={`rounded-md p-4 backdrop-blur-sm border ${message.includes('successful') ? 'bg-green-500/20 text-white border-white/10' : 'bg-red-500/20 text-white border-white/10'}`}>
            {message}
          </div>
        )}

        <form className="mt-8 space-y-6 bg-white/10 backdrop-blur-sm shadow-xl rounded-lg p-8 border border-white/20" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-6">
            {/* Role Selector */}
            <div className="md:col-span-2">
              <label htmlFor="role" className="block text-sm font-medium text-white/90">
                {t('role')}
              </label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="mt-1 block w-full pl-3 pr-10 py-3 text-base border border-white/20 focus:outline-none focus:ring-2 focus:ring-white focus:border-white sm:text-sm rounded-lg backdrop-blur-sm bg-white/10 text-white"
              >
                <option value="user" className="text-gray-900">{t('user')}</option>
                <option value="advocate" className="text-gray-900">{t('advocate')}</option>
              </select>
            </div>

            {/* Name */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-white/90">
                {t('fullName')}
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={handleChange}
                className={`mt-1 block w-full px-4 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white focus:border-white backdrop-blur-sm bg-white/10 text-white placeholder-white/60 ${errors.name ? 'border-red-300' : 'border-white/20'}`}
                placeholder="Enter your full name"
              />
              {errors.name && <p className="mt-1 text-sm text-red-200">{errors.name}</p>}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-white/90">
                {t('email')}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleChange}
                className={`mt-1 block w-full px-4 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white focus:border-white backdrop-blur-sm bg-white/10 text-white placeholder-white/60 ${errors.email ? 'border-red-300' : 'border-white/20'}`}
                placeholder="you@example.com"
              />
              {errors.email && <p className="mt-1 text-sm text-red-200">{errors.email}</p>}
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-white/90">
                {t('phone')} * (Format: +91XXXXXXXXXX)
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                placeholder="+91XXXXXXXXXX"
                value={formData.phone}
                onChange={handleChange}
                className={`mt-1 block w-full px-4 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white focus:border-white backdrop-blur-sm bg-white/10 text-white placeholder-white/60 ${errors.phone ? 'border-red-300' : 'border-white/20'}`}
              />
              {errors.phone && <p className="mt-1 text-sm text-red-200">{errors.phone}</p>}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-white/90">
                {t('password')}
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={formData.password}
                onChange={handleChange}
                className={`mt-1 block w-full px-4 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white focus:border-white backdrop-blur-sm bg-white/10 text-white placeholder-white/60 ${errors.password ? 'border-red-300' : 'border-white/20'}`}
                placeholder="••••••••"
              />
              {errors.password && <p className="mt-1 text-sm text-red-200">{errors.password}</p>}
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-white/90">
                {t('confirmPassword')}
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                value={formData.confirmPassword}
                onChange={handleChange}
                className={`mt-1 block w-full px-4 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white focus:border-white backdrop-blur-sm bg-white/10 text-white placeholder-white/60 ${errors.confirmPassword ? 'border-red-300' : 'border-white/20'}`}
                placeholder="••••••••"
              />
              {errors.confirmPassword && <p className="mt-1 text-sm text-red-200">{errors.confirmPassword}</p>}
            </div>

            {/* Language Preference */}
            <div>
              <label htmlFor="languagePref" className="block text-sm font-medium text-white/90">
                {t('preferredLanguage')}
              </label>
              <select
                id="languagePref"
                name="languagePref"
                value={formData.languagePref}
                onChange={handleChange}
                className="mt-1 block w-full pl-3 pr-10 py-3 text-base border border-white/20 focus:outline-none focus:ring-2 focus:ring-white focus:border-white sm:text-sm rounded-lg backdrop-blur-sm bg-white/10 text-white"
              >
                <option value="english" className="text-gray-900">English</option>
                <option value="kannada" className="text-gray-900">ಕನ್ನಡ</option>
                <option value="hindi" className="text-gray-900">हिंदी</option>
              </select>
            </div>

            {/* Country */}
            <div>
              <label htmlFor="country" className="block text-sm font-medium text-white/90">
                Country *
              </label>
              <select
                id="country"
                name="country"
                required
                value={formData.country}
                onChange={handleChange}
                className="mt-1 block w-full pl-3 pr-10 py-3 text-base border border-white/20 focus:outline-none focus:ring-2 focus:ring-white focus:border-white sm:text-sm rounded-lg backdrop-blur-sm bg-white/10 text-white"
              >
                {COUNTRIES.map(country => (
                  <option key={country} value={country} className="bg-gray-800 text-white">
                    {country}
                  </option>
                ))}
              </select>
            </div>

            {/* State */}
            <div>
              <label htmlFor="state" className="block text-sm font-medium text-white/90">
                State *
              </label>
              {formData.country === 'India' && availableStates.length > 0 ? (
                <select
                  id="state"
                  name="state"
                  required
                  value={formData.state}
                  onChange={handleChange}
                  className={`mt-1 block w-full pl-3 pr-10 py-3 text-base border ${errors.state ? 'border-red-300' : 'border-white/20'} focus:outline-none focus:ring-2 focus:ring-white focus:border-white sm:text-sm rounded-lg backdrop-blur-sm bg-white/10 text-white`}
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
                  id="state"
                  name="state"
                  type="text"
                  required
                  value={formData.state}
                  onChange={handleChange}
                  className={`mt-1 block w-full px-4 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white focus:border-white backdrop-blur-sm bg-white/10 text-white placeholder-white/60 ${errors.state ? 'border-red-300' : 'border-white/20'}`}
                  placeholder="Enter your state"
                />
              )}
              {errors.state && <p className="mt-1 text-sm text-red-200">{errors.state}</p>}
            </div>

            {/* City */}
            <div>
              <label htmlFor="city" className="block text-sm font-medium text-white/90">
                City *
              </label>
              {formData.country === 'India' && formData.state && availableCities.length > 0 ? (
                <select
                  id="city"
                  name="city"
                  required
                  value={formData.city}
                  onChange={handleChange}
                  className={`mt-1 block w-full pl-3 pr-10 py-3 text-base border ${errors.city ? 'border-red-300' : 'border-white/20'} focus:outline-none focus:ring-2 focus:ring-white focus:border-white sm:text-sm rounded-lg backdrop-blur-sm bg-white/10 text-white`}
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
                  id="city"
                  name="city"
                  type="text"
                  required
                  value={formData.city}
                  onChange={handleChange}
                  className={`mt-1 block w-full px-4 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white focus:border-white backdrop-blur-sm bg-white/10 text-white placeholder-white/60 ${errors.city ? 'border-red-300' : 'border-white/20'}`}
                  placeholder="Enter your city"
                />
              )}
              {errors.city && <p className="mt-1 text-sm text-red-200">{errors.city}</p>}
            </div>

            {/* Pincode */}
            <div>
              <label htmlFor="pincode" className="block text-sm font-medium text-white/90">
                Pincode *
              </label>
              <input
                id="pincode"
                name="pincode"
                type="text"
                required
                maxLength="6"
                value={formData.pincode}
                onChange={handleChange}
                className={`mt-1 block w-full px-4 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white focus:border-white backdrop-blur-sm bg-white/10 text-white placeholder-white/60 ${errors.pincode ? 'border-red-300' : 'border-white/20'}`}
                placeholder="Enter 6-digit pincode"
              />
              {errors.pincode && <p className="mt-1 text-sm text-red-200">{errors.pincode}</p>}
            </div>

            {/* License Number (for advocates) */}
            {formData.role === 'advocate' && (
              <>
                <div>
                  <label htmlFor="licenseNumber" className="block text-sm font-medium text-white/90">
                    {t('licenseNumber')} *
                  </label>
                  <input
                    id="licenseNumber"
                    name="licenseNumber"
                    type="text"
                    required
                    value={formData.licenseNumber}
                    onChange={handleChange}
                    className={`mt-1 block w-full px-4 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white focus:border-white backdrop-blur-sm bg-white/10 text-white placeholder-white/60 ${errors.licenseNumber ? 'border-red-300' : 'border-white/20'}`}
                    placeholder="Enter your license number"
                  />
                  {errors.licenseNumber && <p className="mt-1 text-sm text-red-200">{errors.licenseNumber}</p>}
                </div>

                {/* Specialization (for advocates) */}
                <div>
                  <label htmlFor="specialization" className="block text-sm font-medium text-white/90">
                    Specialization *
                  </label>
                  <select
                    id="specialization"
                    name="specialization"
                    required
                    value={formData.specialization}
                    onChange={handleChange}
                    className={`mt-1 block w-full pl-3 pr-10 py-3 text-base border ${errors.specialization ? 'border-red-300' : 'border-white/20'} focus:outline-none focus:ring-2 focus:ring-white focus:border-white sm:text-sm rounded-lg backdrop-blur-sm bg-white/10 text-white`}
                  >
                    <option value="" className="text-gray-900">Select Specialization</option>
                    <option value="criminal" className="text-gray-900">Criminal Law</option>
                    <option value="civil" className="text-gray-900">Civil Law</option>
                    <option value="corporate" className="text-gray-900">Corporate Law</option>
                    <option value="family" className="text-gray-900">Family Law</option>
                    <option value="property" className="text-gray-900">Property Law</option>
                    <option value="tax" className="text-gray-900">Tax Law</option>
                    <option value="labor" className="text-gray-900">Labor Law</option>
                    <option value="constitutional" className="text-gray-900">Constitutional Law</option>
                    <option value="other" className="text-gray-900">Other</option>
                  </select>
                  {errors.specialization && <p className="mt-1 text-sm text-red-200">{errors.specialization}</p>}
                </div>
              </>
            )}
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-white hover:bg-white/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white transition-all duration-200 disabled:opacity-50 shadow-lg"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-indigo-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {t('creatingAccount')}
                </>
              ) : t('register')}
            </button>
          </div>
        </form>

        <div className="text-center">
          <Link to="/login" className="font-medium text-white/80 hover:text-white transition-colors duration-200">
            {t('alreadyHaveAccount')}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;