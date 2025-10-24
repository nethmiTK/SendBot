import React from 'react';
import { FaUsers, FaUserPlus } from 'react-icons/fa';
import { MdOutlineMessage, MdPeopleAlt, MdPendingActions, MdBlock } from 'react-icons/md';
import axiosClient from '../../../pages/axioClient';  

const Card = ({ title, value, icon, bgColor, borderColor }) => (
  <div className={`relative flex flex-col items-center justify-center p-4 h-36 w-full rounded-lg shadow-lg transition-all duration-300 ease-in-out hover:shadow-xl hover:scale-105 bg-white ${borderColor ? `border-2 ${borderColor}` : 'border-gray-200'}`}>
    {/* Subtle and creative gradient for depth */}
    <div className="absolute inset-0 rounded-lg opacity-30" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(0,0,0,0.2) 100%)' }}></div>
    <div className="relative z-10 flex flex-col items-center justify-center">
      <div className="flex-shrink-0 mb-2">
        {React.cloneElement(icon, { className: `text-purple-600 text-3xl` })}
      </div>
      <div className="text-center">
        <p className="text-4xl font-bold text-gray-800 mb-1">{value}</p>
        <h2 className="text-sm font-medium text-gray-500">{title}</h2>
      </div>
    </div>
  </div>
);

const Cards = () => {
  const [cardData, setCardData] = React.useState({
    totalSmsSent: 0,
    bulkSmsSent: 0,
    bulkSmsFailed: 0,
    individualSmsSent: 0,
    individualSmsFailed: 0,
    totalUsers: 0, 
    pending: 0,
    newCustomersThisMonth: 0,
    totalCustomers: 0, // Add totalCustomers to state
  });

  React.useEffect(() => {
    const fetchCardData = async () => {
      try {
        const response = await axiosClient.get('/api/admin/dashboard/cards');  
        setCardData(response.data.data);
      } catch (error) {
        console.error('Error fetching card data:', error);
      }
    };

    fetchCardData();
  }, []);

  return (
    <div className="flex flex-col gap-6 p-4">
      {/* Top Row Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card 
          title='Total SMS Sent' 
          value={cardData.totalSmsSent} 
          icon={<MdOutlineMessage className="" />} 
          // No explicit bgColor, will default to white
          borderColor='border-purple-300' 
        />
        <Card 
          title='Total Users' 
          value={cardData.totalUsers} 
          icon={<MdPeopleAlt className="" />} 
          // No explicit bgColor, will default to white
          borderColor='border-purple-300'
        />
        <Card 
          title='Total Customers' 
          value={cardData.totalCustomers} 
          icon={<FaUserPlus className="" />} 
          // No explicit bgColor, will default to white
          borderColor='border-purple-300'
        />
        <Card 
          title='Pending Masks' 
          value={cardData.pending} 
          icon={<MdPendingActions className="" />} 
          // No explicit bgColor, will default to white
          borderColor='border-purple-300'
        />
      </div>

      {/* Bottom Row Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card 
          title='Bulk SMS Sent' 
          value={cardData.bulkSmsSent} 
          icon={<MdOutlineMessage className="" />} 
          // No explicit bgColor, will default to white
          borderColor='border-purple-500' // Darker purple border for bulk
        />
        <Card 
          title='Bulk SMS Failed' 
          value={cardData.bulkSmsFailed} 
          icon={<MdBlock className="" />} 
          // No explicit bgColor, will default to white
          borderColor='border-purple-500' // Darker purple border for bulk
        />
        <Card 
          title='Individual SMS Sent' 
          value={cardData.individualSmsSent} 
          icon={<MdOutlineMessage className="" />} 
          // No explicit bgColor, will default to white
          borderColor='border-purple-200' // Lighter purple border for individual
        />
        <Card 
          title='Individual SMS Failed' 
          value={cardData.individualSmsFailed} 
          icon={<MdBlock className="" />} 
          // No explicit bgColor, will default to white
          borderColor='border-purple-200' // Lighter purple border for individual
        />
      </div>
    </div>
  );
};

export default Cards;
