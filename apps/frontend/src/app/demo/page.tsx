'use client';

import React, { useEffect, useState } from 'react';

export default function DemoPage() {
  const [loading, setLoading] = useState(true);

  const stats = [
    {
      title: 'Users',
      value: '12,540',
      icon: '👥',
    },
    {
      title: 'Projects',
      value: '320',
      icon: '🚀',
    },
    {
      title: 'Revenue',
      value: '$48K',
      icon: '💰',
    },
    {
      title: 'Performance',
      value: '98%',
      icon: '📈',
    },
  ];

  const users = [
    {
      id: 1,
      name: 'Rajitha',
      email: 'rajitha@gmail.com',
      role: 'Admin',
    },
    {
      id: 2,
      name: 'Akash',
      email: 'akash@gmail.com',
      role: 'Developer',
    },
    {
      id: 3,
      name: 'Priya',
      email: 'priya@gmail.com',
      role: 'Designer',
    },
  ];

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="h-14 w-14 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>

          <p className="mt-4 text-lg font-semibold text-gray-700">
            Loading Dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Navbar */}
      <nav className="bg-blue-600 text-white px-8 py-4 flex justify-between items-center shadow">
        <h1 className="text-3xl font-bold">
          Dynamic UI Dashboard
        </h1>

        <div className="space-x-4">
          <button className="bg-white text-blue-600 px-4 py-2 rounded-lg hover:bg-gray-200">
            Dashboard
          </button>

          <button className="bg-white text-blue-600 px-4 py-2 rounded-lg hover:bg-gray-200">
            Users
          </button>

          <button className="bg-white text-blue-600 px-4 py-2 rounded-lg hover:bg-gray-200">
            Settings
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-8 py-10">
        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-3xl text-white p-10 shadow-xl">
          <h2 className="text-5xl font-bold mb-4">
            Welcome to Your App Generator 🚀
          </h2>

          <p className="text-xl opacity-90">
            Build scalable applications dynamically with configs,
            APIs, and reusable components.
          </p>

          <button className="mt-6 bg-white text-blue-600 px-6 py-3 rounded-xl font-semibold hover:bg-gray-100">
            Get Started
          </button>
        </div>
      </section>

      {/* Stats */}
      <section className="px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="bg-white rounded-2xl shadow-lg p-6 hover:scale-105 transition"
          >
            <div className="text-4xl mb-3">
              {stat.icon}
            </div>

            <h3 className="text-gray-500 text-lg">
              {stat.title}
            </h3>

            <p className="text-3xl font-bold mt-2">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {/* User Table */}
      <section className="px-8 py-10">
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">
              Recent Users
            </h2>

            <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
              Add User
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="text-left p-4">ID</th>
                  <th className="text-left p-4">Name</th>
                  <th className="text-left p-4">Email</th>
                  <th className="text-left p-4">Role</th>
                  <th className="text-left p-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b hover:bg-gray-50"
                  >
                    <td className="p-4">{user.id}</td>

                    <td className="p-4 font-medium">
                      {user.name}
                    </td>

                    <td className="p-4">
                      {user.email}
                    </td>

                    <td className="p-4">
                      <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm">
                        {user.role}
                      </span>
                    </td>

                    <td className="p-4 space-x-2">
                      <button className="bg-blue-500 text-white px-3 py-1 rounded">
                        Edit
                      </button>

                      <button className="bg-red-500 text-white px-3 py-1 rounded">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="px-8 pb-14 grid md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h3 className="text-2xl font-bold mb-3">
            Dynamic Forms
          </h3>

          <p className="text-gray-600">
            Create forms automatically using JSON schema.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h3 className="text-2xl font-bold mb-3">
            API Generator
          </h3>

          <p className="text-gray-600">
            Generate backend APIs instantly from database models.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h3 className="text-2xl font-bold mb-3">
            Analytics
          </h3>

          <p className="text-gray-600">
            Monitor your app usage and real-time statistics.
          </p>
        </div>
      </section>
    </div>
  );
}