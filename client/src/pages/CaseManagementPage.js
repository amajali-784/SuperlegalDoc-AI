import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAdvocateCases, updateCaseStatus } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

const CaseManagementPage = () => {
    const navigate = useNavigate();
    const { t, language, changeLanguage } = useLanguage();
    const [cases, setCases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [updatingStatus, setUpdatingStatus] = useState(false);

    useEffect(() => {
        fetchAdvocateCases();
    }, []);

    const fetchAdvocateCases = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getAdvocateCases();

            if (response.data && response.data.success && Array.isArray(response.data.cases)) {
                // Filter out any cases that might have null references
                const validCases = response.data.cases.filter(caseItem =>
                    caseItem &&
                    caseItem._id &&
                    caseItem.userId &&
                    caseItem.documentId
                );
                setCases(validCases);
            } else {
                setCases([]);
            }
        } catch (err) {
            console.error('Error fetching cases:', err);
            setError('Failed to load cases');
            setCases([]);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (caseId, status) => {
        // Validate status value
        const validStatuses = ['requested', 'accepted', 'rejected', 'in_progress', 'resolved'];
        if (!validStatuses.includes(status)) {
            console.error('Invalid status value:', status);
            alert('Invalid status value');
            return;
        }

        try {
            setUpdatingStatus(true);
            console.log('Updating case status:', { caseId, status });

            const response = await updateCaseStatus(caseId, { status });
            console.log('API response:', response);

            if (response.data && response.data.success) {
                // Update the case in state
                setCases(prevCases =>
                    prevCases.map(c =>
                        c._id === caseId ? { ...c, status: response.data.case.status } : c
                    )
                );

                // Show success message
                alert(`Case status updated to ${status}`);
            } else {
                console.error('API returned unsuccessful response:', response);
                alert('Failed to update case status');
            }
        } catch (err) {
            console.error('Error updating case status:', err);
            alert('Failed to update case status');
        } finally {
            setUpdatingStatus(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'accepted': return 'bg-green-100 text-green-800';
            case 'rejected': return 'bg-red-100 text-red-800';
            case 'in_progress': return 'bg-yellow-100 text-yellow-800';
            case 'resolved': return 'bg-blue-100 text-blue-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case 'requested': return 'Pending';
            case 'accepted': return 'Accepted';
            case 'rejected': return 'Rejected';
            case 'in_progress': return 'In Progress';
            case 'resolved': return 'Resolved';
            default: return status;
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-50 p-6">
                <div className="bg-red-50 border border-red-200 rounded-md p-4 max-w-4xl mx-auto">
                    <p className="text-red-800 text-sm">{error}</p>
                    <button
                        onClick={fetchAdvocateCases}
                        className="mt-2 inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-red-600 hover:bg-red-700"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white shadow">
                <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
                    <h1 className="text-2xl font-bold text-gray-900">Case Management</h1>
                    <div className="flex space-x-3">
                        {/* Language Selector */}
                        <select
                            value={language}
                            onChange={(e) => changeLanguage(e.target.value)}
                            className="block pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                        >
                            <option value="english">English</option>
                            <option value="kannada">ಕನ್ನಡ</option>
                            <option value="hindi">हिंदी</option>
                        </select>

                        <button
                            onClick={() => navigate('/advocate/dashboard')}
                            className="px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                            Back to Dashboard
                        </button>
                    </div>
                </div>
            </header>

            <main>
                <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
                    <div className="px-4 py-6 sm:px-0">
                        {/* Cases Table */}
                        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
                            <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
                                <h3 className="text-lg leading-6 font-medium text-gray-900">
                                    All Cases
                                </h3>
                                <p className="mt-1 text-sm text-gray-500">
                                    Manage all your client cases and update their status
                                </p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Client
                                            </th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Document
                                            </th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Status
                                            </th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Created
                                            </th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {cases.length > 0 ? (
                                            cases.map((caseItem) => (
                                                <tr key={caseItem._id}>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex items-center">
                                                            <div className="flex-shrink-0 h-10 w-10">
                                                                <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center">
                                                                    <span className="text-indigo-800 font-medium">
                                                                        {caseItem.userId?.name?.charAt(0)?.toUpperCase() || 'U'}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            <div className="ml-4">
                                                                <div className="text-sm font-medium text-gray-900">
                                                                    {caseItem.userId?.name || 'User'}
                                                                </div>
                                                                <div className="text-sm text-gray-500">
                                                                    {caseItem.userId?.phone || 'No phone'}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-sm text-gray-900">
                                                            {caseItem.documentId?.filename || 'Document'}
                                                        </div>
                                                        <div className="text-sm text-gray-500">
                                                            {caseItem.documentId?.docType || 'Unknown type'}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(caseItem.status)}`}>
                                                            {getStatusText(caseItem.status)}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                        {new Date(caseItem.createdAt).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                        {caseItem.status === 'requested' && (
                                                            <div className="flex space-x-2">
                                                                <button
                                                                    onClick={() => handleStatusUpdate(caseItem._id, 'accepted')}
                                                                    disabled={updatingStatus}
                                                                    className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                                                                >
                                                                    {updatingStatus ? 'Accepting...' : 'Accept'}
                                                                </button>
                                                                <button
                                                                    onClick={() => handleStatusUpdate(caseItem._id, 'rejected')}
                                                                    disabled={updatingStatus}
                                                                    className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                                                                >
                                                                    {updatingStatus ? 'Rejecting...' : 'Reject'}
                                                                </button>
                                                            </div>
                                                        )}
                                                        {caseItem.status === 'accepted' && (
                                                            <button
                                                                onClick={() => handleStatusUpdate(caseItem._id, 'in_progress')}
                                                                disabled={updatingStatus}
                                                                className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-white bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 disabled:opacity-50"
                                                            >
                                                                {updatingStatus ? 'Updating...' : 'Mark In Progress'}
                                                            </button>
                                                        )}
                                                        {(caseItem.status === 'accepted' || caseItem.status === 'in_progress') && (
                                                            <button
                                                                onClick={() => handleStatusUpdate(caseItem._id, 'resolved')}
                                                                disabled={updatingStatus}
                                                                className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                                                            >
                                                                {updatingStatus ? 'Updating...' : 'Mark Resolved'}
                                                            </button>
                                                        )}

                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="5" className="px-6 py-4 text-center text-sm text-gray-500">
                                                    No cases found
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default CaseManagementPage;