import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import axiosClient from '../../../pages/axioClient';
import Cards from './Cards';
import Table from './Table';
import DeliveryStatusChart from './DeliveryStatusChart'; 
import MonthlySmsBarChart from './MonthlySmsBarChart'; 
import TopUsersSMSChart from './TopUsersSMSChart';
import NewTemplatesChart from './NewTemplatesChart';
import CustomerGrowthAreaChart from './CustomerGrowthAreaChart';
import TopUsersCustomersChart from './TopUsersCustomersChart';
import CampaignsSentChart from './CampaignsSentChart';
import CampaignStatusChart from './CampaignStatusChart';

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState({
    totalSmsSent: 0,
    activeUsers: 0,
    pending: 0,
    failedSms: 0,
    totalRegisteredUsers: 0,
    newCustomersThisMonth: 0,
    monthlySmsCounts: [],
    deliveryStatus: [],
    recentSmsLogs: [],
    userActivity: [],
    customerData: [],
    templateUsageData: [],
    maskUsageData: [],
    topUsersSmsChartData: [],
    newTemplatesChartData: [],
    customerGrowthChartData: [],
    topUsersCustomersChartData: [],
    campaignsSentChartData: [],
    campaignStatusChartData: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [cardsResponse, monthlySmsCountsResponse, deliveryStatusResponse, recentSmsLogsResponse, userActivityResponse, customerResponse, templateUsageResponse, maskUsageResponse, topUsersSmsChartResponse, newTemplatesChartResponse, customerGrowthChartResponse, topUsersCustomersChartResponse, campaignsSentChartResponse, campaignStatusChartResponse] = await Promise.all([
          axiosClient.get('/api/admin/dashboard/cards'),
          axiosClient.get('/api/admin/dashboard/monthly-sms-counts'),
          axiosClient.get('/api/admin/dashboard/delivery-status'),
          axiosClient.get('/api/admin/dashboard/recent-sms-logs'),
          axiosClient.get('/api/admin/dashboard/user-activity'),
          axiosClient.get('/api/admin/dashboard/customers'),
          axiosClient.get('/api/admin/dashboard/template-usage'),
          axiosClient.get('/api/admin/dashboard/mask-usage'),
          axiosClient.get('/api/admin/dashboard/top-users-sms'),
          axiosClient.get('/api/admin/dashboard/new-templates-chart'),
          axiosClient.get('/api/admin/dashboard/customer-growth-chart'),
          axiosClient.get('/api/admin/dashboard/top-users-customers-chart'),
          axiosClient.get('/api/admin/dashboard/campaigns-sent-chart'),
          axiosClient.get('/api/admin/dashboard/campaign-status-chart'),
        ]);

        setDashboardData({
          totalSmsSent: cardsResponse.data.data.totalSmsSent,
          activeUsers: cardsResponse.data.data.activeUsers,
          pending: cardsResponse.data.data.pending,
          failedSms: cardsResponse.data.data.failedSms,
          totalRegisteredUsers: cardsResponse.data.data.totalRegisteredUsers,
          newCustomersThisMonth: cardsResponse.data.data.newCustomersThisMonth,
          monthlySmsCounts: monthlySmsCountsResponse.data.data,
          deliveryStatus: deliveryStatusResponse.data.data,
          recentSmsLogs: recentSmsLogsResponse.data.data,
          userActivity: userActivityResponse.data.data,
          customerData: customerResponse.data.data,
          templateUsageData: templateUsageResponse.data.data,
          maskUsageData: maskUsageResponse.data.data,
          topUsersSmsChartData: topUsersSmsChartResponse.data.data,
          newTemplatesChartData: newTemplatesChartResponse.data.data,
          customerGrowthChartData: customerGrowthChartResponse.data.data,
          topUsersCustomersChartData: topUsersCustomersChartResponse.data.data,
          campaignsSentChartData: campaignsSentChartResponse.data.data,
          campaignStatusChartData: campaignStatusChartResponse.data.data,
        });
        setLoading(false);
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
        setError("Failed to load dashboard data.");
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <p className="text-gray-500">Loading dashboard data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <p className="text-red-500">Error: {error}</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="p-6 bg-gray-100 min-h-screen"
    >
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Admin Dashboard</h1>

      {/* Cards Section */}
      <section className="mb-6">
        <Cards 
          totalSmsSent={dashboardData.totalSmsSent}
          activeUsers={dashboardData.activeUsers}
          pending={dashboardData.pending}
          failedSms={dashboardData.failedSms}
          totalRegisteredUsers={dashboardData.totalRegisteredUsers}
          newCustomersThisMonth={dashboardData.newCustomersThisMonth}
        />
      </section>

      {/* Charts Section */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <MonthlySmsBarChart data={dashboardData.monthlySmsCounts} />
        <DeliveryStatusChart data={dashboardData.deliveryStatus} />
        <TopUsersSMSChart data={dashboardData.topUsersSmsChartData} />
        <NewTemplatesChart data={dashboardData.newTemplatesChartData} />
        <CustomerGrowthAreaChart data={dashboardData.customerGrowthChartData} />
        <TopUsersCustomersChart data={dashboardData.topUsersCustomersChartData} />
        <CampaignsSentChart data={dashboardData.campaignsSentChartData} />
        <CampaignStatusChart data={dashboardData.campaignStatusChartData} />
      </section>

      {/* Tables Section */}
      <section className="mb-6">
        <Table 
          recentSmsLogs={dashboardData.recentSmsLogs}
          userActivity={dashboardData.userActivity}
          customerData={dashboardData.customerData}
          templateUsageData={dashboardData.templateUsageData}
          maskUsageData={dashboardData.maskUsageData}
        />
      </section>
    </motion.div>
  );
};

export default Dashboard;
