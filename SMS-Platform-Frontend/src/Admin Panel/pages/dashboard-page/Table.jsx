import React from 'react';

const Table = ({ recentSmsLogs, userActivity }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Recent SMS Logs Table */}
      <div className="bg-white rounded-lg shadow-sm p-4">
        <h2 className="text-xl font-medium text-gray-800 mb-4">Recent SMS Logs</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Date</th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">User</th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Customer</th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Message Type</th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {recentSmsLogs.map((log, index) => (
                <tr key={index}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{log.date}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{log.user}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{log.customer}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{log.message_type}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      log.status === 'Sent' ? 'bg-green-100 text-green-800' :
                      log.status === 'Failed' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Activity Table */}
      <div className="bg-white rounded-lg shadow-sm p-4">
        <h2 className="text-xl font-medium text-gray-800 mb-4">User Activity</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">User</th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Total SMS Sent</th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Delivered</th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Failed</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {userActivity.map((activity, index) => (
                <tr key={index}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{activity.user}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{activity.totalSms}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{activity.delivered}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{activity.failed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Table;
