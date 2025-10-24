import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const TopUsersCustomersChart = ({ data }) => {
  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 ease-in-out p-4">
      <h2 className="text-xl font-medium text-gray-800 mb-4">Top Users Adding Most Customers</h2>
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
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="userName" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey="customersAdded" fill="#8884d8" name="Customers Added" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TopUsersCustomersChart;
