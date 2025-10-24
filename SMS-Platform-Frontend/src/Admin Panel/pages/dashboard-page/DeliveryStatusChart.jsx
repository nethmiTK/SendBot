import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const DeliveryStatusChart = ({ data }) => {
  const COLORS = ['#4CAF50', '#FFC107', '#F44336']; // Green for Sent, Amber for Pending, Red for Failed

  // Ensure all relevant statuses (Sent, Failed, Pending) are in the data array, even if their value is 0
  const allStatuses = ['Sent', 'Pending', 'Failed'];
  const chartData = allStatuses.map(statusName => {
    const existingEntry = data.find(entry => entry.name === statusName);
    return existingEntry ? existingEntry : { name: statusName, value: 0, percentage: 0 };
  });

  return (
    <div className="bg-white rounded-lg shadow-sm p-4">
      <h2 className="text-xl font-medium text-gray-800 mb-4 ml-4">Delivery Status</h2>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={70}
            outerRadius={95}
            paddingAngle={5}
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip cursor={{ stroke: 'transparent' }} />
          <Legend
            layout="vertical"
            verticalAlign="middle"
            align="right"
            wrapperStyle={{
              paddingLeft: '20px',
            }}
            formatter={(value, entry) => (
              <span className="text-gray-700">{entry.payload.name} {entry.payload.percentage}%</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default DeliveryStatusChart;
