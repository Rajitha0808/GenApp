import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">

      {/* Navbar */}
      <nav className="flex items-center justify-between px-10 py-6 border-b border-slate-800">
        <h1 className="text-3xl font-bold text-blue-400">
          GenApp AI
        </h1>

        <div className="flex gap-6">
          <Link href="/dashboard" className="hover:text-blue-400">
            Dashboard
          </Link>

          <Link href="/csv-import" className="hover:text-blue-400">
            CSV Import
          </Link>

          <Link href="/settings" className="hover:text-blue-400">
            Settings
          </Link>

          <Link href="/demo" className="hover:text-blue-400">
            Demo
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="text-center py-24 px-6">
        <h1 className="text-6xl font-bold mb-6 leading-tight">
          AI Config Driven <br />
          App Generator
        </h1>

        <p className="text-slate-400 text-xl max-w-3xl mx-auto mb-10">
          Build scalable applications dynamically using JSON configurations,
          automation, schemas and AI workflows.
        </p>

        <div className="flex justify-center gap-5 flex-wrap">
          <Link
            href="/dashboard"
            className="bg-blue-600 hover:bg-blue-700 transition px-8 py-4 rounded-2xl text-lg font-semibold"
          >
            Open Dashboard
          </Link>

          <Link
            href="/demo"
            className="bg-slate-800 hover:bg-slate-700 transition px-8 py-4 rounded-2xl text-lg font-semibold"
          >
            View Demo
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-8 px-10 pb-24">

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 hover:border-blue-500 transition">
          <h2 className="text-3xl font-bold mb-4">
            Dashboard
          </h2>

          <p className="text-slate-400 mb-6">
            Manage configurations, projects, APIs and generated apps.
          </p>

          <Link
            href="/dashboard"
            className="text-blue-400"
          >
            Open →
          </Link>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 hover:border-blue-500 transition">
          <h2 className="text-3xl font-bold mb-4">
            CSV Import
          </h2>

          <p className="text-slate-400 mb-6">
            Upload CSV files and automatically create database entries.
          </p>

          <Link
            href="/csv-import"
            className="text-blue-400"
          >
            Open →
          </Link>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 hover:border-blue-500 transition">
          <h2 className="text-3xl font-bold mb-4">
            Settings
          </h2>

          <p className="text-slate-400 mb-6">
            Configure themes, notifications and user preferences.
          </p>

          <Link
            href="/settings"
            className="text-blue-400"
          >
            Open →
          </Link>
        </div>
      </section>

    </main>
  );
}