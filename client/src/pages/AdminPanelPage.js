import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getAllUsers,
  getAllAdvocates,
  getAcceptedCases,
  deleteUser,
  banUser,
  approveAdvocate,
  banAdvocate,
  deleteAdvocate,
  getAdvocateDataset
} from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

const AdminPanelPage = () => {
  const navigate = useNavigate();
  const { t, language, changeLanguage } = useLanguage();
  const [users, setUsers] = useState([]);
  const [advocates, setAdvocates] = useState([]);
  const [acceptedCases, setAcceptedCases] = useState([]);
  const [dataset, setDataset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('users');
  const [message, setMessage] = useState('');
  const [showComparison, setShowComparison] = useState(false);
  const [selectedAdvocate, setSelectedAdvocate] = useState(null);

  useEffect(() => {
    // Check if admin is authenticated
    const adminToken = localStorage.getItem('adminToken');
    if (!adminToken) {
      navigate('/admin/login');
      return;
    }

    fetchData();
  }, [navigate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch all data concurrently, but handle each promise separately to avoid complete failure
      const fetchUsers = getAllUsers().catch(err => {
        console.error('Error fetching users:', err);
        return { data: { success: false, users: [] } };
      });
      
      const fetchAdvocates = getAllAdvocates().catch(err => {
        console.error('Error fetching advocates:', err);
        return { data: { success: false, advocates: [] } };
      });
      
      const fetchCases = getAcceptedCases().catch(err => {
        console.error('Error fetching cases:', err);
        return { data: { success: false, cases: [] } };
      });
      
      const fetchDataset = getAdvocateDataset().catch(err => {
        console.error('Error fetching dataset:', err);
        return { data: { success: false, dataset: null } };
      });

      // Wait for all promises to resolve
      const [usersRes, advocatesRes, casesRes, datasetRes] = await Promise.all([
        fetchUsers,
        fetchAdvocates,
        fetchCases,
        fetchDataset
      ]);

      // Process users data
      if (usersRes.data.success) {
        setUsers(usersRes.data.users || []);
      }

      // Process advocates data
      if (advocatesRes.data.success) {
        setAdvocates(advocatesRes.data.advocates || []);
      }

      // Process cases data
      if (casesRes.data.success) {
        setAcceptedCases(casesRes.data.cases || []);
      }

      // Process dataset data
      if (datasetRes.data.success) {
        setDataset(datasetRes.data.dataset);
      }
    } catch (err) {
      console.error('Critical error fetching data:', err);
      if (err.response && err.response.status === 401) {
        // Unauthorized - redirect to login
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminId');
        navigate('/admin/login');
        return;
      }
      setMessage('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminId');
    navigate('/admin/login');
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) {
      return;
    }

    try {
      await deleteUser(userId);
      setUsers(users.filter(user => user._id !== userId));
      setMessage('User deleted successfully');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage(err.response?.data?.msg || 'Failed to delete user');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleBanUser = async (userId, currentlyBanned) => {
    try {
      await banUser(userId, !currentlyBanned);
      setUsers(users.map(user =>
        user._id === userId ? { ...user, banned: !currentlyBanned } : user
      ));
      setMessage(currentlyBanned ? 'User unbanned successfully' : 'User banned successfully');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage(err.response?.data?.msg || 'Failed to update user');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const findMatchingRecord = (licenseNumber) => {
    if (!dataset) return null;
    
    return dataset.records.find(record => 
      record.enroll_no_uttar_pradesh === licenseNumber || 
      record.enroll_no_uttarakhand === licenseNumber
    );
  };

  const handleApproveAdvocate = async (advocate) => {
    try {
      // Find matching record in dataset
      const matchingRecord = findMatchingRecord(advocate.licenseNumber);
      
      if (!matchingRecord) {
        setMessage(`License number ${advocate.licenseNumber} not found in dataset. Cannot approve advocate.`);
        setTimeout(() => setMessage(''), 5000);
        return;
      }

      // Show comparison modal
      setSelectedAdvocate({ ...advocate, matchingRecord });
      setShowComparison(true);
    } catch (err) {
      setMessage(err.response?.data?.msg || 'Failed to approve advocate');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const confirmApproveAdvocate = async () => {
    if (!selectedAdvocate) return;
    
    try {
      const response = await approveAdvocate(selectedAdvocate._id);
      setAdvocates(advocates.map(advocate =>
        advocate._id === selectedAdvocate._id ? { ...advocate, verified: true } : advocate
      ));
      setMessage(response.data.msg);
      setShowComparison(false);
      setSelectedAdvocate(null);
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage(err.response?.data?.msg || 'Failed to approve advocate');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleBanAdvocate = async (userId, currentlyBanned) => {
    try {
      await banAdvocate(userId, !currentlyBanned);
      setAdvocates(advocates.map(advocate =>
        advocate._id === userId ? { ...advocate, banned: !currentlyBanned } : advocate
      ));
      setMessage(currentlyBanned ? 'Advocate unbanned successfully' : 'Advocate banned successfully');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage(err.response?.data?.msg || 'Failed to update advocate');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleDeleteAdvocate = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this advocate?')) {
      return;
    }

    try {
      await deleteAdvocate(userId);
      setAdvocates(advocates.filter(advocate => advocate._id !== userId));
      setMessage('Advocate deleted successfully');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage(err.response?.data?.msg || 'Failed to delete advocate');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleTabClick = (tab) => {
    console.log('Tab clicked:', tab);
    console.log('Current active tab:', activeTab);
    setActiveTab(tab);
    console.log('New active tab set to:', tab);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cyan-500 to-purple-600">
        {/* Animated background elements */}
        <style>{`
          .floaty { position:absolute; border-radius:50%; filter:blur(40px); opacity:0.3; animation: floaty 8s ease-in-out infinite; }
          .floaty.slow { animation-duration:14s; }
          @keyframes floaty { 0%{transform:translateY(0) translateX(0) scale(1)}50%{transform:translateY(-30px) translateX(20px) scale(1.05)}100%{transform:translateY(0) translateX(0) scale(1)} }
        `}</style>
        <div className="floaty slow" style={{ width: 360, height: 360, background: 'rgba(255,255,255,0.18)', top: -80, left: -80 }} />
        <div className="floaty" style={{ width: 240, height: 240, background: 'rgba(255,255,255,0.14)', bottom: -40, right: -40 }} />
        <div className="floaty" style={{ width: 160, height: 160, background: 'rgba(255,255,255,0.12)', top: 120, right: 40 }} />

        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
          <p className="mt-4 text-white/70">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-500 to-purple-600">
      {/* Animated background elements */}
      <style>{`
        .floaty { position:absolute; border-radius:50%; filter:blur(40px); opacity:0.3; animation: floaty 8s ease-in-out infinite; }
        .floaty.slow { animation-duration:14s; }
        @keyframes floaty { 0%{transform:translateY(0) translateX(0) scale(1)}50%{transform:translateY(-30px) translateX(20px) scale(1.05)}100%{transform:translateY(0) translateX(0) scale(1)} }
      `}</style>
      <div className="floaty slow" style={{ width: 360, height: 360, background: 'rgba(255,255,255,0.18)', top: -80, left: -80 }} />
      <div className="floaty" style={{ width: 240, height: 240, background: 'rgba(255,255,255,0.14)', bottom: -40, right: -40 }} />
      <div className="floaty" style={{ width: 160, height: 160, background: 'rgba(255,255,255,0.12)', top: 120, right: 40 }} />

      {/* Header */}
      <header className="bg-white/10 backdrop-blur-sm shadow-lg border-b border-white/20">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="bg-white/10 p-2 rounded-lg shadow backdrop-blur-sm border border-white/20">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white drop-shadow-lg">Admin Panel</h1>
              <p className="text-sm text-white/80">Manage users and advocates</p>
            </div>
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
              onClick={handleLogout}
              className="px-4 py-2 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-white hover:bg-white/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white transition-all duration-200"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main>
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="px-4 py-6 sm:px-0">
            {message && (
              <div className={`mb-4 rounded-md p-4 backdrop-blur-sm border ${message.includes('successfully') ? 'bg-green-500/20 text-white border-white/10' : 'bg-red-500/20 text-white border-white/10'}`}>
                {message}
              </div>
            )}

            {/* Tabs */}
            <div className="mb-6 border-b border-white/20 relative z-10">
              <nav className="-mb-px flex space-x-8">
                <button
                  onClick={() => handleTabClick('users')}
                  className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm cursor-pointer transition-colors duration-200 ${activeTab === 'users'
                    ? 'border-white text-white'
                    : 'border-transparent text-white/70 hover:text-white hover:border-white/30'
                    }`}
                >
                  Users ({users.length})
                </button>
                <button
                  onClick={() => handleTabClick('advocates')}
                  className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm cursor-pointer transition-colors duration-200 ${activeTab === 'advocates'
                    ? 'border-white text-white'
                    : 'border-transparent text-white/70 hover:text-white hover:border-white/30'
                    }`}
                >
                  Advocates ({advocates.length})
                </button>
                <button
                  onClick={() => handleTabClick('cases')}
                  className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm cursor-pointer transition-colors duration-200 ${activeTab === 'cases'
                    ? 'border-white text-white'
                    : 'border-transparent text-white/70 hover:text-white hover:border-white/30'
                    }`}
                >
                  Accepted Cases ({acceptedCases.length})
                </button>
              </nav>
            </div>

            {/* Tab Content */}
            <div className="bg-white/10 backdrop-blur-sm shadow-xl rounded-lg overflow-hidden border border-white/20">
              {activeTab === 'users' && (
                <div className="p-6">
                  <h2 className="text-xl font-semibold text-white mb-6">User Management</h2>

                  {users.length === 0 ? (
                    <div className="text-center py-12">
                      <p className="text-white/70">No users found</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-white/20">
                        <thead className="bg-white/5">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              Name
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              Email
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              Phone
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              Status
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white/5 divide-y divide-white/10">
                          {users.map((user) => (
                            <tr key={user._id} className="hover:bg-white/10">
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">
                                {user.name}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-white/80">
                                {user.email}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-white/80">
                                {user.phone || 'N/A'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                {user.banned ? (
                                  <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-500/20 text-red-100">
                                    Banned
                                  </span>
                                ) : (
                                  <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-500/20 text-green-100">
                                    Active
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                <div className="flex space-x-2">
                                  <button
                                    onClick={() => handleBanUser(user._id, user.banned)}
                                    className={`${user.banned
                                      ? 'text-green-200 hover:text-green-100'
                                      : 'text-yellow-200 hover:text-yellow-100'
                                      } cursor-pointer`}
                                  >
                                    {user.banned ? 'Unban' : 'Ban'}
                                  </button>
                                  <button
                                    onClick={() => handleDeleteUser(user._id)}
                                    className="text-red-200 hover:text-red-100 cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'advocates' && (
                <div className="p-6">
                  <h2 className="text-xl font-semibold text-white mb-6">Advocate Management</h2>

                  {advocates.length === 0 ? (
                    <div className="text-center py-12">
                      <p className="text-white/70">No advocates found</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-white/20">
                        <thead className="bg-white/5">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              Name
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              City
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              License No
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              Phone
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              Status
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white/5 divide-y divide-white/10">
                          {advocates.map((advocate) => {
                            const matchingRecord = dataset ? findMatchingRecord(advocate.licenseNumber) : null;
                            const hasMatch = !!matchingRecord;
                            
                            return (
                              <tr key={advocate._id} className={`hover:bg-white/10 ${!hasMatch && !advocate.verified ? 'bg-yellow-500/10' : ''}`}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">
                                  {advocate.name}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-white/80">
                                  {advocate.city || advocate.profile?.city || 'N/A'}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-white/80">
                                  {advocate.licenseNumber || advocate.profile?.licenseNumber || 'N/A'}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-white/80">
                                  {advocate.phone || 'N/A'}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  {advocate.banned ? (
                                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-500/20 text-red-100">
                                      Banned
                                    </span>
                                  ) : !advocate.verified ? (
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${hasMatch ? 'bg-yellow-500/20 text-yellow-100' : 'bg-red-500/20 text-red-100'}`}>
                                      {hasMatch ? 'Pending (Match Found)' : 'Pending (No Match)'}
                                    </span>
                                  ) : (
                                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-500/20 text-green-100">
                                      Approved
                                    </span>
                                  )}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                  <div className="flex space-x-2">
                                    {!advocate.verified && (
                                      <button
                                        onClick={() => handleApproveAdvocate(advocate)}
                                        disabled={!hasMatch}
                                        className={`${hasMatch 
                                          ? 'text-green-200 hover:text-green-100 cursor-pointer' 
                                          : 'text-gray-400 cursor-not-allowed'} ${!hasMatch ? 'opacity-50' : ''}`}
                                        title={hasMatch ? 'Approve advocate' : 'No matching record found in dataset'}
                                      >
                                        Approve
                                      </button>
                                    )}
                                    <button
                                      onClick={() => handleBanAdvocate(advocate._id, advocate.banned)}
                                      className={`${advocate.banned
                                        ? 'text-green-200 hover:text-green-100'
                                        : 'text-yellow-200 hover:text-yellow-100'
                                        } cursor-pointer`}
                                    >
                                      {advocate.banned ? 'Unban' : 'Ban'}
                                    </button>
                                    <button
                                      onClick={() => handleDeleteAdvocate(advocate._id)}
                                      className="text-red-200 hover:text-red-100 cursor-pointer"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'cases' && (
                <div className="p-6">
                  <h2 className="text-xl font-semibold text-white mb-6">Accepted Cases</h2>

                  {acceptedCases.length === 0 ? (
                    <div className="text-center py-12">
                      <p className="text-white/70">No accepted cases found</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-white/20">
                        <thead className="bg-white/5">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              Document
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              User
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              Advocate
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              Created
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white/80 uppercase tracking-wider">
                              Permissions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white/5 divide-y divide-white/10">
                          {acceptedCases.map((caseItem) => (
                            <tr key={caseItem._id} className="hover:bg-white/10">
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">
                                {caseItem.documentId?.filename || 'N/A'}
                                <div className="text-xs text-white/70">
                                  {caseItem.documentId?.docType || ''}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-white/80">
                                {caseItem.userId?.name || 'N/A'}
                                <div className="text-xs text-white/70">
                                  {caseItem.userId?.email || ''}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-white/80">
                                {caseItem.advocateId?.name || 'N/A'}
                                <div className="text-xs text-white/70">
                                  {caseItem.advocateId?.email || ''}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-white/80">
                                {new Date(caseItem.createdAt).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex flex-wrap gap-1">
                                  {caseItem.permissions?.summary && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-500/20 text-blue-100">
                                      Summary
                                    </span>
                                  )}
                                  {caseItem.permissions?.pictogram && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-500/20 text-green-100">
                                      Pictogram
                                    </span>
                                  )}
                                  {caseItem.permissions?.forensic && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-500/20 text-purple-100">
                                      Forensic
                                    </span>
                                  )}
                                  {caseItem.permissions?.raw && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-500/20 text-yellow-100">
                                      Raw
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Comparison Modal */}
      {showComparison && selectedAdvocate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold text-gray-800">Verify Advocate Information</h3>
                <button 
                  onClick={() => setShowComparison(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                  </svg>
                </button>
              </div>
              
              <div className="mb-6">
                <h4 className="text-lg font-medium text-gray-700 mb-3">Registered Advocate Information</h4>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-gray-600">Name</p>
                    <p className="font-medium">{selectedAdvocate.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">License Number</p>
                    <p className="font-medium">{selectedAdvocate.licenseNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="font-medium">{selectedAdvocate.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Phone</p>
                    <p className="font-medium">{selectedAdvocate.phone}</p>
                  </div>
                </div>
              </div>
              
              <div className="mb-6">
                <h4 className="text-lg font-medium text-gray-700 mb-3">Dataset Record Information</h4>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-gray-600">Advocate Name</p>
                    <p className="font-medium">{selectedAdvocate.matchingRecord.advocate_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Enrollment No (UP)</p>
                    <p className="font-medium">{selectedAdvocate.matchingRecord.enroll_no_uttar_pradesh}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Enrollment No (UK)</p>
                    <p className="font-medium">{selectedAdvocate.matchingRecord.enroll_no_uttarakhand}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Date of Enrollment</p>
                    <p className="font-medium">{selectedAdvocate.matchingRecord.date_of_enrollment}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-600">Address</p>
                    <p className="font-medium">{selectedAdvocate.matchingRecord.advocate_address}</p>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowComparison(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmApproveAdvocate}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Confirm Approval
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanelPage;