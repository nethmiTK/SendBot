import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const CampaignStatusChart = ({ data }) => {
  const COLORS = ['#60A5FA', '#EF4444']; // Using blue for success and red for failure

  return (
    <div className="bg-white rounded-lg shadow-sm p-4">
      <h2 className="text-xl font-medium text-gray-800 mb-4">Campaign Success vs Failures last month</h2>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            fill="#8884d8"
            paddingAngle={5}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(value, name) => [`${value} campaigns`, name]} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default CampaignStatusChart;
