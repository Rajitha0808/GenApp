export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white p-10">

      <h1 className="text-5xl font-bold mb-10">
        Dashboard
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl">
          <h2 className="text-2xl mb-4 font-semibold">
            Projects
          </h2>

          <p className="text-5xl font-bold text-blue-400">
            12
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl">
          <h2 className="text-2xl mb-4 font-semibold">
            Users
          </h2>

          <p className="text-5xl font-bold text-green-400">
            89
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl">
          <h2 className="text-2xl mb-4 font-semibold">
            Generated Apps
          </h2>

          <p className="text-5xl font-bold text-purple-400">
            24
          </p>
        </div>

      </div>

    </main>
  );
}