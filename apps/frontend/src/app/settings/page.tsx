export default function SettingsPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white p-10">

      <h1 className="text-5xl font-bold mb-10">
        Settings
      </h1>

      <div className="grid gap-8 max-w-3xl">

        {/* Profile */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8">
          <h2 className="text-2xl font-semibold mb-6">
            Profile Settings
          </h2>

          <div className="grid gap-4">

            <input
              type="text"
              placeholder="Your Name"
              className="bg-slate-800 p-4 rounded-xl outline-none border border-slate-700"
            />

            <input
              type="email"
              placeholder="Your Email"
              className="bg-slate-800 p-4 rounded-xl outline-none border border-slate-700"
            />

            <button className="bg-blue-600 hover:bg-blue-700 transition px-6 py-4 rounded-xl font-semibold">
              Save Profile
            </button>

          </div>
        </div>

        {/* Appearance */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8">
          <h2 className="text-2xl font-semibold mb-6">
            Appearance
          </h2>

          <div className="flex gap-4">

            <button className="bg-slate-800 hover:bg-slate-700 px-6 py-3 rounded-xl">
              Dark Mode
            </button>

            <button className="bg-slate-800 hover:bg-slate-700 px-6 py-3 rounded-xl">
              Light Mode
            </button>

          </div>
        </div>

        {/* Notifications */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8">
          <h2 className="text-2xl font-semibold mb-6">
            Notifications
          </h2>

          <div className="grid gap-4">

            <label className="flex items-center gap-3">
              <input type="checkbox" />
              Email Notifications
            </label>

            <label className="flex items-center gap-3">
              <input type="checkbox" />
              App Notifications
            </label>

          </div>
        </div>

      </div>

    </main>
  );
}