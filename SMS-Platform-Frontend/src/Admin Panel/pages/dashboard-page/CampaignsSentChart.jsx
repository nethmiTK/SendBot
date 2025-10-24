import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const CampaignsSentChart = ({ data }) => {
  return (
    <div className="bg-white rounded-lg shadow-sm p-4">
      <h2 className="text-xl font-medium text-gray-800 mb-4">Bulk SMS Campaigns Sent Per Month</h2>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart
          data={data}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" vertical={false} />
          <XAxis dataKey="month" axisLine={false} tickLine={false} />
          <YAxis axisLine={false} tickLine={false} />
          <Tooltip cursor={{ stroke: 'transparent' }} />
          <Legend />
          <Bar dataKey="campaignsSent" fill="#A78BFA" name="Campaigns Sent" activeBar={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default CampaignsSentChart;
