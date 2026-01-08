import React from 'react';

const CaseCard = ({ caseItem, onClick }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'Requested': return 'bg-yellow-100 text-yellow-800';
      case 'Accepted': return 'bg-green-100 text-green-800';
      case 'Rejected': return 'bg-red-100 text-red-800';
      case 'In Progress': return 'bg-blue-100 text-blue-800';
      case 'Resolved': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div 
      className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer"
      onClick={() => onClick(caseItem)}
    >
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-medium text-gray-900">{caseItem.documentName}</h3>
          <p className="text-sm text-gray-500 mt-1">From {caseItem.userName}</p>
        </div>
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(caseItem.status)}`}>
          {caseItem.status}
        </span>
      </div>
      
      <div className="mt-3 flex items-center text-sm text-gray-500">
        <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>Updated {new Date(caseItem.updatedAt).toLocaleDateString()}</span>
      </div>
      
      {caseItem.lastMessage && (
        <div className="mt-3">
          <p className="text-sm text-gray-700 truncate">
            {caseItem.lastMessage}
          </p>
        </div>
      )}
    </div>
  );
};

export default CaseCard;