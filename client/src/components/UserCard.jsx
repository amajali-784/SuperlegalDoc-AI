import React from 'react';

const UserCard = ({ user, onVerify, onDelete }) => {
  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin': return 'bg-purple-100 text-purple-800';
      case 'advocate': return 'bg-blue-100 text-blue-800';
      case 'user': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-medium text-gray-900">{user.name}</h3>
          <p className="text-sm text-gray-500">{user.email}</p>
          {user.phone && (
            <p className="text-sm text-gray-500 mt-1">{user.phone}</p>
          )}
        </div>
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleBadge(user.role)}`}>
          {user.role}
        </span>
      </div>
      
      <div className="mt-3 flex items-center text-sm text-gray-500">
        <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>Joined {new Date(user.createdAt).toLocaleDateString()}</span>
      </div>
      
      {user.role === 'advocate' && (
        <div className="mt-3 flex items-center">
          {user.verified ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
              Verified
            </span>
          ) : (
            <button
              onClick={() => onVerify(user.id)}
              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 hover:bg-yellow-200"
            >
              Verify
            </button>
          )}
          {user.licenseNumber && (
            <span className="ml-2 text-xs text-gray-500">
              License: {user.licenseNumber}
            </span>
          )}
        </div>
      )}
      
      <div className="mt-4 flex space-x-2">
        <button
          onClick={() => console.log('View user details:', user.id)}
          className="inline-flex items-center px-3 py-1 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50"
        >
          View
        </button>
        <button
          onClick={() => onDelete(user.id)}
          className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-white bg-red-600 hover:bg-red-700"
        >
          Delete
        </button>
      </div>
    </div>
  );
};

export default UserCard;